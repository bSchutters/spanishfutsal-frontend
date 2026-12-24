import { identifiant } from "./identiteDOnglet";
import { identiteDurable } from "./identiteDurable";
import { campagne } from "./provenance";

/**
 * Le parcours de cet onglet jusqu'au direct : bandeau vu, clic, image, coupures.
 *
 * L'etat complet est garde le temps de l'onglet et renvoye en entier a chaque
 * fois, pour survivre a un rechargement de page comme a un envoi perdu.
 */

type Etat = {
  match: number;
  vu: number;
  ouvertures: { clic: number; image: number | null }[];
  attente: number;
  pannes: number;
  retardTotal: number;
  retardReleves: number;
};

const CLE = "uda-parcours";

/** Une attente aussi longue n'est plus une hesitation, c'est une panne. */
const PANNE_MS = 10_000;

let etat: Etat | null = null;
// Les envois se suivent : deux premiers envois croises creeraient deux fiches.
let file: Promise<unknown> = Promise.resolve();

function garder(): void {
  try {
    sessionStorage.setItem(CLE, JSON.stringify(etat));
  } catch {
    // Stockage refuse : l'etat vit le temps de la page.
  }
}

function charger(match: number): Etat {
  if (etat?.match === match) return etat;

  try {
    const garde = JSON.parse(sessionStorage.getItem(CLE) ?? "null") as Etat | null;
    if (garde?.match === match) return (etat = garde);
  } catch {
    // Illisible : on repart de zero.
  }

  etat = { match, vu: Date.now(), ouvertures: [], attente: 0, pannes: 0, retardTotal: 0, retardReleves: 0 };
  return etat;
}

function corps(): string | null {
  const visiteur = identifiant();
  if (!etat || !visiteur) return null;

  const reseau = (navigator as Navigator & { connection?: { type?: string } }).connection;

  return JSON.stringify({
    match: etat.match,
    visiteur,
    durable: identiteDurable(),
    envoye: Date.now(),
    vu: etat.vu,
    ouvertures: etat.ouvertures,
    attente: etat.attente / 1000,
    pannes: etat.pannes,
    retard: etat.retardReleves ? etat.retardTotal / etat.retardReleves : null,
    connexion: reseau?.type ?? null,
    lien: campagne(),
  });
}

export function envoyerLeParcours(): void {
  file = file.then(() => {
    const envoi = corps();
    if (!envoi) return;
    return fetch("/api/parcours-du-direct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: envoi,
      keepalive: true,
    }).catch(() => {});
  });
}

/** Le dernier envoi, quand la page disparait. */
export function envoyerEnPartant(): void {
  const envoi = corps();
  if (!envoi) return;
  try {
    navigator.sendBeacon("/api/parcours-du-direct", new Blob([envoi], { type: "application/json" }));
  } catch {
    // Tant pis : l'envoi precedent dit deja l'essentiel.
  }
}

export function noterLeBandeau(match: number): void {
  charger(match);
  garder();
  envoyerLeParcours();
}

export function noterLOuverture(match: number): void {
  charger(match).ouvertures.push({ clic: Date.now(), image: null });
  garder();
  envoyerLeParcours();
}

export function noterLImage(): void {
  const derniere = etat?.ouvertures.at(-1);
  if (!derniere || derniere.image) return;
  derniere.image = Date.now();
  garder();
  envoyerLeParcours();
}

export function noterUneAttente(duree: number): void {
  if (!etat) return;
  etat.attente += duree;
  if (duree >= PANNE_MS) etat.pannes += 1;
  garder();
}

export function noterLeRetard(secondes: number): void {
  if (!etat) return;
  etat.retardTotal += secondes;
  etat.retardReleves += 1;
  garder();
}
