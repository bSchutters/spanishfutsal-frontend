"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Panneau, Rien } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { noterUnMoment, retirerUnMoment } from "@/hub/actions/direct";
import { formaterHeure } from "@/hub/dates";
import { GENRES_MOMENT, LIBELLES_MOMENT, type GenreMoment, type Moment } from "@/hub/direct/moments";

/**
 * Noter les buts et la mi-temps, d'un geste pendant le match ou avec une heure
 * apres coup. Ils se posent ensuite sur la courbe d'audience.
 */
export default function MomentsDuMatch({
  matchId,
  affiche,
  moments,
  edition,
  enCours = false,
}: {
  matchId: number;
  affiche?: string;
  moments: Moment[];
  edition: boolean;
  /** Pendant le match, une heure laissee vide vaut maintenant. */
  enCours?: boolean;
}) {
  const [heure, setHeure] = useState("");
  const [occupe, lancer] = useTransition();
  const router = useRouter();

  if (!edition && !moments.length) return null;

  const noter = (genre: GenreMoment) =>
    lancer(async () => {
      const r = await noterUnMoment({ matchId, genre, heure });
      if (!r.ok) return void toast.error(r.erreur);
      setHeure("");
      toast.success(`${LIBELLES_MOMENT[genre]} : noté à ${formaterHeure(r.donnees!.instant)}.`);
      router.refresh();
    });

  const retirer = (id: number) =>
    lancer(async () => {
      const r = await retirerUnMoment(id);
      if (!r.ok) return void toast.error(r.erreur);
      router.refresh();
    });

  return (
    <Panneau
      titre="Moments du match"
      description={
        enCours
          ? `${affiche ? `${affiche}. ` : ""}Touchez un bouton au moment où ça arrive.`
          : "Donnez l'heure, puis touchez ce qui s'est passé."
      }
    >
      {edition ? (
        <div className="flex flex-wrap items-end gap-3 px-4 py-3">
          <div className="flex w-32 flex-col gap-1.5">
            <Label htmlFor={`moment-${matchId}`}>{enCours ? "Heure (facultatif)" : "Heure"}</Label>
            <Input
              id={`moment-${matchId}`}
              type="time"
              value={heure}
              onChange={(e) => setHeure(e.target.value)}
              className="h-10"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {GENRES_MOMENT.map((genre) => (
              <Button
                key={genre}
                type="button"
                variant="hubSecondary"
                disabled={occupe || (!enCours && !heure)}
                onClick={() => noter(genre)}
                className="h-10"
              >
                {LIBELLES_MOMENT[genre]}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {moments.length ? (
        <ul className={edition ? "divide-y divide-border border-t border-border" : "divide-y divide-border"}>
          {moments.map((moment) => (
            <li key={moment.id} className="flex min-h-11 items-center gap-3 px-4 py-1.5">
              <span className="w-14 shrink-0 text-sm tabular-nums text-muted-foreground">
                {formaterHeure(moment.instant)}
              </span>
              <span className="min-w-0 flex-1 text-sm">{LIBELLES_MOMENT[moment.genre]}</span>
              {edition ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={occupe}
                  onClick={() => retirer(moment.id)}
                  aria-label={`Retirer ${LIBELLES_MOMENT[moment.genre]} de ${formaterHeure(moment.instant)}`}
                >
                  <X className="size-4" aria-hidden />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <Rien>Rien de noté pour ce match.</Rien>
      )}
    </Panneau>
  );
}
