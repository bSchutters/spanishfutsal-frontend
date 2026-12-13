"use client";

import { PointDirect } from "@/components/live/point-direct";
import Team from "@/components/team";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { lectureDuDirect, useLiveStore } from "@/store/useLiveStore";
import { extractVideoId } from "@/lib/youtubeVideoId";
import { useMaintenant } from "@/hooks/useMaintenant";
import { debutDuMatch, DUREE_MATCH_MS, statutDuMatch } from "@/lib/statutDuMatch";
import { cn } from "@/lib/utils";
import type { MatchPublic as Match } from "@/lib/getMatchs";
import { useMatchsStore } from "@/store/useMatchsStore";
import { useSeasonStore } from "@/store/useSeasonStore";
import SeasonSelector from "@/components/season-selector";
import type { SaisonPublique } from "@/lib/getSeasons";
import {
  ExternalLink,
  Handshake,
  MapPin,
  MapPinned,
  Trophy,
} from "lucide-react";
import Image from "@/components/image-avec-repli";
import Link from "next/link";
import { useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";

export default function MatchsClient({
  initialMatchs,
  saisons,
  genereLe,
}: {
  initialMatchs: Match[];
  saisons: SaisonPublique[];
  /** L'instant ou le serveur a genere la page, pour le premier rendu. */
  genereLe: number;
}) {
  const live = useLiveStore((s) => s.live);
  const ouvrir = useLiveStore((s) => s.ouvrir);
  const { isLoading, fetchMatchs, reset } = useMatchsStore();
  const { setSelectedSeason } = useSeasonStore();
  const isArchived = useSeasonStore((s) => s.isArchivedSeason());

  // Le calendrier rendu par le serveur tient jusqu'au premier changement de
  // saison. Sans cela, la page repartirait d'une liste vide a l'hydratation.
  const fetchedMatchs = useMatchsStore((s) => s.matchs);
  const hasFetched = useMatchsStore((s) => s.hasFetched);
  const matchs = hasFetched ? fetchedMatchs : initialMatchs;

  useEffect(() => {
    // A chaque arrivee sur la page, on repart des donnees du serveur : sans ce
    // reset, un classement d'archive consulte auparavant resterait affiche sous
    // un selecteur revenu a la saison active.
    setSelectedSeason(null);
    reset();
  }, [reset, setSelectedSeason]);

  const handleSeasonChange = useCallback(
    (seasonId: number | null) => {
      fetchMatchs(seasonId);
    },
    [fetchMatchs],
  );

  // La page est generee a l'avance : les statuts partent de l'instant de
  // generation, puis suivent l'heure reelle une fois la page montee.
  const now = useMaintenant(genereLe);

  // Filtrer les matchs valides (ceux qui ont une date ET time valide). Le
  // coup d'envoi est lu en heure belge, quel que soit le fuseau du visiteur.
  const validMatchs = matchs
    .map((match) => ({ ...match, debut: debutDuMatch(match) }))
    .filter((match) => !Number.isNaN(match.debut))
    // Par coup d'envoi, et non par date seule : deux matchs du meme jour (un
    // tournoi) sortaient dans l'ordre de leur saisie.
    .sort((a, b) => a.debut - b.debut);

  // Trouver l'index du prochain match futur
  const closestIndex = validMatchs.findIndex((match) => match.debut >= now);

  // Fallback : dernier match joué
  const fallbackIndex =
    closestIndex !== -1
      ? closestIndex
      : validMatchs.findLastIndex((match) => match.debut < now);

  // Créer un tableau de refs
  const matchRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Le prochain match au milieu de l'ecran, sur telephone aussi : cale en
  // bas, il passait sous le bandeau de mesure d'audience, bouton Adresse
  // compris, tant que ce bandeau n'avait pas ete ferme.
  useEffect(() => {
    if (
      !isArchived &&
      fallbackIndex !== -1 &&
      matchRefs.current[fallbackIndex]
    ) {
      matchRefs.current[fallbackIndex]?.scrollIntoView({
        behavior: "instant",
        block: "center",
      });
    }
  }, [fallbackIndex, isArchived]);

  if (isLoading) {
    return (
      <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
        <div className="w-full flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-4xl font-marjorie italic font-bold">
            Nos matchs
          </h1>
          <SeasonSelector
            onSeasonChange={handleSeasonChange}
            prefetch="matches"
            saisons={saisons}
          />
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card
              key={i}
              className="flex flex-col gap-4 p-4 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="w-24 h-5 bg-spanish-bg-lighter rounded" />
                <div className="w-16 h-5 bg-spanish-bg-lighter rounded" />
              </div>
              <div className="flex justify-between items-center">
                <div className="flex gap-3 items-center">
                  <div className="w-8 h-8 bg-spanish-bg-lighter rounded-full" />
                  <div className="w-28 h-4 bg-spanish-bg-lighter rounded" />
                </div>
                <div className="flex gap-2 items-center">
                  <div className="w-6 h-6 bg-spanish-bg-lighter rounded" />
                  <div className="w-3 h-4 bg-spanish-bg-lighter rounded" />
                  <div className="w-6 h-6 bg-spanish-bg-lighter rounded" />
                </div>
                <div className="flex gap-3 items-center">
                  <div className="w-28 h-4 bg-spanish-bg-lighter rounded" />
                  <div className="w-8 h-8 bg-spanish-bg-lighter rounded-full" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
        <div className="w-full flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-4xl font-marjorie italic font-bold">
            Nos matchs
          </h1>
          <SeasonSelector
            onSeasonChange={handleSeasonChange}
            prefetch="matches"
            saisons={saisons}
          />
        </div>
        {validMatchs.map((match, index) => {
          const isLffsCompetition = !["AMICAL", "TOURNOIS"].includes(
            match.serieReference,
          );
          // Les noms d'origine sont gardes : "after" veut dire a venir.
          const statut = statutDuMatch(match, now);
          const status =
            statut === "a-venir"
              ? "after"
              : statut === "en-cours"
                ? "live"
                : "finished";

          // La route fait foi sur ce qui diffuse, y compris avant le coup
          // d'envoi : la chaine ouvre souvent une demi-heure plus tot.
          const enDirect =
            live?.match?.id === match.id ||
            (status === "live" && match.hasLiveLink);

          // Deux conditions, et pas une de moins : la route voit une diffusion
          // pour cette rencontre precise, et elle est sur YouTube donc lisible
          // sur le site.
          const ouvreLeLecteur =
            live?.match?.id === match.id &&
            Boolean(live.videoId || live.hlsUrl);

          // Le replay s'ouvre dans le lecteur du site s'il est sur YouTube.
          // Rempli a la main ou retenu par la route pendant la diffusion, le
          // champ a la meme forme dans les deux cas.
          const replayVideoId = match.replayLink
            ? extractVideoId(match.replayLink)
            : null;

          const adresse = match.venueAddress;
          const adresseComplete = adresse
            ? [adresse.street, adresse.city].filter(Boolean).join(", ")
            : "";

          const affiche = `${match.homeTeam} - ${match.awayTeam}`;
          const contexte = `${match.competitionName} · ${match.time}`;

          const scoreComplet =
            match.homeScore !== null && match.awayScore !== null;

          // Une rencontre est-elle en cours, d'apres l'horloge ou d'apres la
          // route ? La seconde fait foi et voit la diffusion avant le coup
          // d'envoi, sans quoi le lisere du prochain match l'emporterait sur le
          // rouge du direct.
          const hasLiveMatch =
            Boolean(live) ||
            validMatchs.some(
              (m) => now >= m.debut && now < m.debut + DUREE_MATCH_MS,
            );

          return (
            <div
              className={cn(
                "relative lg:p-6 p-4 bg-spanish-bg-dark rounded-lg flex lg:flex-row flex-col items-center justify-between gap-8",
                enDirect
                  ? "border-2 border-red-600"
                  : status === "live"
                    ? "border-2 border-spanish-accent-2"
                    : "",
                fallbackIndex === index &&
                  !isArchived &&
                  !hasLiveMatch &&
                  "border-2 border-spanish-accent",
              )}
              key={index}
              ref={(el) => {
                matchRefs.current[index] = el;
              }}
            >
              <div className="flex items-center lg:gap-3 gap-2 lg:w-1/6 w-full text-end justify-between lg:justify-start lg:text-start">
                {isLffsCompetition && (
                  <Image
                    src="/assets/images/lffs.png"
                    // « LFFS » est ecrit juste a cote.
                    alt=""
                    width={0}
                    height={0}
                    // Largeur reelle de l'emplacement (logo dans une rencontre), et non celle de la fenetre.
                    sizes="96px"
                    className="w-6 h-auto"
                  />
                )}
                {match.serieReference === "AMICAL" && (
                  <div>
                    <Handshake className="w-6 h-auto text-spanish-accent" />
                  </div>
                )}
                {match.serieReference === "TOURNOIS" && (
                  <div>
                    <Trophy className="w-6 h-auto text-spanish-accent" />
                  </div>
                )}
                <div className="flex flex-col text-sm  leading-4">
                  <p className="font-bold">
                    {isLffsCompetition ? "LFFS " : ""}
                    {match.competitionName}
                  </p>
                  {match.date && (
                    <p className="capitalize">
                      {new Date(match.debut).toLocaleDateString("fr-FR", {
                        timeZone: "Europe/Brussels",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      • {match.time}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid gap-2 sm:gap-0 grid-cols-[1fr_auto_1fr]">
                <Team
                  logo={match.homeTeamLogo}
                  teamName={match.homeTeam}
                  isClub={match.homeIsClub}
                  forfait={match.forfait && !match.homeIsClub}
                  isMatchPage
                  logoFirst={{ base: true, md: false }}
                />
                {/* La colonne suit le score : a 50 px, « 14 - 12 » passait sur
                    deux lignes. Un seul score saisi n'est pas un resultat. */}
                {status === "finished" && !scoreComplet ? (
                  <p className="flex min-w-[50px] items-center justify-center px-1 text-center text-xs font-bold uppercase leading-tight text-white/70 xl:min-w-[100px]">
                    Score
                    <br />à venir
                  </p>
                ) : (
                  <p className="flex min-w-[50px] items-center justify-center whitespace-nowrap px-1 font-marjorie text-2xl font-bold italic tabular-nums xl:min-w-[100px]">
                    {status === "finished"
                      ? match.homeScore + " - " + match.awayScore
                      : "vs"}
                  </p>
                )}
                <Team
                  logo={match.awayTeamLogo}
                  teamName={match.awayTeam}
                  isClub={match.awayIsClub}
                  forfait={match.forfait && !match.awayIsClub}
                  isMatchPage
                  logoFirst
                />
              </div>

              <div
                className={cn(
                  "w-full lg:w-1/6 flex items-center lg:justify-end justify-center",
                  // Sous 640 px, un match termine sans replay n'a rien a
                  // proposer : le bloc disparait, en CSS et non apres coup.
                  !match.replayLink && status === "finished" && "max-sm:hidden",
                )}
              >
                <div
                  className={cn(
                    "flex items-center gap-2 w-full lg:w-auto", // S'il y a deux boutons (replay/live + adresse)
                    enDirect ? "justify-between" : "justify-center",
                  )}
                >
                  {status === "finished" &&
                    match.replayLink &&
                    (replayVideoId ? (
                      <Button
                        onClick={() =>
                          ouvrir({
                            mode: "replay",
                            videoId: replayVideoId,
                            url: match.replayLink,
                            affiche,
                            contexte,
                            viewers: null,
                          })
                        }
                        className="font-nugros uppercase"
                      >
                        replay
                      </Button>
                    ) : (
                      // Replay heberge ailleurs : il reste un lien sortant,
                      // qui devient le bouton lui-meme plutot que de
                      // l'envelopper.
                      <Button asChild className="font-nugros uppercase">
                        <Link href={match.replayLink} target="_blank">
                          replay
                          <ExternalLink />
                        </Link>
                      </Button>
                    ))}

                  {ouvreLeLecteur ? (
                    <Button
                      variant="direct"
                      onClick={() =>
                        ouvrir(lectureDuDirect(live!, affiche, contexte))
                      }
                      aria-label={`Regarder ${match.homeTeam} contre ${match.awayTeam} en direct`}
                      className="font-nugros uppercase"
                    >
                      <PointDirect />
                      regarder
                    </Button>
                  ) : (
                    enDirect && (
                      <Badge
                        variant="direct"
                        className="gap-2 px-2.5 py-1 italic"
                      >
                        <PointDirect />
                        en direct
                      </Badge>
                    )
                  )}
                  {/* Pas d'adresse connue, pas de bouton : il ouvrait une
                      notification vide. */}
                  {adresse && status !== "finished" && (
                    <Button
                      className="font-nugros uppercase"
                      onClick={() => {
                        toast(
                          <div className="flex flex-col">
                            {match.venueName && (
                              <p className="text-xs uppercase opacity-70">
                                {match.venueName}
                              </p>
                            )}
                            <p className="font-bold">{adresse.street}</p>
                            <p>{adresse.city}</p>
                            {/* Rien n'est demande a Google avant ce clic. */}
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adresseComplete)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 underline underline-offset-2"
                            >
                              Itinéraire
                            </a>
                          </div>,
                          {
                            icon: <MapPinned />,
                            duration: 50000,
                            action: {
                              label: "Copier l'adresse",
                              onClick: () => {
                                navigator.clipboard.writeText(adresseComplete);
                              },
                            },
                          },
                        );
                      }}
                    >
                      Adresse
                      <MapPin />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
