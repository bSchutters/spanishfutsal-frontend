"use client";

import { useEffect, useMemo, useState } from "react";

import { useMaintenant } from "@/hooks/useMaintenant";
import { DUREE_MATCH_MS, debutDuMatch, prochainMatch } from "@/lib/statutDuMatch";
import { lectureDuDirect, useLiveStore } from "@/store/useLiveStore";
import { cn } from "@/lib/utils";
import { PointDirect } from "../live/point-direct";
import Team from "../team";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

import type { MatchPublic as Match } from "@/lib/getMatchs";
import Link from "next/link";

/**
 * Le decompte, a la precision de l'echeance. A trois jours du coup d'envoi la
 * seconde ne renseigne personne, et comme les chiffres n'ont pas tous la meme
 * largeur, elle faisait sauter la ligne a chaque battement. Elle n'apparait
 * plus que dans la derniere heure, ou elle veut dire quelque chose.
 */
function formatCountdown(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds / 60) % 60);
  const seconds = totalSeconds % 60;

  const deux = (n: number) => String(n).padStart(2, "0");

  if (days > 0) return `${deux(days)}J ${deux(hours)}H ${deux(minutes)}M`;
  if (hours > 0) return `${deux(hours)}H ${deux(minutes)}M`;

  return `${deux(minutes)}M ${deux(seconds)}S`;
}

