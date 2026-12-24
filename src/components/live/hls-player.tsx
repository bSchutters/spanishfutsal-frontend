"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type Hls from "hls.js";

import { Button } from "@/components/ui/button";
import { usePleinEcranDeSecours } from "@/hooks/usePleinEcranDeSecours";
import { useBattementAudience } from "@/hooks/useBattementAudience";
import { useEcranAllume } from "@/hooks/useEcranAllume";
import { useMesureDuLecteur } from "@/hooks/useMesureDuLecteur";
import { avecReprise } from "@/lib/avecReprise";
import { suivreLaConnexion } from "@/lib/connexion";
import { cn } from "@/lib/utils";
import { useLiveStore } from "@/store/useLiveStore";
import { PointDirect } from "./point-direct";
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";

/**
 * Le lecteur de la diffusion du club.
 *
 * Leur diffuseur sert un flux HLS avec CORS ouvert : on le joue donc dans une
 * vraie balise video, sans cadre et sans interface etrangere, ce que YouTube
 * n'autorise pas. Le filigrane du club reste visible, il est incruste dans le
 * flux lui-meme.
 *
 * La barre de commandes est celle du lecteur YouTube, aux memes couleurs, pour
 * que le visiteur ne voie aucune difference selon la source.
 */

// Le delai avant chaque tentative de rebranchement, en millisecondes. Le dernier
// vaut pour toutes les suivantes : le lecteur n'abandonne jamais tant qu'il est
// ouvert, parce qu'une perte de reseau dans la salle n'a pas de duree connue.
const DELAIS_REPRISE_MS = [1_000, 3_000, 5_000, 10_000];

// A partir de ce nombre de tentatives, on explique au lieu de faire tourner un
// rond : le visiteur doit savoir que ca ne vient pas de chez lui.
const TENTATIVES_AVANT_MESSAGE = 3;

// Le flux ne garde que douze secondes en memoire : apres une pause plus longue,
// ce que le lecteur a sous la main est perime, et parfois son adresse aussi. On
// se rebranche a neuf plutot que de chercher ou reprendre.
const PAUSE_LONGUE_MS = 12_000;

// Une image immobile aussi longtemps alors que la lecture est demandee, c'est
// un flux mort que personne n'a signale.
const IMMOBILE_MS = 12_000;

// Le meme delai quand un morceau du match est encore en train d'arriver. Sur une
// connexion lente, rebrancher jetterait ce qui est deja telecharge, et l'image ne
// viendrait jamais.
const IMMOBILE_EN_CHARGEMENT_MS = 40_000;

// Distance au bord du direct pour une lecture native. Se placer tout au bord,
// c'est n'avoir aucune avance : l'image s'arrete aussitot pour charger.
const RECUL_DU_BORD_S = 8;

// Duree de lecture sans accroc a partir de laquelle la panne est oubliee.
const LECTURE_STABLE_MS = 30_000;

// En dessous, l'image a hesite sans que personne ne le remarque : ce n'est pas
// une coupure.
const COUPURE_MIN_MS = 1_000;

/**
 * Lance la lecture en avalant les refus attendus.
 *
 * `play()` rend une promesse, et le navigateur la refuse regulierement sans que
 * ce soit une panne : lecture automatique interdite, onglet mis en veille pour
 * economiser la batterie, appel remplace par un autre. Sans ce filet, chacun de
 * ces cas laissait une erreur rouge dans la console du visiteur.
 *
 * `surInterdit` n'est appele que si le navigateur interdit la lecture sans un
 * geste du visiteur.
 */
function lancer(element: HTMLVideoElement, surInterdit?: () => void) {
  element.play().catch((refus: unknown) => {
    if (refus instanceof DOMException && refus.name === "NotAllowedError") {
      surInterdit?.();
    }
  });
}

/**
 * Ou se placer pour etre en direct tout en gardant un peu d'avance.
 *
 * hls.js connait ce point ; en lecture native, on recule de quelques secondes
 * depuis le bord. A n'appeler que si `seekable` n'est pas vide.
 */
