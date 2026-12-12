import { versChampDate } from "@/hub/dates";

/**
 * Les petits calculs du nouvel accueil, sans base : le bilan de la saison,
 * le delai avant le prochain match et la phrase d'accueil.
 */

export type Bilan = { victoires: number; nuls: number; defaites: number };

/** Victoires, nuls et defaites du club, sur les matchs qui ont un score lisible. */
export function bilanSaison(matchs: readonly { score: string | null; domicile: boolean }[]): Bilan {
  const bilan: Bilan = { victoires: 0, nuls: 0, defaites: 0 };
  for (const match of matchs) {
    const lu = /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(match.score ?? "");
    if (!lu) continue;
    const club = Number(match.domicile ? lu[1] : lu[2]);
    const adversaire = Number(match.domicile ? lu[2] : lu[1]);
    if (club > adversaire) bilan.victoires++;
    else if (club < adversaire) bilan.defaites++;
    else bilan.nuls++;
  }
  return bilan;
}

/** « Aujourd'hui », « Demain », « Dans 6 jours » : en jours civils belges, pas en tranches de 24 heures. */
export function dansCombien(debut: string, maintenant: Date): string {
  const jour = (date: string | Date) => Date.parse(`${versChampDate(date)}T12:00:00Z`);
  const jours = Math.round((jour(debut) - jour(maintenant)) / 86_400_000);
  if (jours <= 0) return "Aujourd'hui";
  if (jours === 1) return "Demain";
  return `Dans ${jours} jours`;
}

export function phraseDAccueil(aFaire: number): string {
  if (aFaire === 0) return "Rien ne vous attend";
  return aFaire === 1 ? "1 chose vous attend" : `${aFaire} choses vous attendent`;
}