export default function NextMatch({
  matchs,
  genereLe,
}: {
  matchs: Match[];
  /** L'instant ou le serveur a genere la page, pour le premier rendu. */
  genereLe: number;
}) {
  const [timeLeft, setTimeLeft] = useState<string>("");
  const live = useLiveStore((s) => s.live);
  const ouvrir = useLiveStore((s) => s.ouvrir);

  // La page est generee a l'avance : sans cette horloge, la carte montrait
  // encore le match d'hier jusqu'a la generation suivante.
  const maintenant = useMaintenant(genereLe);

  const nextMatch = useMemo(
    () => prochainMatch(matchs, maintenant),
    [matchs, maintenant],
  );

  // En millisecondes, lu en heure belge quel que soit le fuseau du visiteur.
  const debut = nextMatch ? debutDuMatch(nextMatch) : null;

  const [status, setStatus] = useState<"before" | "live" | "after">("before");

  useEffect(() => {
    if (debut === null) return;

    const updateStatus = () => {
      const now = Date.now();

      if (now < debut) {
        setStatus("before");
        setTimeLeft(formatCountdown(debut - now));
      } else if (now < debut + DUREE_MATCH_MS) {
        setStatus("live");
        setTimeLeft(""); // pas de countdown pendant le live
      } else {
        setStatus("after");
        setTimeLeft("");
      }
    };

    updateStatus();
    const interval = setInterval(updateStatus, 1000);
    return () => clearInterval(interval);
  }, [debut]);

  if (!nextMatch || status === "after") return null;

  const {
    homeTeam,
    homeTeamLogo,
    homeIsClub,
    awayTeam,
    awayTeamLogo,
    awayIsClub,
    hasLiveLink,
  } = nextMatch;

  // La chaine ouvre souvent une demi-heure avant le coup d'envoi. La route fait
  // foi : si elle voit une diffusion, la carte l'annonce, meme si l'horloge dit
  // que la rencontre n'a pas commence.
  const enDirect =
    live?.match?.id === nextMatch.id ||
    (status === "live" && hasLiveLink);

  // Deux conditions, et pas une de moins : la route voit une diffusion pour
  // cette rencontre precise, et cette diffusion est sur YouTube donc lisible
  // sur le site. Sinon la carte reste un lien vers le calendrier.
  const ouvreLeLecteur =
    live?.match?.id === nextMatch.id && Boolean(live.videoId || live.hlsUrl);

  const contenu = (
    <>
      {status !== "live" && !enDirect && (
        <div className="absolute sm:-top-6 -top-4 sm:p-2 p-1 w-36 flex  items-center justify-center bg-spanish-accent text-spanish-bg italic rounded-md text-sm font-bold tabular-nums">
          {timeLeft || "Prochain match"}
        </div>
      )}
      {enDirect && (
        <Badge
          variant="direct"
          className="absolute sm:-top-6 -top-4 sm:p-2 p-1 w-36 gap-2 italic text-sm"
        >
          <PointDirect />
          en direct
        </Badge>
      )}
      {status === "live" && !enDirect && (
        <div className="absolute sm:-top-6 -top-4 sm:p-2 p-1 w-40 flex items-center justify-center bg-spanish-accent text-spanish-bg italic rounded-md text-sm font-bold">
          MATCH EN COURS
        </div>
      )}

      {/* <div
        className={cn(
          " flex justify-between items-center",
          isMobile ? "w-full" : ""
        )}
      >
        <div className="flex flex-col gap-0 justify-between w-full">
          <div
            className={cn(
              "font-marjorie italic font-semibold xl:text-base text-sm",
              status === "live" && liveLink ? "text-red-500" : ""
            )}
          >
            {status === "live"
              ? liveLink
                ? "en direct"
                : "match en cours"
              : "prochain match"}
          </div>
          <p className="lg:text-sm text-xs">{status !== "live" && timeLeft}</p>
        </div>

      
        <Link href="/matchs" className="flex md:hidden">
          <Button size="sm" className="text-xs">
            calendrier
          </Button>
        </Link>
      </div> */}

      <div className="flex items-center gap-6 max-md:w-full max-md:justify-between">
        <Team
          logo={homeTeamLogo}
          teamName={homeTeam}
          isClub={homeIsClub}
          isNextMatch
          logoFirst={{ base: true, md: false }}
        />
        <p className="font-marjorie text-xl sm:text-2xl italic font-bold">vs</p>
        <Team
          logo={awayTeamLogo}
          teamName={awayTeam}
          isClub={awayIsClub}
          isNextMatch
          logoFirst={{ base: true, sm: false, md: true }}
        />
      </div>

      {/* <div className="md:flex hidden">
        {status === "live" && liveLink && (
          <Link href={liveLink} target="_blank">
            <Button className="font-nugros uppercase relative flex gap-4">
              regarder le live
              <div className="relative flex items-center justify-center">
                <div className="w-2 h-2  bg-red-500 rounded-full absolute" />
                <div className="w-2 h-2 animate-ping bg-red-500 rounded-full absolute" />
              </div>
            </Button>
          </Link>
        )}
      </div> */}
    </>
  );

  return (
    <Card
      className={cn(
        // Sur grand ecran la carte part de sa largeur habituelle et s'elargit
        // avec un nom d'adversaire long, au lieu de le laisser sortir du cadre.
        "relative lg:-mt-24 -mt-16 z-20 p-6 2xl:min-w-[33.333%] xl:w-auto xl:min-w-[40%] xl:max-w-[90%] lg:w-3/5 sm:w-2/3 w-5/6 flex flex-col md:flex-row gap-4 items-center justify-center hover:bg-spanish-bg-dark-minus cursor-pointer transition-colors duration-300",
        enDirect
          ? "border-red-600"
          : status === "live"
            ? "border-spanish-accent"
            : "",
      )}
    >
      {ouvreLeLecteur ? (
        <button
          type="button"
          onClick={() =>
            ouvrir(
              lectureDuDirect(
                live!,
                `${homeTeam} - ${awayTeam}`,
                `${nextMatch.competitionName} · ${nextMatch.time}`,
              ),
            )
          }
          aria-label={`Regarder ${homeTeam} contre ${awayTeam} en direct`}
          className="w-full flex items-center justify-center cursor-pointer"
        >
          {contenu}
        </button>
      ) : (
        <Link
          href="/matchs"
          className="w-full flex items-center justify-center"
        >
          {contenu}
        </Link>
      )}
    </Card>
  );
}
