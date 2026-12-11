"use client";

import { cn } from "@/lib/utils";
import type { Match } from "@/lib/getMatchs";
import type { Ranking } from "@/lib/getRankings";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import Team from "../team";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Separator } from "../ui/separator";

export default function ResultAndStanding({
  matchs,
  rankings,
}: {
  matchs: Match[];
  rankings: Ranking[];
}) {
  const lastFinishedMatch = useMemo(() => {
    const now = new Date();

    return matchs
      .filter((match) => {
        if (!match.date || !match.time) return false;
        const matchDate = new Date(
          `${match.date}T${match.time.padEnd(5, ":00")}`
        );
        const oneHourAfter = new Date(matchDate.getTime() + 70 * 60 * 1000);
        const scoreAvailable =
          match.homeScore !== null && match.awayScore !== null;
        return oneHourAfter < now && scoreAvailable;
      })
      .map((match) => ({
        ...match,
        matchDate: new Date(`${match.date}T${match.time.padEnd(5, ":00")}`),
      }))
      .sort((a, b) => b.matchDate.getTime() - a.matchDate.getTime())[0];
  }, [matchs]);

  const index = rankings.findIndex((team) => team.isClub);
  const previousTeam = rankings[index - 1];
  const previousPreviousTeam = rankings[index - 2];
  const currentTeam = rankings[index];
  const nextTeam = rankings[index + 1];
  const nextNextTeam = rankings[index + 2];
  const standingCompact =
    index === 0
      ? [currentTeam, nextTeam, nextNextTeam].filter(Boolean)
      : index === 11
        ? [previousTeam, previousPreviousTeam, currentTeam].filter(Boolean)
        : [previousTeam, currentTeam, nextTeam].filter(Boolean);

  if (!lastFinishedMatch) return null;
  return (
    <section className="mt-16 flex flex-col lg:flex-row w-11/12 lg:gap-6 gap-12 container">
      {/* Last result */}
      <div className=" lg:w-4/5 w-full flex flex-col lg:gap-6 gap-4">
        <div className="flex justify-between items-center w-full">
          <p className="font-marjorie italic font-bold">Dernier résultat</p>
          {/* `asChild` : le lien devient le bouton lui-meme. Un lien dans un
              bouton, c'est deux cibles imbriquees, et la vraie cible cliquable
              (le lien) ne faisait que 16 px de haut. */}
          <Button asChild>
            <Link href="/matchs">voir tous les résultats</Link>
          </Button>
        </div>
        <Card className="flex flex-col gap-6">
          <div className="flex justify-between w-full">
            <Badge variant="spanishGold">
              {lastFinishedMatch.matchDate.toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}{" "}
              • {lastFinishedMatch.time}
            </Badge>
            <Badge variant="spanishGold">
              {["AMICAL", "TOURNOIS"].includes(lastFinishedMatch.serieReference)
                ? lastFinishedMatch.competitionName
                : `LFFS ${lastFinishedMatch.competitionName}`}
            </Badge>
          </div>
          <div className="flex justify-between items-center w-full">
            <Team
              logo={lastFinishedMatch.homeTeamLogo}
              teamName={lastFinishedMatch.homeTeam}
              isClub={lastFinishedMatch.homeIsClub}
              logoFirst
              className="w-1/3"
            />
            <div className="flex gap-2 items-center justify-center font-bold md:text-4xl text-2xl font-marjorie italic w-1/3">
              <p>{lastFinishedMatch.homeScore}</p>
              <p>-</p>
              <p>{lastFinishedMatch.awayScore}</p>
            </div>
            <Team
              logo={lastFinishedMatch.awayTeamLogo}
              teamName={lastFinishedMatch.awayTeam}
              isClub={lastFinishedMatch.awayIsClub}
              logoFirst={{ base: true, sm: false }}
              className="w-1/3"
            />
          </div>
          <div className="flex gap-2 items-center justify-center w-full">
            <Badge variant="spanishGold">
              <MapPin />
              <p className="text-sm font-semibold">
                {lastFinishedMatch.venueName}
              </p>
            </Badge>
          </div>
        </Card>
      </div>
      {/* Visible en ligne seulement, ou il s'etire sur la hauteur des blocs.
          En colonne il ne fait aucune hauteur mais reste un enfant de la
          section : il double l'ecart entre les deux blocs, comme avant. Non
          decoratif, comme le separateur Radix qu'il remplace. */}
      <Separator
        orientation="vertical"
        decorative={false}
        className="self-stretch rounded-full bg-spanish-bg-lighter data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-0.5"
      />
      {/* Standing  */}
      <div className=" lg:w-1/2 w-full flex flex-col lg:gap-6 gap-4">
        <div className="flex justify-between items-center w-full">
          <p className="font-marjorie italic font-bold">Classement</p>
          <Button asChild>
            <Link href="/classement">voir le classement complet</Link>
          </Button>
        </div>
        <Card className="flex flex-col h-full">
          {/* Meme gris que l'en-tete de la page classement : l'ancien bleu
              (#364a68 sur #122642) faisait un contraste de 1,7 pour 4,5 exige. */}
          <div className="flex justify-between items-center w-full font-bold uppercase text-white/70">
            <div className="flex gap-4 p-2">
              <p>#</p>
              <p>équipes</p>
            </div>
            <p>PTS</p>
          </div>
          <div className="w-full flex flex-col">
            {standingCompact.map((team) => (
              <div
                key={team.teamName}
                className={cn(
                  "flex justify-between items-center  text-lg uppercase border-b-1 p-2 border-white last:border-none",
                  team.isClub
                    ? "bg-spanish-accent-2-light/10"
                    : "",
                  team.position === 1
                    ? "rounded-t-lg"
                    : team.position === 12
                      ? "rounded-b-lg"
                      : ""
                )}
              >
                <div className="flex gap-4 ">
                  <p
                    className={cn(
                      "italic font-marjorie font-bold xl:text-base text-sm",
                      team.isClub
                        ? "text-spanish-accent-2"
                        : ""
                    )}
                  >
                    {team.position}
                  </p>
                  <p
                    className={cn(
                      "xl:text-base text-sm",
                      team.isClub
                        ? "font-bold text-spanish-accent-2"
                        : ""
                    )}
                  >
                    {team.teamName}
                  </p>
                </div>
                <p
                  className={cn(
                    "italic font-marjorie xl:text-base text-sm",
                    team.isClub
                      ? "text-spanish-accent-2 font-bold"
                      : ""
                  )}
                >
                  {team.points}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}
