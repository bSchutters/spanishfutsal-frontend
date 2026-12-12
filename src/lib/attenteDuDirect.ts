/**
 * Ce que le site dit quand le match est la mais pas encore la diffusion.
 *
 * Les gens arrivent a l'heure annoncee sur les reseaux. Si le coup d'envoi
 * glisse de quelques minutes, ils ne voient rien, concluent a une panne ou a
 * une soiree sans direct, et ne reviennent pas. Le bandeau leur dit donc
 * que le live arrive, de lui-meme autour du coup d'envoi, ou avec les mots du
 * club quand quelqu'un a pose une annonce depuis le Hub. Il ne parle pas de
 * retard : il dit ce qui vient, pas ce qui a manque. L'annonce sert aussi a
 * prevenir qu'un match est incertain ou annule.
 *
 * Sans base ni requete : la regle se verifie a sec, et le Hub comme la route
 * du direct lisent les memes bornes.
 */

/**
 * Passe ce delai apres le coup d'envoi sans diffusion, le bandeau automatique
 * se tait : promettre plus longtemps un direct qui ne vient pas serait pire
 * que de ne rien dire. Une annonce du Hub, elle, tient jusqu'a ce qu'on la
 * retire ou que la fenetre du match se ferme.
 */
export const ATTENTE_APRES_MS = 20 * 60 * 1000;

export const MESSAGE_ANNONCE_MAX = 80;

/**
 * Ce que l'annonce dit : le live arrive, le match est incertain, ou il est
 * annule. Le premier est celui d'une annonce sans genre.
 */
export const GENRES_ANNONCE = ["arrive", "incertain", "annule"] as const;
export type GenreAnnonce = (typeof GENRES_ANNONCE)[number];

export const LIBELLES_GENRE: Record<GenreAnnonce, string> = {
  arrive: "Le live arrive",
  incertain: "Match incertain",
  annule: "Match annulé",
};

/** Le petit mot en tete du bandeau, selon ce qu'il annonce. */
export const ETIQUETTES_GENRE: Record<GenreAnnonce, string> = {
  arrive: "bientôt en direct",
  incertain: "info match",
  annule: "info match",
};

export function genreDepuis(valeur: unknown): GenreAnnonce {
  return GENRES_ANNONCE.includes(valeur as GenreAnnonce) ? (valeur as GenreAnnonce) : "arrive";
}

/** L'annonce reglee dans le Hub, telle que les parametres la gardent. */
export type AnnonceDeRetard = {
  /** Ce qu'elle annonce. Absent : le live arrive. */
  genre?: GenreAnnonce;
  /** La rencontre concernee : l'annonce ne vaut que pour elle. */
  matchId: number | null;
  /** La nouvelle heure prevue, « 22:15 », ou rien. */
  heure: string | null;
  /** Les mots du club, a la place de la phrase par defaut. */
  message: string | null;
};

export type Attente = {
  texte: string;
  /** Vrai quand la phrase vient d'une annonce du Hub et non de l'horloge. */
  annonce: boolean;
  genre: GenreAnnonce;
};

/** « 22:15 » devient « 22h15 », comme le club l'ecrit partout. */
export function heureLisible(heure: string): string {
  return heure.slice(0, 5).replace(":", "h");
}

/**
 * La phrase d'une annonce : les mots du club, sinon celle de son genre. Seul
 * « le live arrive » reprend l'heure : un match incertain ou annule n'en a pas.
 */
export function texteDeLAnnonce(annonce: Pick<AnnonceDeRetard, "heure" | "message" | "genre">): string {
  const message = annonce.message?.trim();
  if (message) return message;
  const genre = annonce.genre ?? "arrive";
  if (genre === "annule") return "Match annulé, pas de live";
  if (genre === "incertain") return "Match incertain, plus d'infos bientôt";
  if (annonce.heure) return `Le live arrive vers ${heureLisible(annonce.heure)}`;
  return "Le live arrive";
}

/**
 * L'annonce a montrer avant que la fenetre du match ne s'ouvre.
 *
 * Un forfait s'apprend parfois la veille, parfois des heures avant le coup
 * d'envoi. Ceux qui passent sur le site doivent le lire tout de suite : un
 * match incertain ou annule se dit des que l'annonce est posee dans le Hub,
 * quel que soit le jour (decision du 12/12/2026). « Le live arrive », lui,
 * attend la fenetre : le promettre a l'avance n'aurait pas de sens.
 */
export function annoncePosee({
  annonce,
  matchId,
  coupDEnvoi,
  maintenant,
}: {
  annonce: AnnonceDeRetard | null;
  matchId: number;
  coupDEnvoi: number;
  maintenant: number;
}): Attente | null {
  if (!annonce || annonce.matchId !== matchId) return null;

  const genre = annonce.genre ?? "arrive";
  if (genre === "arrive") return null;

  if (maintenant >= coupDEnvoi) return null;

  return { texte: texteDeLAnnonce(annonce), annonce: true, genre };
}

/**
 * Faut-il faire patienter, et avec quelle phrase.
 *
 * A n'appeler que pour une rencontre dans sa fenetre et sans diffusion en
 * cours. L'annonce du Hub passe devant l'horloge, et vaut meme pour une
 * rencontre que le site ne croit pas diffusee : quelqu'un l'a ecrite expres.
 */
export function attenteDuDirect({
  matchId,
  heureDuMatch,
  coupDEnvoi,
  maintenant,
  diffusee,
  annonce,
}: {
  matchId: number;
  /** L'heure du coup d'envoi telle que la fiche la porte, « 22:00 ». */
  heureDuMatch: string;
  /** Le meme instant, en millisecondes. */
  coupDEnvoi: number;
  maintenant: number;
  /** Le club diffuse-t-il cette rencontre ? */
  diffusee: boolean;
  annonce: AnnonceDeRetard | null;
}): Attente | null {
  if (annonce && annonce.matchId === matchId) {
    return { texte: texteDeLAnnonce(annonce), annonce: true, genre: annonce.genre ?? "arrive" };
  }

  if (!diffusee) return null;

  if (maintenant < coupDEnvoi) {
    return { texte: `Le live arrive à ${heureLisible(heureDuMatch)}`, annonce: false, genre: "arrive" };
  }

  if (maintenant < coupDEnvoi + ATTENTE_APRES_MS) {
    return { texte: "Le live arrive", annonce: false, genre: "arrive" };
  }

  return null;
}
