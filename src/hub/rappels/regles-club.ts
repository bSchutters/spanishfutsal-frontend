import { ajouterJoursLocaux, composerDateHeure, versChampDate } from "@/hub/dates";

/**
 * Les deux rappels qui ne viennent pas du calendrier, sans base ni reseau :
 * la feuille de stats restee vide apres un match, et le direct qui n'a pas
 * demarre. Chacun part une seule fois par match, vers ceux qui peuvent agir :
 * l'edition du module Joueurs pour la feuille, celle du module Direct pour
 * le direct.
 */

export type Fenetre = { de: Date; a: Date };
export type MessageClub = { title: string; body: string; url: string; tag: string };

const dans = (instant: number, fenetre: Fenetre) => instant >= fenetre.de.getTime() && instant <= fenetre.a.getTime();

export type MatchAFeuille = {
  id: number;
  /** Le coup d'envoi, en ISO. */
  debut: string;
  adversaire: string;
  domicile: boolean;
  score: string | null;
  etat: "a_saisir" | "a_completer" | "saisie" | "a_venir";
};

/** Combien de matins de suite la feuille est verifiee apres un match. */
export const MATINS_DE_RELANCE = 3;

/**
 * La feuille est-elle a rappeler maintenant ? Le matin qui suit le match, a
 * l'heure du rappel du matin. Si le score n'est pas encore arrive de la LFFS,
 * la feuille n'a rien a compter : la question se repose les deux matins
 * suivants. Le journal, lui, garantit un seul envoi par match.
 */
export function feuilleARappeler(match: MatchAFeuille, heureMatin: string, fenetre: Fenetre): boolean {
  if (match.etat !== "a_saisir" && match.etat !== "a_completer") return false;
  for (let jours = 1; jours <= MATINS_DE_RELANCE; jours++) {
    const matin = composerDateHeure(versChampDate(ajouterJoursLocaux(match.debut, jours)), heureMatin);
    if (matin && dans(matin.getTime(), fenetre)) return true;
  }
  return false;
}

/** Vrai si un matin de rappel tombe dans la fenetre : inutile de lire les matchs sinon. */
export function heureDuMatin(heureMatin: string, fenetre: Fenetre): boolean {
  const matin = composerDateHeure(versChampDate(fenetre.a), heureMatin);
  return matin !== null && dans(matin.getTime(), fenetre);
}

export function messageFeuille(match: MatchAFeuille): MessageClub {
  const affiche = match.domicile ? `UDA vs ${match.adversaire}` : `${match.adversaire} vs UDA`;
  return {
    title: match.etat === "a_completer" ? "Feuille de stats à compléter" : "Feuille de stats à saisir",
    body: [affiche, match.score].filter(Boolean).join(" · "),
    url: `/hub/joueurs/stats/${match.id}`,
    tag: `feuille-${match.id}`,
  };
}

/** Le delai apres le coup d'envoi au bout duquel un direct absent s'annonce. */
export const DELAI_DIRECT_MS = 5 * 60_000;

export type MatchADiffuser = {
  id: number;
  /** Le coup d'envoi, en millisecondes. */
  coupDEnvoi: number;
  /** Le club diffuse ses matchs a domicile et ceux qui portent un lien. */
  diffuse: boolean;
  /** Un retard, un doute ou une annulation deja annonces pour ce match. */
  annonce: boolean;
};

/**
 * Faut-il aller voir si la camera tourne ? Cinq minutes apres le coup d'envoi
 * d'un match que le club diffuse, sauf si quelqu'un a deja annonce un retard
 * ou une annulation : il sait.
 */
export function directAVerifier(match: MatchADiffuser, fenetre: Fenetre): boolean {
  if (!match.diffuse || match.annonce || Number.isNaN(match.coupDEnvoi)) return false;
  return dans(match.coupDEnvoi + DELAI_DIRECT_MS, fenetre);
}

export function messageDirect(match: { id: number; affiche: string; heure: string }): MessageClub {
  return {
    title: "Le direct n'a pas démarré",
    body: `${match.affiche} · coup d'envoi à ${match.heure.replace(":", "h")}`,
    url: "/hub/retard",
    tag: `direct-${match.id}`,
  };
}
