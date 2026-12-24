/**
 * Les moments d'un match qu'on peut noter depuis le Hub. Sans base ni
 * configuration : lu par le navigateur, le serveur et la collection.
 */
export const GENRES_MOMENT = ["but_pour", "but_contre", "mi_temps", "reprise", "fin"] as const;

export type GenreMoment = (typeof GENRES_MOMENT)[number];

export const LIBELLES_MOMENT: Record<GenreMoment, string> = {
  but_pour: "But pour nous",
  but_contre: "But adverse",
  mi_temps: "Mi-temps",
  reprise: "Reprise",
  fin: "Fin du match",
};

export type Moment = { id: number; genre: GenreMoment; instant: string };

/** Ceux qui n'arrivent qu'une fois : les noter de nouveau corrige l'heure. */
export const estUnique = (genre: GenreMoment) => !genre.startsWith("but");

// Un match et ses arrets de jeu : au-dela, l'heure saisie est une erreur.
export const MATCH_AVANT_MS = 30 * 60 * 1000;
export const MATCH_APRES_MS = 3 * 60 * 60 * 1000;
