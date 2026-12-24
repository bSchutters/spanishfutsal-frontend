"use client";

import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Ranking } from "@/lib/getRankings";
import { useRankingStore } from "@/store/useRankingStore";
import { useSeasonStore } from "@/store/useSeasonStore";
import SeasonSelector from "@/components/season-selector";
import type { SaisonPublique } from "@/lib/getSeasons";
import { ChevronDown, ChevronUp } from "lucide-react";
import Image from "@/components/image-avec-repli";
import { useEffect, useCallback } from "react";

type Stat =
  | "played"
  | "wins"
  | "draws"
  | "losses"
  | "goalsFor"
  | "goalsAgainst"
  | "goalDifference"
  | "points";

/**
 * Les colonnes, dans l'ordre du tableau. Un telephone n'a pas la place pour
 * les huit : il garde les matchs joues, la difference et les points, et le
 * detail passe sous le nom de l'equipe.
 */
const DETAIL = "hidden md:table-cell";
const COLONNES: { stat: Stat; abrege: string; nom: string; affichage?: string }[] =
  [
    { stat: "played", abrege: "J", nom: "Matchs joués", affichage: "max-md:w-7" },
    { stat: "wins", abrege: "G", nom: "Gagnés", affichage: DETAIL },
    { stat: "draws", abrege: "E", nom: "Égalités", affichage: DETAIL },
    { stat: "losses", abrege: "P", nom: "Perdus", affichage: DETAIL },
    { stat: "goalsFor", abrege: "BP", nom: "Buts pour", affichage: DETAIL },
    { stat: "goalsAgainst", abrege: "BC", nom: "Buts contre", affichage: DETAIL },
    { stat: "goalDifference", abrege: "+/-", nom: "Différence de buts" },
    { stat: "points", abrege: "PTS", nom: "Points", affichage: "max-md:font-bold" },
  ];

const CELLULE = "w-10 px-0.5 py-2 text-center tabular-nums md:w-14 md:px-2";

/**
 * Le fond dore de notre ligne, peint d'un seul tenant.
 *
 * Pose sur la ligne ou sur chaque cellule, il laissait voir le fond du site
 * dans les joints entre cellules, en fins traits verticaux, des que la page
 * etait affichee a une echelle qui ne tombe pas sur des pixels entiers. La
 * bande part donc de la derniere cellule visible et s'etend vers la gauche,
 * sous le texte, sur toute la ligne : ce qui depasse a gauche est rogne par le
 * cadre qui defile et n'ajoute aucun defilement. Elle s'arrete au-dessus du
 * trait blanc du bas.
 */
const BANDE_CLUB =
  "relative before:absolute before:inset-y-0 before:right-0 before:-z-10 before:w-[200vw] before:bg-[color-mix(in_srgb,var(--spanish-accent-2-light)_10%,var(--spanish-bg-dark))]";

/**
 * Le trait blanc sous chaque ligne, d'un seul tenant lui aussi, pour la meme
 * raison : une bordure par cellule se lisait comme une suite de cases. Il part
 * de la derniere cellule visible ; la cellule collee porte le sien, qui passe
 * par-dessus.
 */
const TRAIT =
  "relative after:absolute after:bottom-0 after:right-0 after:h-0.5 after:w-[200vw] after:bg-white";

