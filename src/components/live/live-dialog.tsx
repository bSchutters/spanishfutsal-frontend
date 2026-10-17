"use client";

import { useEffect, useRef } from "react";
import { ExternalLink, X } from "lucide-react";

import { useLiveStore } from "@/store/useLiveStore";
import YoutubePlayer from "./youtube-player";
import HlsPlayer from "./hls-player";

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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
        {/* La pastille du direct vit dans la barre du lecteur, ou elle est a sa
            place. L'ecrire ici aussi la doublonnait a deux centimetres. */}
        <p className="text-sm font-semibold uppercase">{lecture.affiche}</p>

        {!enDirect && (
          <span className="text-xs uppercase tracking-wide opacity-70">
            Replay
          </span>
        )}

        {compte !== null && compte > 0 && (
          <span className="hidden text-xs tabular-nums opacity-80 sm:inline">
            {new Intl.NumberFormat("fr-BE").format(compte)}{" "}
            {compte > 1 ? "spectateurs" : "spectateur"}
          </span>
        )}

        <button
          type="button"
          onClick={close}
          aria-label="Fermer le lecteur"
          className="ms-auto flex size-9 cursor-pointer items-center justify-center rounded-md border-2 border-spanish-bg-lighter bg-spanish-bg-lighter/40 transition-[scale,background-color] duration-200 ease-[var(--ease-out-strong)] hover:bg-spanish-bg-lighter active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spanish-accent"
        >
          <X className="size-5" aria-hidden />
        </button>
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
    </dialog>
  );
}
