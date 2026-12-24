"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { noterLaProvenance } from "@/lib/provenance";
import { lectureDuDirect, useLiveStore } from "@/store/useLiveStore";
import { PointDirect } from "./point-direct";

// Si la route ne dit rien, on repasse dans un quart d'heure.
const RAPPEL_DEFAUT = 900;

/**
 * Rythme pendant qu'un lecteur est ouvert.
 *
 * Celui qui regarde le match a le compteur sous les yeux et voit chaque
 * changement ; celui qui lit le classement n'en a que faire. On accelere donc
 * seulement pour lui, et le cache du CDN fait que cette impatience ne coute
 * presque rien.
 */
const RAPPEL_LECTEUR = 10;

/**
 * Le bandeau du direct, monte dans la navigation, donc present sur toutes les
 * pages. Le direct est un etat du club et non d'une page : quelqu'un qui arrive
 * sur le classement doit voir que le match est en cours.
 *
 * C'est aussi le seul endroit qui interroge la route. Elle repond avec le delai
 * avant la prochaine verification, ce qui evite d'appeler toutes les minutes,
 * jour et nuit, pour une rencontre par semaine.
 */
export default function LiveBanner() {
  const live = useLiveStore((s) => s.live);
  const attente = useLiveStore((s) => s.attente);
  const setLive = useLiveStore((s) => s.setLive);
  const setHauteurBandeau = useLiveStore((s) => s.setHauteurBandeau);
  const ouvrir = useLiveStore((s) => s.ouvrir);
  const reveil = useLiveStore((s) => s.reveil);
  const lecteurOuvert = useLiveStore((s) => s.lecture !== null);
  const bandeau = useRef<HTMLDivElement>(null);

  // Le bandeau est monte sur toutes les pages : c'est le seul endroit qui voie
  // la premiere, donc le seul qui puisse relever d'ou le visiteur arrive avant
  // que la navigation n'efface l'information.
  useEffect(() => noterLaProvenance(), []);

  useEffect(() => {
    let arrete = false;
    let minuteur: ReturnType<typeof setTimeout>;
    let verifieA = 0;

    const verifier = async () => {
      let rappel = RAPPEL_DEFAUT;
      verifieA = Date.now();

      try {
        // Sans `no-store`, le navigateur sert sa propre copie et le bandeau
        // relit ce qu'il a deja : le nombre de spectateurs ne bougeait qu'apres
        // un rechargement force. Le rythme est decide ici, pas par le cache.
        const res = await fetch("/api/live-status", { cache: "no-store" });

        if (res.ok) {
          const data = await res.json();
          rappel = data.nextCheckIn ?? RAPPEL_DEFAUT;
          if (lecteurOuvert) rappel = Math.min(rappel, RAPPEL_LECTEUR);

          if (!arrete) {
            setLive(
              data.live
                ? {
                    url: data.url,
                    videoId: data.videoId ?? null,
                    hlsUrl: data.hlsUrl ?? null,
                    // Affiche des le premier spectateur, puisqu'il compte
                    // maintenant les gens qui regardent vraiment chez nous.
                    // Zero reste tu : ecrire « 0 spectateur » a cote d'un
                    // direct qui commence ne renseigne personne.
                    viewers:
                      typeof data.viewers === "number" && data.viewers > 0
                        ? data.viewers
                        : null,
                    match: data.match ?? null,
                    attendreJusqua:
                      typeof data.attendreJusqua === "number" ? data.attendreJusqua : null,
                  }
                : null,
              // Pas encore de diffusion, mais une rencontre a attendre : la
              // route donne la phrase, le bandeau la montre.
              !data.live && typeof data.attente?.texte === "string"
                ? {
                    texte: data.attente.texte,
                    etiquette: typeof data.attente.etiquette === "string" ? data.attente.etiquette : "bientôt en direct",
                    match: data.attente.match ?? null,
                  }
                : null,
            );
          }
        }
      } catch {
        // Hors ligne ou route indisponible : on garde l'etat precedent plutot
        // que de faire disparaitre un bandeau deja affiche.
      }

      if (!arrete) minuteur = setTimeout(verifier, rappel * 1000);
    };

    verifier();

    // Un telephone verrouille fige les minuteurs : au retour, le bandeau
    // montrait encore l'etat d'avant la mi-temps, ou rien du tout.
    const surRetour = () => {
      if (document.hidden || Date.now() - verifieA < RAPPEL_LECTEUR * 1000) return;
      clearTimeout(minuteur);
      verifier();
    };
    document.addEventListener("visibilitychange", surRetour);

    return () => {
      arrete = true;
      clearTimeout(minuteur);
      document.removeEventListener("visibilitychange", surRetour);
    };
    // `reveil` en dependance : quand le lecteur voit sa source refusee, il
    // l'incremente, l'effet est rejoue, le minuteur en cours est annule et la
    // route interrogee tout de suite. Il recoit ainsi une adresse fraiche en
    // une seconde au lieu d'attendre le prochain rendez-vous.
  }, [setLive, reveil, lecteurOuvert]);

  const affiche = Boolean(live || attente);

  useEffect(() => {
    const element = bandeau.current;
    if (!element) return;

    // La navigation est fixe : le bandeau qu'elle porte ne pousse rien. Sa
    // hauteur est donc mesuree ici et reportee par un cale-pied dans le flux,
    // faute de quoi le haut de chaque page passe dessous. Elle est mesuree
    // plutot que devinee : le bandeau se replie sur deux lignes en petite
    // largeur.
    const observateur = new ResizeObserver(([entree]) =>
      setHauteurBandeau(entree.contentRect.height),
    );
    observateur.observe(element);

    return () => {
      observateur.disconnect();
      setHauteurBandeau(0);
    };
    // L'element n'existe que si le bandeau est affiche : l'effet est rejoue
    // quand il apparait ou disparait, pas a chaque verification.
  }, [affiche, setHauteurBandeau]);

  if (!live && !attente) return null;

  const match = live?.match ?? attente?.match ?? null;
  const titre = match ? `${match.homeTeam} - ${match.awayTeam}` : "Match en cours";

  // En attente : le meme bandeau, a la meme place, en or et sans bouton.
  // Il n'y a encore rien a regarder, seulement a savoir que ca vient, ou que
  // le match est incertain ou annule. Il passe au rouge de lui-meme a la
  // verification qui trouve la diffusion.
  if (!live && attente) {
    return (
      <div
        ref={bandeau}
        role="status"
        className="flex items-center gap-3 bg-spanish-accent-2 py-2 pe-[max(0.75rem,env(safe-area-inset-right))] ps-[calc(7rem+env(safe-area-inset-left))] text-spanish-bg-dark-minus sm:gap-4 sm:pe-[max(2rem,env(safe-area-inset-right))] md:ps-[calc(8rem+env(safe-area-inset-left))]"
      >
        <span className="hidden shrink-0 items-center gap-2 text-xs font-bold uppercase italic sm:flex">
          <span aria-hidden className="size-2 rounded-full bg-spanish-bg-dark-minus" />
          {attente.etiquette}
        </span>

        <span className="hidden min-w-0 truncate text-sm font-semibold md:block">
          {titre}
        </span>

        {/* La phrase est l'essentiel : sur telephone elle reste seule, sur
            trois lignes au plus : a deux, un message de 80 caracteres
            perdait sa fin, donc l'heure. */}
        <span className="line-clamp-3 min-w-0 text-xs font-semibold leading-tight sm:ms-auto sm:line-clamp-1 sm:text-sm">
          {attente.texte}
        </span>
      </div>
    );
  }

  if (!live) return null;

  // 28 px de haut, comme avant : la barre du direct ne grandit pas.
  const habillageAction = "ms-auto h-7 shrink-0";

  return (
    <div
      ref={bandeau}
      // Une seule ligne, toujours. En petite largeur le repli donnait trois
      // lignes empilees et un bandeau plus haut que la navigation. C'est
      // l'affiche qui cede, en se tronquant.
      //
      // Le blason de la navigation deborde sous la barre : le contenu commence
      // apres lui, faute de quoi il passerait dessous.
      className="flex items-center gap-3 bg-red-600 py-2 pe-[max(0.75rem,env(safe-area-inset-right))] ps-[calc(7rem+env(safe-area-inset-left))] text-white sm:gap-4 sm:pe-[max(2rem,env(safe-area-inset-right))] md:ps-[calc(8rem+env(safe-area-inset-left))]"
    >
      <span className="flex shrink-0 items-center gap-2 text-xs font-bold uppercase italic">
        <PointDirect />
        en direct
      </span>

      {/* Sous 640 px, le blason de la navigation mange cent douze pixels et il
          ne reste pas de quoi lire une affiche : tronquee, elle ne disait plus
          rien. L'essentiel tient sans elle, et la carte du match la porte. */}
      <span className="hidden min-w-0 truncate text-sm font-semibold sm:block">
        {titre}
      </span>

      {live.viewers !== null && (
        <span className="hidden shrink-0 text-xs tabular-nums lg:inline">
          {new Intl.NumberFormat("fr-BE").format(live.viewers)}{" "}
          {live.viewers > 1 ? "spectateurs" : "spectateur"}
        </span>
      )}

      {live.hlsUrl || live.videoId ? (
        <Button
          type="button"
          variant="barreDirect"
          size="sm"
          onClick={() =>
            ouvrir(
              lectureDuDirect(
                live,
                titre,
                live.match
                  ? `${live.match.competition} · ${live.match.time}`
                  : null,
              ),
            )
          }
          className={habillageAction}
        >
          Regarder
        </Button>
      ) : (
        // Diffusion hors YouTube : elle ne s'ouvre pas dans le lecteur du site.
        <Button asChild variant="barreDirect" size="sm" className={habillageAction}>
          <a href={live.url} target="_blank" rel="noreferrer">
            Regarder
          </a>
        </Button>
      )}
    </div>
  );
}
