import { create } from "zustand";

export type LiveMatch = {
  id: number;
  homeTeam: string;
  awayTeam: string;
  competition: string;
  time: string;
};

export type Live = {
  url: string;
  /** Absent si la diffusion saisie dans l'admin n'est pas sur YouTube. */
  videoId: string | null;
  /**
   * Flux HLS de la salle de diffusion du club, lu par notre propre lecteur.
   *
   * L'adresse est signee et datee : elle change a chaque verification, et celle
   * qui a servi a ouvrir le lecteur finit par etre refusee. Le lecteur s'abonne
   * donc a ce champ pour se rebrancher quand la sienne est refusee, au lieu de
   * garder jusqu'au bout celle de son ouverture.
   */
  hlsUrl: string | null;
  viewers: number | null;
  match: LiveMatch | null;
};

/**
 * Ce que le lecteur joue. Un direct n'a ni fin ni barre de progression, un
 * replay n'a ni pastille rouge ni compteur de spectateurs : c'est le meme
 * lecteur, dans deux modes.
 */
export type Lecture = {
  mode: "direct" | "replay" | "hls";
  /** Vide en mode hls, ou c'est `hlsUrl` qui porte la source. */
  videoId: string;
  hlsUrl?: string | null;
  url: string;
  affiche: string;
  contexte: string | null;
  viewers: number | null;
};

/**
 * Compose la lecture a partir du direct en cours.
 *
 * Existe parce que deux endroits ouvrent le lecteur, le bandeau et la carte du
 * match, et que l'un des deux avait ete oublie lors de l'ajout du flux du club :
 * il ouvrait le lecteur YouTube sur un identifiant vide, qui tournait
 * indefiniment. Une seule fonction, donc, et l'oubli n'est plus possible.
 */
export function lectureDuDirect(
  live: Live,
  affiche: string,
  contexte: string | null,
): Lecture {
  return {
    mode: live.hlsUrl ? "hls" : "direct",
    videoId: live.videoId ?? "",
    hlsUrl: live.hlsUrl,
    url: live.url,
    affiche,
    contexte,
    viewers: live.viewers,
  };
}

/**
 * Le match est la, pas encore la diffusion : la phrase qui fait patienter,
 * decidee par la route (horloge, ou annonce de retard posee dans le Hub).
 */
export type AttenteDuDirect = {
  texte: string;
  /** Le petit mot en tete du bandeau : « bientôt en direct », « info match ». */
  etiquette: string;
  match: LiveMatch | null;
};

type State = {
  live: Live | null;
  /** Jamais en meme temps qu'un direct : celui-ci l'efface. */
  attente: AttenteDuDirect | null;
  lecture: Lecture | null;
  /** Hauteur reelle du bandeau, en pixels. Zero quand il n'y a pas de direct. */
  hauteurBandeau: number;
  /**
   * Incremente pour demander au bandeau d'interroger la route sans attendre son
   * prochain rendez-vous. Le lecteur s'en sert quand sa source est refusee : il
   * lui faut une adresse fraiche tout de suite, pas dans quarante-cinq
   * secondes. Le bandeau reste ainsi le seul a appeler la route.
   */
  reveil: number;
  setLive: (live: Live | null, attente?: AttenteDuDirect | null) => void;
  setHauteurBandeau: (hauteur: number) => void;
  ouvrir: (lecture: Lecture) => void;
  fermer: () => void;
  reveiller: () => void;
};

/**
 * L'etat du direct, partage par tout le site.
 *
 * Le bandeau interroge la route une seule fois pour tout le monde et depose le
 * resultat ici ; les cartes de match s'y abonnent. Sans ce point commun, chaque
 * composant aurait son propre minuteur et sa propre requete.
 */
export const useLiveStore = create<State>((set, get) => ({
  live: null,
  attente: null,
  lecture: null,
  hauteurBandeau: 0,
  reveil: 0,
  setLive: (live, attente = null) =>
    set(
      live
        ? { live, attente: null }
        : {
            live: null,
            attente,
            // Le bandeau d'attente mesure lui-meme sa hauteur : la remettre a
            // zero ici la ferait sauter a chaque verification.
            ...(attente ? {} : { hauteurBandeau: 0 }),
            // La fin de la diffusion referme le lecteur, quelle qu'en soit la
            // source. Seul un replay survit : il ne depend pas du direct.
            lecture: get().lecture?.mode === "replay" ? get().lecture : null,
          },
    ),
  setHauteurBandeau: (hauteurBandeau) => set({ hauteurBandeau }),
  ouvrir: (lecture) => set({ lecture }),
  fermer: () => set({ lecture: null }),
  reveiller: () => set({ reveil: get().reveil + 1 }),
}));
