/**
 * Le fuseau du club, et le seul calcul qui en depend : l'instant d'une date
 * et d'une heure ecrites en heure belge.
 *
 * La LFFS, les fiches de match et les formulaires du Hub donnent tous une
 * heure de Bruxelles sans decalage ecrit. Le navigateur d'un visiteur belge la
 * lirait juste, pas une fonction Vercel, qui tourne en UTC : une rencontre de
 * 20h30 y serait placee une ou deux heures trop tot. Le site (fenetre du
 * direct, statut d'un match) et le Hub (calendrier, rappels) passent tous les
 * deux par ici, pour ne jamais diverger d'une heure un soir de match.
 *
 * Sans dependance : ce module est aussi charge dans le navigateur.
 */
export const FUSEAU_DU_CLUB = "Europe/Brussels";

const lecteurs = new Map<string, Intl.DateTimeFormat>();

function lecteur(fuseau: string): Intl.DateTimeFormat {
  let format = lecteurs.get(fuseau);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: fuseau,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    lecteurs.set(fuseau, format);
  }
  return format;
}

/** L'avance du fuseau sur UTC a cet instant, en millisecondes. */
export function decalageDuFuseau(instant: number, fuseau = FUSEAU_DU_CLUB): number {
  const lu: Record<string, number> = {};
  for (const { type, value } of lecteur(fuseau).formatToParts(instant)) {
    if (type !== "literal") lu[type] = Number(value);
  }
  const local = Date.UTC(lu.year, lu.month - 1, lu.day, lu.hour, lu.minute, lu.second);
  return local - Math.floor(instant / 1000) * 1000;
}

/**
 * L'instant, en millisecondes, d'une date et d'une heure lues dans le fuseau.
 * Le mois compte a partir de 1.
 */
export function instantDansLeFuseau(
  annee: number,
  mois: number,
  jour: number,
  heure: number,
  minute: number,
  fuseau = FUSEAU_DU_CLUB,
): number {
  const naif = Date.UTC(annee, mois - 1, jour, heure, minute);
  if (Number.isNaN(naif)) return NaN;
  // Deux passes : le decalage se lit a l'instant cherche, pas a l'instant
  // naif, ce qui ne differe que dans les heures d'un changement d'heure.
  const approche = naif - decalageDuFuseau(naif, fuseau);
  return naif - decalageDuFuseau(approche, fuseau);
}