function pointDuDirect(element: HTMLVideoElement, instance: Hls | null): number {
  const { seekable } = element;
  const recule = seekable.end(seekable.length - 1) - RECUL_DU_BORD_S;

  return Math.max(seekable.start(0), instance?.liveSyncPosition ?? recule);
}

type FabriqueHls = typeof Hls;

let bibliotheque: Promise<FabriqueHls | null> | null = null;

/**
 * La bibliotheque, chargee une fois et seulement si elle sert.
 *
 * Import dynamique, donc paquet separe : rien de tout cela ne part avec les
 * pages, seulement quand un visiteur clique sur Regarder. La variante « light »
 * laisse de cote les pistes audio alternatives, les sous-titres et le
 * chiffrement, dont ce flux n'a pas l'usage.
 */
function chargerHls(): Promise<FabriqueHls | null> {
  if (!bibliotheque) {
    bibliotheque = avecReprise(() => import("hls.js/light"))
      .then((module) => module.default)
      .catch(() => {
        // Ne pas retenir l'echec : le prochain rebranchement redemandera.
        bibliotheque = null;
        return null;
      });
  }

  return bibliotheque;
}

export default function HlsPlayer({ url }: { url: string }) {
  const conteneur = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const lecteur = useRef<Hls | null>(null);

  const reveiller = useLiveStore((s) => s.reveiller);
  const matchId = useLiveStore((s) => s.live?.match?.id ?? null);

  const [pret, setPret] = useState(false);
  const [enLecture, setEnLecture] = useState(true);
  // Le clic sur « Regarder » autorise le son dans la plupart des navigateurs. La
  // ou il est refuse, la lecture part en muet et le bouton « Activer le son »
  // apparait (voir lancerOuCouperLeSon).
  const [muet, setMuet] = useState(false);
  const [volume, setVolume] = useState(100);
  // Le navigateur ne sait pas lire ce flux : rien a reprendre.
  const [erreur, setErreur] = useState(false);
  // Le plein ecran, avec un repli maison la ou le navigateur ne sait pas faire.
  const {
    pleinEcran,
    secours: pleinEcranDeSecours,
    dejaUtilise: pleinEcranUtilise,
    basculer: basculerPleinEcran,
  } = usePleinEcranDeSecours(conteneur, video);
  // Incremente pour rebrancher le lecteur a neuf.
  const [essai, setEssai] = useState(0);
  // Combien de rebranchements depuis la derniere lecture stable. Zero : tout va.
  const [tentatives, setTentatives] = useState(0);
  // Vrai entre une panne et le retour de l'image.
  const [figee, setFigee] = useState(false);
  // La salle ne diffuse plus, sur une perte de reseau par exemple.
  const coupee = useLiveStore((s) => s.coupeeDepuis !== null);

  // Trois mesures de confort, envoyees avec le battement. Elles ne decrivent
  // pas la personne mais la seance : a-t-elle entendu le match, l'a-t-elle mis
  // en grand, et la diffusion a-t-elle tenu. Elles s'enclenchent et ne
  // reviennent pas en arriere, c'est un vecu, pas un etat.
  const [sonActive, setSonActive] = useState(false);
  const [coupures, setCoupures] = useState(0);
  // Vrai des la premiere image. `enLecture` part a vrai avant que quoi que ce
  // soit ne joue : s'y fier comptait comme spectateur quelqu'un devant un rond
  // qui tourne, ou dont le telephone a refuse la lecture automatique.
  const [demarre, setDemarre] = useState(false);

  // Tant que la lecture tourne, le site sait qu'une personne de plus regarde.
  // En pause, ferme, ou l'onglet en arriere-plan, le compteur la laisse expirer.
  // Tant que ca joue, l'ecran ne s'eteint pas : regarder un match, c'est ne pas
  // toucher son telephone, et il se met en veille pour cette raison exacte.
  useEcranAllume(enLecture);

  useBattementAudience(
    matchId,
    {
      enLecture: enLecture && demarre && !erreur,
      son: sonActive,
      pleinEcran: pleinEcranUtilise,
      coupures,
    },
    video,
  );
  useMesureDuLecteur(video);

  // L'adresse change a chaque verification du bandeau, parce qu'elle est signee.
  // Elle est suivie dans une reference et non dans les dependances d'un effet :
  // la relier a l'effet de montage remonterait tout le lecteur toutes les
  // quarante-cinq secondes, image coupee et son avec.
  const adresse = useRef(url);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const essais = useRef(0);
  // L'instant de la mise en pause, ou null si la lecture est demandee.
  const pauseDepuis = useRef<number | null>(null);
  // Vrai si c'est la personne qui a appuye sur pause, et non son telephone.
  const pauseVoulue = useRef(false);
  // Depuis quand un morceau du match est en cours de telechargement, ou null.
  const chargeDepuis = useRef<number | null>(null);
  // Le debit de la personne, juge sur les morceaux recus (voir connexion.ts).
  const [connexionLente, setConnexionLente] = useState(false);

  /** Rebranche tout de suite, sur l'adresse la plus fraiche connue. */
  const rebrancher = useCallback(() => {
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = null;
    pauseDepuis.current = null;
    setEssai((n) => n + 1);
  }, []);

  /**
   * Une panne, et la tentative de s'en remettre.
   *
   * Deux cas attendus : l'adresse signee arrivee a expiration, et le reseau de
   * la salle qui lache puis revient. On demande au bandeau une
   * adresse fraiche et on se rebranche, de plus en plus espace, sans jamais
   * abandonner : le visiteur n'a pas a deviner qu'il faut recharger la page.
   */
  const reprendre = useCallback(() => {
    // Une tentative est deja prevue, ou la personne est en pause : dans ce cas,
    // c'est son retour qui rebranchera, pas nous dans son dos.
    if (minuteur.current || pauseDepuis.current !== null) return;

    const delai =
      DELAIS_REPRISE_MS[Math.min(essais.current, DELAIS_REPRISE_MS.length - 1)];
    essais.current += 1;
    setTentatives(essais.current);
    setFigee(true);
    reveiller();

    minuteur.current = setTimeout(() => {
      minuteur.current = null;
      // La salle ne diffuse plus : rien a rebrancher, son retour le fera
      // (voir l'abonnement plus bas).
      if (useLiveStore.getState().coupeeDepuis === null) rebrancher();
    }, delai);
  }, [rebrancher, reveiller]);

  /** Lance la lecture, sans le son si c'est la condition du navigateur. */
  const lancerOuCouperLeSon = useCallback((element: HTMLVideoElement) => {
    lancer(element, () => {
      if (element.muted) {
        setEnLecture(false);
        return;
      }

      element.muted = true;
      setMuet(true);
      lancer(element, () => setEnLecture(false));
    });
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;

    let annule = false;
    const suivi = suivreLaConnexion();
    chargeDepuis.current = null;

    const demarrer = async () => {
      const Hls = await chargerHls();
      if (annule) return;

      // hls.js d'abord partout ou il fonctionne. Chromium repond « maybe » a
      // `canPlayType` pour le HLS sans savoir le lire : s'y fier envoyait
      // l'adresse directement a la balise video, ou elle echouait.
      if (Hls?.isSupported()) {
        const instance = new Hls({ lowLatencyMode: true });
        lecteur.current = instance;
        // hls.js signale beaucoup d'incidents sans gravite, un segment en
        // retard par exemple, et se retablit seul. Seuls les incidents fatals
        // demandent une intervention, sinon on couvrirait un direct qui tourne.
        instance.on(Hls.Events.ERROR, (_evenement, incident) => {
          if (!annule && incident?.fatal) reprendre();
        });
        instance.on(Hls.Events.FRAG_LOADING, () => {
          chargeDepuis.current = Date.now();
        });
        instance.on(Hls.Events.FRAG_LOADED, (_evenement, { frag }) => {
          chargeDepuis.current = null;
          if (annule) return;
          const { start, end } = frag.stats.loading;
          setConnexionLente(suivi.recu(end - start, frag.duration * 1_000));
        });
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          if (!annule && pauseDepuis.current === null) lancerOuCouperLeSon(element);
        });
        instance.loadSource(adresse.current);
        instance.attachMedia(element);
        return;
      }

      // Safari et iOS, qui lisent le HLS nativement et ou hls.js ne sert pas.
      if (element.canPlayType("application/vnd.apple.mpegurl")) {
        element.src = adresse.current;
        lancerOuCouperLeSon(element);
        return;
      }

      // La bibliotheque n'est pas arrivee : c'est le reseau, on y reviendra.
      if (!Hls) {
        reprendre();
        return;
      }

      setErreur(true);
    };

    demarrer();

    return () => {
      annule = true;
      lecteur.current?.destroy();
      lecteur.current = null;
    };
  }, [essai, reprendre, lancerOuCouperLeSon]);

  /**
   * L'adresse fraiche est retenue pour le prochain rebranchement.
   *
   * L'abonnement direct au magasin plutot qu'un effet sur une propriete : ce
   * n'est pas un rendu qui doit declencher le rebranchement, c'est le retour de
   * la diffusion.
   */
  useEffect(() => {
    return useLiveStore.subscribe((etat, avant) => {
      if (etat.live?.hlsUrl) adresse.current = etat.live.hlsUrl;

      // La diffusion est revenue. Si l'image s'etait arretee, on repart
      // sans attendre ; si elle n'a jamais cesse, la coupure n'etait qu'une
      // reponse manquee et il ne faut surtout pas y toucher.
      const deRetour = avant.coupeeDepuis !== null && etat.coupeeDepuis === null;
      if (deRetour && essais.current > 0 && pauseDepuis.current === null) {
        rebrancher();
      }
    });
  }, [rebrancher]);

  /**
   * Ce que la balise video raconte, d'ou que vienne le geste : nos boutons, les
   * commandes d'Apple en plein ecran, ou le telephone qui met la page en veille.
   */
  useEffect(() => {
    const element = video.current;
    if (!element) return;

    let position = element.currentTime;
    let bougeA = Date.now();
    let stableDepuis = Date.now();

    const surPause = () => {
      // La fin du flux se signale aussi par une pause, que personne n'a voulue.
      if (element.ended) return;
      pauseDepuis.current ??= Date.now();
    };

    // Un telephone qu'on verrouille ou une appli qu'on ouvre met la video en
    // pause tout seul. Au retour, le match reprend sans rien demander ; une
    // pause voulue, elle, reste une pause.
    let pauseDuTelephone = false;
    const surVisibilite = () => {
      const depuis = pauseDepuis.current;

      if (document.hidden) {
        // Selon le navigateur, la pause arrive juste avant ou apres.
        pauseDuTelephone =
          !pauseVoulue.current &&
          (depuis === null || Date.now() - depuis < 1_000);
        return;
      }

      if (pauseDuTelephone && depuis !== null) lancerOuCouperLeSon(element);
      pauseDuTelephone = false;
    };

    const surLecture = () => {
      const depuis = pauseDepuis.current;
      pauseVoulue.current = false;
      // L'evenement ne part que si le navigateur a accepte la lecture : le match
      // s'entend donc vraiment.
      if (!element.muted) setSonActive(true);
      pauseDepuis.current = null;
      bougeA = Date.now();
      if (depuis !== null && Date.now() - depuis > PAUSE_LONGUE_MS) {
        reveiller();
        rebrancher();
      }
    };

    // Sans source, la balise signale une erreur qui n'en est pas une : c'est
    // l'instant ou l'on debranche l'ancienne adresse.
    const surErreur = () => {
      if (element.getAttribute("src")) reprendre();
    };

    const surveiller = setInterval(() => {
      const maintenant = Date.now();

      if (element.currentTime !== position) {
        position = element.currentTime;
        bougeA = maintenant;
        // L'image avance de nouveau, sauf pendant qu'une reprise est prevue : ce
        // sont alors les dernieres secondes de la memoire qui s'ecoulent.
        if (!minuteur.current) setFigee(false);
        if (essais.current > 0 && maintenant - stableDepuis > LECTURE_STABLE_MS) {
          essais.current = 0;
          setTentatives(0);
        }
        return;
      }

      if (maintenant - bougeA < 2_000) return;
      stableDepuis = maintenant;

      // Onglet cache ou lecture en pause : une image immobile est normale.
      if (document.hidden || pauseDepuis.current !== null) {
        bougeA = maintenant;
        return;
      }

      // Rien n'avance et le morceau suivant traine : inutile d'attendre sa fin
      // pour dire que la connexion ne suit pas.
      const attend = chargeDepuis.current;
      if (attend !== null && maintenant - attend > 10_000) {
        setConnexionLente(true);
      }

      const patience =
        chargeDepuis.current !== null ? IMMOBILE_EN_CHARGEMENT_MS : IMMOBILE_MS;
      if (maintenant - bougeA > patience) {
        bougeA = maintenant;
        reprendre();
      }
    }, 1_000);

    document.addEventListener("visibilitychange", surVisibilite);
    element.addEventListener("pause", surPause);
    element.addEventListener("play", surLecture);
    element.addEventListener("ended", reprendre);
    element.addEventListener("error", surErreur);

    return () => {
      clearInterval(surveiller);
      document.removeEventListener("visibilitychange", surVisibilite);
      element.removeEventListener("pause", surPause);
      element.removeEventListener("play", surLecture);
      element.removeEventListener("ended", reprendre);
      element.removeEventListener("error", surErreur);
    };
  }, [rebrancher, reprendre, reveiller, lancerOuCouperLeSon]);

  // Un minuteur de reprise ne doit pas survivre a la fermeture du lecteur.
  useEffect(
    () => () => {
      if (minuteur.current) clearTimeout(minuteur.current);
    },
    [],
  );

  /**
   * Le bord du direct, tel que le flux le declare a l'instant.
   *
   * Leur diffuseur ne garde que douze secondes en memoire, sur une fenetre qui
   * glisse : une pause un peu longue laisse le lecteur en dehors, et il calerait
   * sans ce rattrapage.
   */
  const auBordDuDirect = useCallback((element: HTMLVideoElement) => {
    if (!element.seekable.length) return;

    const bord = element.seekable.end(element.seekable.length - 1);
    const debut = element.seekable.start(0);

    if (element.currentTime < debut || element.currentTime > bord) {
      element.currentTime = pointDuDirect(element, lecteur.current);
    }
  }, []);

  /** Retour au bord du direct, la ou le flux en est vraiment. */
  const revenirAuDirect = useCallback(() => {
    const element = video.current;
    if (!element) return;

    // Apres une longue pause, le flux n'a parfois plus rien a proposer. La
    // lecture est demandee quand meme : c'est elle qui fait rebrancher, et sans
    // elle le bouton restait sans effet.
    if (element.seekable.length) {
      element.currentTime = pointDuDirect(element, lecteur.current);
    }
    lancer(element);
  }, []);

  /**
   * Reprendre, c'est revenir au direct.
   *
   * Sans cela, la reprise repartait de l'instant ou l'on avait mis en pause, et
   * le spectateur regardait le match avec le retard de sa pause jusqu'a la fin.
   * Mesure faite sur une vraie diffusion : vingt-deux secondes de retard apres
   * une pause de meme duree. Un direct se regarde en direct ; celui qui veut
   * revoir une action a le replay.
   */
  const basculerLecture = useCallback(() => {
    const element = video.current;
    if (!element) return;

    if (element.paused) {
      revenirAuDirect();
    } else {
      pauseVoulue.current = true;
      element.pause();
    }
  }, [revenirAuDirect]);

  const basculerSon = useCallback(() => {
    const element = video.current;
    if (!element) return;

    element.muted = !element.muted;
    setMuet(element.muted);
    if (!element.muted) setSonActive(true);
  }, []);

  const changerVolume = useCallback((valeur: number) => {
    const element = video.current;
    if (!element) return;

    element.volume = valeur / 100;
    setVolume(valeur);

    // Bouger le curseur remet le son : c'est le geste de quelqu'un qui veut
    // entendre.
    if (valeur > 0 && element.muted) {
      element.muted = false;
      setMuet(false);
      setSonActive(true);
    }
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;

    // Le lecteur attend des donnees qui ne viendront pas : il est sorti de la
    // fenetre. On le ramene au bord plutot que de le laisser caler.
    const rattraper = () => {
      noterUneAttente();
      auBordDuDirect(element);
    };

    // Une attente qui dure est une coupure vecue par le spectateur. C'est la
    // seule mesure qui dise si la diffusion a ete confortable, ce qu'aucun
    // compteur d'audience ne raconte.
    //
    // Le premier chargement n'en est pas une, ni l'attente qui suit un saut
    // demande par le spectateur : reprendre apres une pause ou revenir au
    // direct recharge toujours un instant.
    let aJoue = false;
    let attente: ReturnType<typeof setTimeout> | undefined;

    const noterUneAttente = () => {
      if (!aJoue || element.seeking || attente) return;
      attente = setTimeout(() => {
        attente = undefined;
        if (element.paused) return;
        setCoupures((n) => n + 1);
        // Une seule fois par coupure : la suivante attendra que l'image revienne.
        aJoue = false;
      }, COUPURE_MIN_MS);
    };

    const surImage = () => {
      aJoue = true;
      clearTimeout(attente);
      attente = undefined;
    };

    element.addEventListener("waiting", rattraper);
    element.addEventListener("playing", surImage);

    return () => {
      clearTimeout(attente);
      element.removeEventListener("waiting", rattraper);
      element.removeEventListener("playing", surImage);
    };
  }, [auBordDuDirect]);

  const enPanne =
    figee && (coupee || tentatives >= TENTATIVES_AVANT_MESSAGE);

  const habillageBouton =
    "flex size-8 cursor-pointer items-center justify-center rounded-md text-white sm:size-9 transition-[scale,color] duration-200 ease-[var(--ease-out-strong)] hover:text-spanish-accent-2 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spanish-accent-2";

  return (
    <div
      ref={conteneur}
      className={cn(
        "w-full bg-black",
        // Le repli : la boite occupe tout l'ecran par la mise en page, faute de
        // vrai plein ecran. L'image se cale d'elle-meme au centre en gardant ses
        // proportions, comme elle le ferait dans le plein ecran du navigateur.
        //
        // `relative` n'est pose que hors repli : le laisser des deux cotes le
        // faisait gagner sur `fixed`, et la boite ne s'etalait pas.
        pleinEcranDeSecours
          ? "fixed inset-0 z-50 h-dvh"
          : "relative aspect-video",
      )}
    >
      <video
        ref={video}
        autoPlay
        playsInline
        onPlay={() => setEnLecture(true)}
        onPause={() => setEnLecture(false)}
        onPlaying={() => setDemarre(true)}
        onLoadedData={() => setPret(true)}
        className="absolute inset-0 h-full w-full"
      />

      {(erreur || enPanne) && (
        <div
          role="status"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-spanish-bg-dark px-6 text-center"
        >
          <p className="font-semibold">
            {coupee
              ? "La diffusion est coupée pour le moment."
              : "La diffusion s'est interrompue."}
          </p>
          {!erreur && (
            <p className="text-sm opacity-80">
              {coupee
                ? "Si le match n'est pas fini, elle reprendra ici toute seule."
                : "On essaie de la relancer."}
            </p>
          )}
          {/* Reessayer plutot qu'un lien sortant : leur page reclame un mot de
              passe, y envoyer un visiteur ne l'avancerait pas. Le bouton garde
              ses 40 px de haut et son texte en 14 px. */}
          {!coupee && (
            <Button
              type="button"
              variant="spanishGold"
              onClick={() => {
                essais.current = 0;
                setTentatives(0);
                setErreur(false);
                // Plus compte comme spectateur tant que l'image n'est pas revenue.
                setDemarre(false);
                reveiller();
                rebrancher();
              }}
              className="h-10 text-sm"
            >
              Réessayer
            </Button>
          )}
        </div>
      )}

      {/* Le meme rond tournant sert au premier chargement et a la reprise : dans
          les deux cas l'image n'est pas encore la, et un message d'erreur serait
          faux puisque la lecture est en train de repartir. */}
      {(!pret || figee) && !erreur && !enPanne && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span
            role="status"
            aria-label="Chargement"
            className="size-8 animate-spin rounded-full border-2 border-white/25 border-t-spanish-accent-2"
          />
        </div>
      )}

      {/* Dit sans couvrir l'image : l'ecran de panne laisserait croire que la
          diffusion est en cause, alors que c'est la connexion de la personne. */}
      {connexionLente && !erreur && !enPanne && (
        <p
          role="status"
          className="pointer-events-none absolute inset-x-0 bottom-14 z-20 mx-auto w-fit max-w-[90%] rounded-md bg-black/80 px-3 py-1.5 text-center text-xs font-semibold sm:bottom-20 sm:text-sm"
        >
          Votre connexion est lente, l&apos;image peut se couper.
        </p>
      )}

      {pret && !erreur && muet && (
        <button
          type="button"
          onClick={basculerSon}
          className="absolute inset-x-0 top-2 z-20 mx-auto flex w-fit cursor-pointer items-center gap-2 rounded-full border-2 border-spanish-accent-2-dark bg-spanish-accent-2 px-3 py-1 text-xs font-bold uppercase text-spanish-bg-dark sm:top-4 sm:px-4 sm:py-2 sm:text-sm transition-[scale,background-color] duration-200 ease-[var(--ease-out-strong)] hover:bg-spanish-accent-2-dark active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <VolumeX className="size-3.5 sm:size-4" aria-hidden />
          Activer le son
        </button>
      )}

      {pret && !erreur && !enLecture && (
        <button
          type="button"
          onClick={basculerLecture}
          aria-label="Reprendre la lecture"
          className="group absolute inset-0 z-[6] flex cursor-pointer items-center justify-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full border-2 border-spanish-accent-2-dark bg-spanish-accent-2 sm:size-16 transition-colors duration-200 group-hover:bg-spanish-accent-2-dark">
            <Play
              className="size-5 fill-spanish-bg-dark text-spanish-bg-dark sm:size-7"
              aria-hidden
            />
          </span>
        </button>
      )}

      <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-1.5 bg-gradient-to-t from-black via-black/80 to-transparent px-2 pb-2 pt-12 sm:gap-3 sm:px-4 sm:pb-3 sm:pt-24">
        <button
          type="button"
          onClick={basculerLecture}
          aria-label={enLecture ? "Mettre en pause" : "Reprendre la lecture"}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border-2 border-spanish-accent-2-dark bg-spanish-accent-2 text-spanish-bg-dark sm:size-11 transition-[scale,background-color] duration-200 ease-[var(--ease-out-strong)] hover:bg-spanish-accent-2-dark active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {enLecture ? (
            <Pause
              className="size-4 fill-spanish-bg-dark sm:size-5"
              aria-hidden
            />
          ) : (
            <Play
              className="size-4 fill-spanish-bg-dark sm:size-5"
              aria-hidden
            />
          )}
        </button>

        <button
          type="button"
          onClick={basculerSon}
          aria-label={muet ? "Retablir le son" : "Couper le son"}
          className={habillageBouton}
        >
          {muet ? (
            <VolumeX className="size-4 sm:size-5" aria-hidden />
          ) : (
            <Volume2 className="size-4 sm:size-5" aria-hidden />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={100}
          value={muet ? 0 : volume}
          onChange={(e) => changerVolume(Number(e.target.value))}
          aria-label="Volume"
          className="hidden w-24 cursor-pointer accent-spanish-accent-2 sm:block"
        />

        <button
          type="button"
          onClick={revenirAuDirect}
          className="ms-auto flex shrink-0 cursor-pointer items-center gap-2 rounded-md bg-red-600 px-2 py-0.5 text-[0.65rem] font-bold uppercase italic text-white sm:px-2.5 sm:py-1 sm:text-xs transition-[scale,background-color] duration-200 ease-[var(--ease-out-strong)] hover:bg-red-700 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <PointDirect />
          en direct
        </button>

        <button
          type="button"
          onClick={basculerPleinEcran}
          aria-label={pleinEcran ? "Quitter le plein ecran" : "Plein ecran"}
          className={habillageBouton}
        >
          {pleinEcran ? (
            <Minimize className="size-4 sm:size-5" aria-hidden />
          ) : (
            <Maximize className="size-4 sm:size-5" aria-hidden />
          )}
        </button>
      </div>
    </div>
  );
}
