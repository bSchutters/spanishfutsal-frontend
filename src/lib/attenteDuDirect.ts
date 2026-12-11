/**
 * Ce que le site dit quand le match est la mais pas encore la diffusion.
 *
 * Les gens arrivent a l'heure annoncee sur les reseaux. Si le coup d'envoi
 * glisse de quelques minutes, ils ne voient rien, concluent a une panne ou a
 * une soiree sans direct, et ne reviennent pas. Le bandeau leur dit donc
 * d'attendre, de lui-meme autour du coup d'envoi, ou avec les mots du club
 * quand quelqu'un a annonce un retard depuis le Hub.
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

/** L'annonce de retard reglee dans le Hub, telle que les parametres la gardent. */
export type AnnonceDeRetard = {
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
};

/** « 22:15 » devient « 22h15 », comme le club l'ecrit partout. */
export function heureLisible(heure: string): string {
  return heure.slice(0, 5).replace(":", "h");
}

/** La phrase d'une annonce : les mots du club, sinon l'heure, sinon l'essentiel. */
export function texteDeLAnnonce(annonce: Pick<AnnonceDeRetard, "heure" | "message">): string {
  const message = annonce.message?.trim();
  if (message) return message;
  if (annonce.heure) return `Direct retardé, début vers ${heureLisible(annonce.heure)}`;
  return "Le direct a un peu de retard";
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
    return { texte: texteDeLAnnonce(annonce), annonce: true };
  }

  if (!diffusee) return null;

  if (maintenant < coupDEnvoi) {
    return { texte: `Direct à ${heureLisible(heureDuMatch)}`, annonce: false };
  }

  if (maintenant < coupDEnvoi + ATTENTE_APRES_MS) {
    return { texte: "Le direct arrive dans un instant", annonce: false };
  }

  return null;
}
