/**
 * Ou en est une rencontre a un instant donne : a venir, en cours, terminee.
 *
 * Une seule regle pour l'accueil et pour /matchs. Chacun la recalculait de son
 * cote avec `new Date("2026-03-14T20:30")`, que le moteur lit dans le fuseau de
 * la machine : juste dans un navigateur en Belgique, deux heures a cote sur le
 * serveur (UTC) et chez un visiteur a l'etranger. Ici l'heure passe par
 * `coupDEnvoi`, qui la lit toujours en heure belge.
 *
 * Fonctions pures : l'instant est un parametre, jamais lu ici.
 */

import { coupDEnvoi, FENETRE_APRES_MS } from "./fenetreDuMatch";

/** Duree pendant laquelle une rencontre est tenue pour en cours. */
export const DUREE_MATCH_MS = FENETRE_APRES_MS;

export type StatutDuMatch = "a-venir" | "en-cours" | "termine";

type Horaire = { date?: string | null; time?: string | null };

/** L'instant du coup d'envoi, ou NaN quand la date ou l'heure manque. */
export function debutDuMatch(match: Horaire): number {
  if (!match.date || !match.time) return NaN;
  return coupDEnvoi(match.date, match.time);
}

/** `null` quand la rencontre n'a pas d'horaire exploitable. */
export function statutDuMatch(
  match: Horaire,
  maintenant: number,
): StatutDuMatch | null {
  const debut = debutDuMatch(match);
  if (Number.isNaN(debut)) return null;

  if (maintenant < debut) return "a-venir";
  if (maintenant < debut + DUREE_MATCH_MS) return "en-cours";
  return "termine";
}

/** Les rencontres qui ont un horaire, de la plus ancienne a la plus recente. */
function parOrdreDeCoupDEnvoi<T extends Horaire>(matchs: T[]) {
  return matchs
    .map((match) => ({ match, debut: debutDuMatch(match) }))
    .filter((m) => !Number.isNaN(m.debut))
    .sort((a, b) => a.debut - b.debut);
}

/** La premiere rencontre qui n'est pas terminee : en cours, sinon a venir. */
export function prochainMatch<T extends Horaire>(
  matchs: T[],
  maintenant: number,
): T | undefined {
  return parOrdreDeCoupDEnvoi(matchs).find(
    (m) => maintenant < m.debut + DUREE_MATCH_MS,
  )?.match;
}

/** La derniere rencontre terminee dont le score est saisi. */
export function dernierResultat<
  T extends Horaire & { homeScore: number | null; awayScore: number | null },
>(matchs: T[], maintenant: number): T | undefined {
  return parOrdreDeCoupDEnvoi(matchs)
    .filter(
      (m) =>
        m.debut + DUREE_MATCH_MS < maintenant &&
        m.match.homeScore !== null &&
        m.match.awayScore !== null,
    )
    .pop()?.match;
}
