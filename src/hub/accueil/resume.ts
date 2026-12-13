import { enLocal, versChampDate } from "@/hub/dates";

/**
 * Les petits calculs du nouvel accueil, sans base : le bilan de la saison,
 * le delai avant le prochain match et la phrase d'accueil.
 */

export type Bilan = { victoires: number; nuls: number; defaites: number };
export type Resultat = "V" | "N" | "D";
type MatchJoue = { score: string | null; domicile: boolean };

/** Le resultat du club, ou null sans score lisible. */
export function resultatDe(match: MatchJoue): Resultat | null {
  const lu = /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(match.score ?? "");
  if (!lu) return null;
  const club = Number(match.domicile ? lu[1] : lu[2]);
  const adversaire = Number(match.domicile ? lu[2] : lu[1]);
  return club > adversaire ? "V" : club < adversaire ? "D" : "N";
}

/** Victoires, nuls et defaites du club, sur les matchs qui ont un score lisible. */
export function bilanSaison(matchs: readonly MatchJoue[]): Bilan {
  const bilan: Bilan = { victoires: 0, nuls: 0, defaites: 0 };
  for (const match of matchs) {
    const resultat = resultatDe(match);
    if (resultat === "V") bilan.victoires++;
    else if (resultat === "D") bilan.defaites++;
    else if (resultat === "N") bilan.nuls++;
  }
  return bilan;
}

/**
 * La forme : les derniers resultats, du plus ancien au plus recent, comme on
 * les lit. La liste recue va du match le plus recent au plus ancien.
 */
export function formeRecente(matchs: readonly MatchJoue[], combien = 5): Resultat[] {
  return matchs
    .map(resultatDe)
    .filter((r): r is Resultat => r !== null)
    .slice(0, combien)
    .reverse();
}

/** « Aujourd'hui », « Demain », « Dans 6 jours » : en jours civils belges, pas en tranches de 24 heures. */
export function dansCombien(debut: string, maintenant: Date): string {
  const jour = (date: string | Date) => Date.parse(`${versChampDate(date)}T12:00:00Z`);
  const jours = Math.round((jour(debut) - jour(maintenant)) / 86_400_000);
  if (jours <= 0) {
    // Le jour meme, c'est l'heure qui compte.
    const minutes = Math.round((Date.parse(debut) - maintenant.getTime()) / 60_000);
    if (minutes <= 0) return "Aujourd'hui";
    return minutes < 60 ? `Dans ${minutes} min` : `Dans ${Math.floor(minutes / 60)} h`;
  }
  if (jours === 1) return "Demain";
  return `Dans ${jours} jours`;
}

/** Les derniers matchs joues, du plus recent au plus ancien, avec leur resultat. */
export function derniersResultats<M extends MatchJoue>(matchs: readonly M[], combien = 3): Array<{ match: M; resultat: Resultat }> {
  const joues: Array<{ match: M; resultat: Resultat }> = [];
  for (const match of matchs) {
    const resultat = resultatDe(match);
    if (resultat) joues.push({ match, resultat });
    if (joues.length === combien) break;
  }
  return joues;
}

/**
 * Le club et ses voisins au classement : `autour` equipes de chaque cote,
 * decalees quand il est en tete ou en queue pour garder le meme nombre de
 * lignes. `ecart` compte les points par rapport au club.
 */
export function voisinsDuClassement<L extends { isClub: boolean; points: number }>(
  classement: readonly L[],
  autour = 2,
): Array<L & { ecart: number }> {
  const rang = classement.findIndex((ligne) => ligne.isClub);
  if (rang < 0) return [];
  const taille = Math.min(classement.length, autour * 2 + 1);
  const debut = Math.max(0, Math.min(rang - autour, classement.length - taille));
  const club = classement[rang];
  return classement.slice(debut, debut + taille).map((ligne) => ({ ...ligne, ecart: ligne.points - club.points }));
}

/** Les `combien` premiers sur un compteur, sans ceux qui sont a zero ; a egalite, qui a le moins joue. */
export function meilleurs<J extends { stats: { matchesPlayed: number } }>(
  joueurs: readonly J[],
  valeur: (joueur: J) => number,
  combien = 3,
): J[] {
  return joueurs
    .filter((j) => valeur(j) > 0)
    .sort((a, b) => valeur(b) - valeur(a) || a.stats.matchesPlayed - b.stats.matchesPlayed)
    .slice(0, combien);
}

/** « Bonsoir » a partir de 18 heures, a Bruxelles. */
export function salutation(maintenant: Date): string {
  return enLocal(maintenant).getHours() >= 18 ? "Bonsoir" : "Bonjour";
}

export function phraseDAccueil(aFaire: number): string {
  if (aFaire === 0) return "Rien ne vous attend";
  return aFaire === 1 ? "1 chose vous attend" : `${aFaire} choses vous attendent`;
}