export default function ClassementClient({
  initialRankings,
  saisons,
}: {
  initialRankings: Ranking[];
  saisons: SaisonPublique[];
}) {
  const { isLoading, fetchRankings, reset } = useRankingStore();
  const { setSelectedSeason } = useSeasonStore();
  const isArchived = useSeasonStore((s) => s.isArchivedSeason());

  // Le classement rendu par le serveur tient jusqu'au premier changement de
  // saison. Sans cela, la page repartirait d'un tableau vide a l'hydratation.
  const fetchedRankings = useRankingStore((s) => s.rankings);
  const hasFetched = useRankingStore((s) => s.hasFetched);
  const rankings = hasFetched ? fetchedRankings : initialRankings;

  useEffect(() => {
    // A chaque arrivee sur la page, on repart des donnees du serveur : sans ce
    // reset, un classement d'archive consulte auparavant resterait affiche sous
    // un selecteur revenu a la saison active.
    setSelectedSeason(null);
    reset();
  }, [reset, setSelectedSeason]);

  const handleSeasonChange = useCallback(
    (seasonId: number | null) => {
      fetchRankings(seasonId);
    },
    [fetchRankings],
  );

  if (isLoading) {
    return (
      <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
        <div className="w-full flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-4xl font-marjorie italic font-bold">
            Classement
          </h1>
          <SeasonSelector
            onSeasonChange={handleSeasonChange}
            prefetch="rankings"
            saisons={saisons}
          />
        </div>
        <Card className="flex flex-col h-full">
          <div className="flex justify-between items-center w-full font-bold uppercase text-white/70 p-2">
            <p>équipes</p>
          </div>
          <div className="w-full flex flex-col gap-1 p-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex justify-between items-center p-2">
                <div className="flex gap-4 items-center">
                  <Skeleton className="w-4 h-4 bg-spanish-bg-lighter rounded" />
                  <Skeleton className="w-8 h-8 bg-spanish-bg-lighter rounded-full" />
                  <Skeleton className="w-32 h-4 bg-spanish-bg-lighter rounded" />
                </div>
                <div className="flex gap-4">
                  <Skeleton className="w-8 h-4 bg-spanish-bg-lighter rounded" />
                  <Skeleton className="w-8 h-4 bg-spanish-bg-lighter rounded" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
        <div className="w-full flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-4xl font-marjorie italic font-bold">
            Classement
          </h1>
          <SeasonSelector
            onSeasonChange={handleSeasonChange}
            prefetch="rankings"
            saisons={saisons}
          />
        </div>
        <Card className="h-full max-md:p-2">
          {rankings.length === 0 ? (
            // Les marges, la typo et le retour a la ligne d'avant : Empty
            // pose des marges plus larges, un titre plus petit et des
            // lignes equilibrees.
            <Empty className="px-6 py-14 text-wrap md:px-6 md:py-14">
              <EmptyHeader className="max-w-none">
                <EmptyTitle className="font-marjorie text-xl font-bold italic tracking-normal">
                  Classement pas encore disponible
                </EmptyTitle>
                <EmptyDescription className="text-sm text-white/70">
                  Il sera affiché dès sa publication par la LFFS.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            // Un vrai tableau : un lecteur d'ecran annonce « Points, 7 » au
            // lieu d'une suite de chiffres sans en-tete. Sur telephone, tout
            // tient dans la largeur, sans defilement de cote : la colonne des
            // equipes prend la place que les chiffres laissent
            // (`table-fixed`), et un nom long passe a la ligne.
            <div className="overflow-x-auto overscroll-x-contain">
              {/* Bordures separees : en mode fusionne, le trait d'une ligne
                  ne suit pas la cellule collee et disparait sous elle des
                  que le tableau defile. Voir TRAIT. */}
              <table className="isolate w-full border-separate border-spacing-0 text-sm max-md:table-fixed xl:text-base">
                <caption className="sr-only">Classement du championnat</caption>
                <thead>
                  <tr className="font-bold uppercase text-white/70">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 bg-spanish-bg-dark p-2 text-left"
                    >
                      équipes
                    </th>
                    {COLONNES.map((colonne) => (
                      <th
                        key={colonne.stat}
                        scope="col"
                        className={cn(CELLULE, colonne.affichage)}
                      >
                        <abbr title={colonne.nom} className="no-underline">
                          {colonne.abrege}
                        </abbr>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rankings.map((team, rang) => {
                    const derniere = rang === rankings.length - 1;

                    return (
                    <tr
                      key={team.teamName}
                      className={cn(
                        "uppercase",
                        // Le fond de notre ligne n'est pas ici : voir
                        // BANDE_CLUB.
                        team.isClub
                          ? "font-bold text-spanish-accent-2"
                          : "bg-spanish-bg-dark",
                      )}
                    >
                      <th
                        scope="row"
                        // Fond opaque, pour que la colonne collee masque ce
                        // qui defile dessous. Le dore de notre ligne est
                        // melange au fond au lieu d'etre pose en transparence.
                        className={cn(
                          "sticky left-0 z-10 p-2 text-left font-[inherit] max-[359px]:px-1",
                          !derniere && "border-b-2 border-white",
                          team.isClub ? "bg-[color-mix(in_srgb,var(--spanish-accent-2-light)_10%,var(--spanish-bg-dark))]" : "bg-inherit",
                        )}
                      >
                        <div className="flex items-center gap-2 md:gap-4">
                          {/* Sur telephone, l'evolution se range sous la
                              position pour laisser la largeur au nom. */}
                          <div className="flex shrink-0 flex-col-reverse items-center md:flex-row md:gap-4">
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center text-white">
                              {isArchived ||
                              !team.positionChange ||
                              team.positionChange === "no_change" ? (
                                <span aria-hidden="true">-</span>
                              ) : team.positionChange === "up" ? (
                                <ChevronUp
                                  aria-label="En hausse"
                                  className="text-green-500"
                                />
                              ) : (
                                <ChevronDown
                                  aria-label="En baisse"
                                  className="text-red-500"
                                />
                              )}
                            </span>
                            <span className="w-4 shrink-0 text-center font-marjorie font-bold italic">
                              {team.position}
                            </span>
                          </div>
                          <Image
                            src={team.teamLogo}
                            // Le nom est ecrit juste a cote.
                            alt=""
                            width={0}
                            height={0}
                            // Largeur reelle de l'emplacement (logo dans le tableau), et non celle de la fenetre.
                            sizes="32px"
                            className="h-8 w-8 shrink-0 object-contain max-[359px]:w-6"
                          />
                          {/* Le nom passe a la ligne au lieu d'etre coupe :
                              tronquees, deux equipes du meme club devenaient
                              impossibles a distinguer. */}
                          <div className="min-w-0">
                            <span className="block leading-tight text-balance wrap-anywhere max-[359px]:text-xs">
                              {team.teamName}
                            </span>
                            <span className="mt-1 block text-xs font-normal normal-case tabular-nums text-white/70 md:hidden">
                              <span aria-hidden="true">
                                {team.wins}G {team.draws}E {team.losses}P ·{" "}
                                <span className="whitespace-nowrap">
                                  {team.goalsFor}-{team.goalsAgainst}
                                </span>
                              </span>
                              <span className="sr-only">
                                {team.wins} gagnés, {team.draws} égalités,{" "}
                                {team.losses} perdus, {team.goalsFor} buts pour,{" "}
                                {team.goalsAgainst} buts contre
                              </span>
                            </span>
                          </div>
                        </div>
                      </th>
                      {COLONNES.map((colonne) => (
                        <td
                          key={colonne.stat}
                          className={cn(
                            CELLULE,
                            colonne.affichage,
                            !derniere && colonne.stat === "points" && TRAIT,
                            team.isClub &&
                              colonne.stat === "points" &&
                              BANDE_CLUB,
                          )}
                        >
                          {colonne.stat === "goalDifference" &&
                          team.goalDifference > 0
                            ? `+${team.goalDifference}`
                            : team[colonne.stat]}
                        </td>
                      ))}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        {/*
      <p className="text-4xl font-marjorie italic font-bold">
        évolution de notre position au classement par journée
      </p>

      <Graphiques /> */}
      </div>
    </>
  );
}
