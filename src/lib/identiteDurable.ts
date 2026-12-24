/**
 * L'identite qui survit a la fermeture du navigateur.
 *
 * Elle sert a une seule chose : savoir combien de spectateurs reviennent d'un
 * match a l'autre. C'est la seule mesure que le comptage d'un onglet ne peut pas
 * donner.
 *
 * A la demande du club, le bandeau informe sans demander : le numero est cree a
 * la premiere visite. Il se refuse a tout moment sur /confidentialite, et un
 * refus, meme ancien, est respecte : le numero est efface et n'est plus cree.
 *
 * Le numero est tire au hasard. Il ne contient ni nom, ni adresse, ni rien qui
 * vienne de l'appareil. Personne ne peut donc le retrouver a la place du
 * visiteur, d'ou un bouton plutot qu'un mail pour le retirer.
 */

import {
  COOKIE_REPONSE,
  COOKIE_VISITEUR,
  lireUnCookie,
  NUMERO_VALIDE,
} from "./cookiesDeMesure";

/**
 * Exportee : le gabarit pose un script qui lit cette cle avant le premier
 * rendu, pour masquer le bandeau chez ceux qui l'ont deja ferme.
 */
export const CLE_ACCORD = "uda-mesure-lue";
const CLE_IDENTITE = "uda-visiteur-durable";
const CLE_RENOUVELEE = "uda-mesure-renouvelee";

/** Deux mots de base 36, assez larges pour ne jamais se rencontrer. */
function tirerUnNumero(): string {
  return `${Math.random().toString(36).slice(2, 12)}${Math.random()
    .toString(36)
    .slice(2, 8)}`.replace(/[^a-z0-9]/g, "");
}

/**
 * Les abonnes au changement de reponse.
 *
 * Le stockage du navigateur est une source exterieure a React : on s'y abonne
 * plutot que de le lire dans un effet, faute de quoi le premier rendu affiche
 * une chose et le second une autre.
 */
let ecouteurs: (() => void)[] = [];

export function souscrireALaReponse(rappel: () => void): () => void {
  ecouteurs = [...ecouteurs, rappel];
  return () => {
    ecouteurs = ecouteurs.filter((autre) => autre !== rappel);
  };
}

function prevenirLesAbonnes(): void {
  for (const rappel of ecouteurs) rappel();
}

/**
 * Lit une valeur dans le stockage du navigateur, sinon dans le cookie pose par
 * le serveur. Safari vide le premier au bout de sept jours sans visite, le
 * second reste (voir cookiesDeMesure.ts).
 */
function lire(cle: string, cookie: string): string | null {
  try {
    const locale = localStorage.getItem(cle);
    if (locale) return locale;
  } catch {
    // Stockage refuse : le cookie peut encore repondre.
  }

  try {
    return lireUnCookie(document.cookie, cookie);
  } catch {
    return null;
  }
}

const reponse = () => lire(CLE_ACCORD, COOKIE_REPONSE);

/** La personne a-t-elle refuse d'etre reconnue sur cet appareil ? */
export function refusDonne(): boolean {
  return reponse() === "non";
}

/**
 * Le bandeau a-t-il ete lu ? « oui » vient de « C'est note », « non » d'un refus.
 * Le script du gabarit lit les deux memes valeurs avant le premier rendu (voir
 * app/(app)/layout.tsx).
 */
export function bandeauLu(): boolean {
  const donnee = reponse();
  return donnee === "oui" || donnee === "non";
}

/** Nulle tant que le bandeau n'a pas ete ferme. */
type Reponse = "oui" | "non" | null;

/** Ecrit dans le stockage du navigateur, sans se plaindre s'il est refuse. */
function retenir(donnee: Reponse, numero: string | null): void {
  try {
    if (donnee) localStorage.setItem(CLE_ACCORD, donnee);
    if (numero) localStorage.setItem(CLE_IDENTITE, numero);
    else localStorage.removeItem(CLE_IDENTITE);
  } catch {
    // Le cookie prend le relais.
  }
}

/** Demande au serveur de poser les memes valeurs en cookie. */
function confierAuServeur(donnee: Reponse, numero: string | null): void {
  fetch("/api/mesure", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reponse: donnee, numero }),
    keepalive: true,
  }).catch(() => {
    // Hors ligne : la prochaine visite recommencera.
  });
}

/** Retient le refus et efface le numero : le site compte alors par onglet. */
export function refuserLeSuivi(): void {
  retenir("non", null);
  // Tout de suite, sans attendre le serveur.
  document.cookie = `${COOKIE_VISITEUR}=; path=/; max-age=0`;
  confierAuServeur("non", null);
  prevenirLesAbonnes();
}

/** « C'est note » : le bandeau ne revient plus. Revient aussi sur un refus. */
export function fermerLeBandeau(): void {
  const numero = numeroConnu() ?? tirerUnNumero();
  retenir("oui", numero);
  confierAuServeur("oui", numero);
  prevenirLesAbonnes();
}

function numeroConnu(): string | null {
  const numero = lire(CLE_IDENTITE, COOKIE_VISITEUR);
  return numero && NUMERO_VALIDE.test(numero) ? numero : null;
}

/**
 * Cree le numero a la premiere visite, puis le renouvelle une fois par onglet :
 * remet en place ce que Safari a efface et repousse l'expiration du cookie.
 * Apres un refus, ne renouvelle que le refus.
 */
export function entretenirLIdentite(): void {
  const refus = refusDonne();

  try {
    if (sessionStorage.getItem(CLE_RENOUVELEE) && (refus || numeroConnu())) return;
    sessionStorage.setItem(CLE_RENOUVELEE, "1");
  } catch {
    // Sans stockage de session, on renouvelle a chaque page : sans consequence.
  }

  if (refus) {
    confierAuServeur("non", null);
    return;
  }

  const numero = numeroConnu() ?? tirerUnNumero();
  const donnee = bandeauLu() ? "oui" : null;
  retenir(donnee, numero);
  confierAuServeur(donnee, numero);
}

/** L'identite durable, ou null si la personne l'a refusee. */
export function identiteDurable(): string | null {
  return refusDonne() ? null : numeroConnu();
}
