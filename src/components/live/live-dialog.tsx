"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { ExternalLink, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLiveStore } from "@/store/useLiveStore";
import QuestionMesure from "./question-mesure";

/**
 * Les deux lecteurs, importes a part. Cette surimpression est dans le gabarit,
 * donc dans toutes les pages : importes directement, les lecteurs (un millier
 * de lignes) etaient telecharges par chaque visiteur, y compris les jours sans
 * match. Ils ne sont demandes qu'a l'ouverture, apres le clic sur « Regarder ».
 * Le cadre noir tient la place du lecteur le temps qu'il arrive.
 */
const EnAttente = () => <div className="aspect-video w-full bg-black" />;
const YoutubePlayer = dynamic(() => import("./youtube-player"), {
  ssr: false,
  loading: EnAttente,
});
const HlsPlayer = dynamic(() => import("./hls-player"), {
  ssr: false,
  loading: EnAttente,
});

/**
 * Le lecteur, par-dessus la page.
 *
 * Aucune facade ici : le visiteur a deja clique sur « Regarder », son intention
 * est faite. Le lecteur s'installe donc directement, ce qui ramene le match a
 * un seul clic. Rien de YouTube n'est charge tant que la surimpression est
 * fermee, puisque le cadre n'est monte qu'a l'ouverture.
 *
 * L'element `dialog` natif apporte le piegeage du clavier, la fermeture par
 * Echap, le retour du focus et l'inertie du reste de la page. Les reecrire a la
 * main est le nid a defauts d'accessibilite habituel des surimpressions.
 */
export default function LiveDialog() {
  const lecture = useLiveStore((s) => s.lecture);
  const close = useLiveStore((s) => s.fermer);

  /**
   * Le compteur vient du direct en cours, pas de la lecture.
   *
   * `lecture` est une copie prise au clic sur Regarder : son nombre de
   * spectateurs restait celui de cet instant-la, fige pour toute la duree du
   * match. Le bandeau, lui, continuait de se mettre a jour derriere la
   * surimpression, ou personne ne le voyait.
   */
  const spectateurs = useLiveStore((s) => s.live?.viewers ?? null);
  const cadre = useRef<HTMLDialogElement>(null);
  const isOpen = Boolean(lecture);

  useEffect(() => {
    const dialogue = cadre.current;
    if (!dialogue) return;

    if (isOpen && !dialogue.open) dialogue.showModal();
    if (!isOpen && dialogue.open) dialogue.close();
    // `videoId` en dependance : l'element n'est rendu qu'une fois la diffusion
    // connue, et sans cela l'effet ne repasserait jamais a son apparition.
  }, [isOpen]);

  useEffect(() => {
    const dialogue = cadre.current;
    if (!dialogue) return;

    // Ecoute directe plutot que `onClose` : l'evenement `close` ne remonte pas
    // et React ne le relaie pas. Sans cela, une fermeture par Echap laissait le
    // cadre monte, donc le son du match, et la page verrouillee au defilement.
    const surFermeture = () => close();
    dialogue.addEventListener("close", surFermeture);

    return () => dialogue.removeEventListener("close", surFermeture);
  }, [close, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    // `showModal` rend le reste de la page inerte mais ne verrouille pas son
    // defilement, qui continue de filer derriere la surimpression.
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = precedent;
    };
  }, [isOpen]);

  if (!lecture) return null;

  const enDirect = lecture.mode !== "replay";

  // Un replay n'a pas de spectateurs simultanes : son compteur reste celui de
  // la lecture, c'est-a-dire rien.
  const compte = enDirect ? spectateurs : lecture.viewers;

  return (
    <dialog
      ref={cadre}
      onClick={(e) => {
        // Le clic sur le fond, c'est-a-dire sur l'element lui-meme et non sur
        // son contenu, referme la surimpression.
        if (e.target === cadre.current) close();
      }}
      aria-label={`${enDirect ? "Diffusion en direct" : "Replay"}, ${lecture.affiche}`}
      className="lecteur-direct m-auto w-[min(96vw,1120px)] rounded-xl bg-spanish-bg-dark p-0 text-white backdrop:bg-black/80"
    >
      {/* Une seule ligne : avec un titre long, la croix tombait seule sur une
          troisieme. Le titre se replie sur deux lignes, la croix reste a droite. */}
      <div className="flex items-center gap-x-4 px-4 py-3">
        {/* La pastille du direct vit dans la barre du lecteur, ou elle est a sa
            place. L'ecrire ici aussi la doublonnait a deux centimetres. */}
        <p className="line-clamp-2 min-w-0 text-sm font-semibold uppercase">{lecture.affiche}</p>

        {!enDirect && (
          <span className="shrink-0 text-xs uppercase tracking-wide opacity-70">
            Replay
          </span>
        )}

        {compte !== null && compte > 0 && (
          <span className="hidden shrink-0 text-xs tabular-nums opacity-80 sm:inline">
            {new Intl.NumberFormat("fr-BE").format(compte)}{" "}
            {compte > 1 ? "spectateurs" : "spectateur"}
          </span>
        )}

        <Button
          type="button"
          variant="lecteur"
          size="icon"
          onClick={close}
          aria-label="Fermer le lecteur"
          className="ms-auto shrink-0"
        >
          <X className="size-5" aria-hidden />
        </Button>
      </div>

      {/* Monte a l'ouverture seulement : rien de YouTube n'est charge avant,
          et la fermeture demonte le lecteur, ce qui coupe le son. */}
      {isOpen &&
        (lecture.mode === "hls" ? (
          <HlsPlayer url={lecture.hlsUrl as string} />
        ) : (
          <YoutubePlayer
            videoId={lecture.videoId}
            url={lecture.url}
            mode={lecture.mode}
          />
        ))}

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <span className="opacity-80">{lecture.contexte ?? ""}</span>

        {/* Sortie de secours pour une video YouTube, dont la chaine peut
            refuser l'integration. Une diffusion XbotGo ne se regarde que sur le
            site : leur page reclame un mot de passe, l'y envoyer ne servirait a
            rien. */}
        {lecture.mode !== "hls" && (
          <a
            href={lecture.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spanish-accent"
          >
            Ouvrir sur YouTube
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </div>

      {lecture.mode === "hls" && <QuestionMesure />}
    </dialog>
  );
}
