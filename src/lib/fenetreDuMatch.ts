/**
 * L'heure du coup d'envoi, et la fenetre autour de lui.
 *
 * Partage par la route qui detecte le direct et par celle qui compte les
 * spectateurs : les deux doivent s'accorder au signe pres sur ce qu'est une
 * rencontre en cours, faute de quoi l'une accepterait des battements que l'autre
 * declare hors sujet.
 */

import { instantDansLeFuseau } from "./fuseau";

// Un quart d'heure avant le coup d'envoi, et la meme duree de match que sur le
// front pour la fermer.
export const FENETRE_AVANT_MS = 15 * 60 * 1000;
export const FENETRE_APRES_MS = 70 * 60 * 1000;

/**
 * Jusqu'a quand le lecteur attend le retour de l'image, compte depuis le coup
 * d'envoi : une heure de match, et cinq minutes si la rencontre a pris du retard.
 *
 * La camera du club ne se coupe jamais pendant un match : une image qui disparait
 * avant cette heure est une perte de reseau, apres c'est la fin. Plus court que la
 * fenetre du direct, qui, elle, laisse un match en retard se terminer.
 */
export const ATTENTE_IMAGE_MS = (60 + 5) * 60 * 1000;

/**
 * L'instant du coup d'envoi, en millisecondes, ou NaN si la fiche est vide.
 * La date et l'heure sont en heure belge (voir fuseau.ts).
 */
export function coupDEnvoi(date: string, time: string): number {
  const jour = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  const heure = /^(\d{2}):(\d{2})/.exec(time);
  if (!jour || !heure) return NaN;
  // Une heure qui n'existe pas (« 25:00 ») reste illisible, comme avant.
  if (Number.isNaN(Date.parse(`${jour[0]}T${heure[0]}:00Z`))) return NaN;

  return instantDansLeFuseau(Number(jour[1]), Number(jour[2]), Number(jour[3]), Number(heure[1]), Number(heure[2]));
}

/** Cet instant tombe-t-il dans la fenetre ? Un coup d'envoi inconnu ne borne rien. */
export function autourDuMatch(debut: number, instant: string): boolean {
  if (Number.isNaN(debut)) return true;
  const t = Date.parse(instant);
  return t > debut - FENETRE_AVANT_MS && t < debut + FENETRE_APRES_MS;
}

/** La rencontre est-elle dans sa fenetre a cet instant ? */
export function dansLaFenetre(
  match: { date?: string | null; time?: string | null },
  now: number,
): boolean {
  if (!match.date || !match.time) return false;

  const debut = coupDEnvoi(match.date, match.time);
  if (Number.isNaN(debut)) return false;

  return now >= debut - FENETRE_AVANT_MS && now < debut + FENETRE_APRES_MS;
}
