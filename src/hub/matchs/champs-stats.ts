/**
 * Les champs d'un match que la feuille de stats du Hub ecrit, et eux seuls.
 * Le calendrier et les posts du match n'en dependent pas.
 */
export const CHAMPS_DE_STATS = ["field_players_stats", "goalkeeper_stats", "own_goals", "forfait"] as const;

const SANS_EFFET = new Set<string>([...CHAMPS_DE_STATS, "updatedAt"]);

const ecrit = (valeur: unknown) => JSON.stringify(valeur ?? null);

/**
 * Cet enregistrement n'a-t-il touche que la feuille de stats ?
 *
 * Chaque enregistrement d'une feuille relancait la synchronisation du
 * calendrier : huit lectures de contexte, puis la mise a jour de l'evenement
 * et de ses posts, pour un match dont ni la date ni le score n'avaient bouge.
 * Dans le doute, la reponse est non et la synchronisation tourne : un champ
 * ecrit autrement d'une version a l'autre compte comme un changement.
 */
export function seulesLesStatsChangent(
  avant: Record<string, unknown> | null | undefined,
  apres: Record<string, unknown>,
): boolean {
  if (!avant) return false;

  const statsChangees = CHAMPS_DE_STATS.some((champ) => ecrit(avant[champ]) !== ecrit(apres[champ]));
  if (!statsChangees) return false;

  const champs = new Set([...Object.keys(avant), ...Object.keys(apres)]);
  for (const champ of champs) {
    if (SANS_EFFET.has(champ)) continue;
    if (ecrit(avant[champ]) !== ecrit(apres[champ])) return false;
  }
  return true;
}
