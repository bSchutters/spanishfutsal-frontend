"use client";

import { useEffect } from "react";

import { envoyerEnPartant, envoyerLeParcours, noterLeRetard, noterLImage, noterUneAttente } from "@/lib/parcours";
import { useLiveStore } from "@/store/useLiveStore";

const RELEVE_MS = 30_000;

// En dessous, personne ne l'a remarque. Le meme seuil que les coupures.
const ATTENTE_MIN_MS = 1_000;

// Au-dela, ce n'est plus une attente vecue mais un lecteur laisse ouvert.
const ATTENTE_MAX_MS = 60_000;

/**
 * Ce que le spectateur a vecu : l'image est-elle venue, combien de temps a-t-il
 * attendu, avec quel retard regarde-t-il.
 *
 * Ecoute la balise video de l'exterieur, sans rien changer a la lecture.
 */
export function useMesureDuLecteur(video: React.RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const element = video.current;
    if (!element) return;

    let aJoue = false;
    let attendDepuis: number | null = null;

    const cloreLAttente = () => {
      if (attendDepuis === null) return;
      const duree = Math.min(Date.now() - attendDepuis, ATTENTE_MAX_MS);
      attendDepuis = null;
      if (duree >= ATTENTE_MIN_MS) noterUneAttente(duree);
    };

    /**
     * La fin d'une attente qu'aucune image n'a close. Sans direct, c'est le plus
     * souvent la fin du match : on ne compte pas de coupure. Si le reseau de la
     * salle avait lache, le retour de l'image la compte (voir surImage).
     */
    const finirSansImage = () => {
      if (useLiveStore.getState().live) cloreLAttente();
      else attendDepuis = null;
    };

    const surImage = () => {
      aJoue = true;
      cloreLAttente();
      noterLImage();
    };

    const surAttente = () => {
      // Le premier chargement se lit deja entre le clic et l'image, et un saut
      // demande par le spectateur n'est pas une coupure.
      if (aJoue && !element.seeking) attendDepuis ??= Date.now();
    };

    // Une pause n'est pas une attente : seul ce qui la precede compte.
    const surPause = () => finirSansImage();

    const releve = setInterval(() => {
      if (aJoue && !element.paused && element.seekable.length) {
        const retard = element.seekable.end(element.seekable.length - 1) - element.currentTime;
        if (retard >= 0 && Number.isFinite(retard)) noterLeRetard(retard);
      }

      envoyerLeParcours();
    }, RELEVE_MS);

    const enPartant = () => {
      finirSansImage();
      envoyerEnPartant();
    };

    element.addEventListener("playing", surImage);
    element.addEventListener("waiting", surAttente);
    element.addEventListener("pause", surPause);
    window.addEventListener("pagehide", enPartant);

    return () => {
      clearInterval(releve);
      element.removeEventListener("playing", surImage);
      element.removeEventListener("waiting", surAttente);
      element.removeEventListener("pause", surPause);
      window.removeEventListener("pagehide", enPartant);
      finirSansImage();
      envoyerLeParcours();
    };
  }, [video]);
}
