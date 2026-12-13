"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Panneau, PastilleStatut, Rien } from "@/components/hub/mise-en-page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { annoncerLeRetard, retirerLAnnonce } from "@/hub/actions/direct";
import type { RencontreAAnnoncer } from "@/hub/direct/annonce";
import {
  GENRES_ANNONCE,
  LIBELLES_GENRE,
  MESSAGE_ANNONCE_MAX,
  texteDeLAnnonce,
  type AnnonceDeRetard,
  type GenreAnnonce,
} from "@/lib/attenteDuDirect";

/**
 * Regler le bandeau du site, depuis le bord du terrain.
 *
 * Le site dit deja de lui-meme que le live arrive, jusqu'a 20 minutes apres
 * le coup d'envoi, puis se tait. Ce panneau sert a le dire plus longtemps, a
 * donner une heure, ou a prevenir qu'un match est incertain ou annule. Un
 * choix, deux champs facultatifs, et l'apercu de la phrase exacte avant de
 * l'envoyer.
 */
/** « 22:00 » repousse de quelques minutes, en restant dans la journee. */
function decaler(heure: string, minutes: number): string {
  const lu = /^(\d{1,2}):(\d{2})$/.exec(heure);
  if (!lu) return heure;
  const total = Math.min(23 * 60 + 59, Number(lu[1]) * 60 + Number(lu[2]) + minutes);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export default function AnnonceRetard({
  rencontre,
  quand,
  annonce,
}: {
  rencontre: RencontreAAnnoncer | null;
  /** La date et l'heure de la rencontre, deja mises en forme. */
  quand: string;
  annonce: AnnonceDeRetard | null;
}) {
  const [enPlace, setEnPlace] = useState(annonce);
  const [genre, setGenre] = useState<GenreAnnonce>(annonce?.genre ?? "arrive");
  const [heure, setHeure] = useState(annonce?.heure ?? "");
  const [message, setMessage] = useState(annonce?.message ?? "");
  const [enCours, lancer] = useTransition();
  const [confirmation, setConfirmation] = useState(false);

  if (!rencontre) {
    return (
      <Panneau titre="Annonce du bandeau">
        <Rien>Aucune rencontre à venir.</Rien>
      </Panneau>
    );
  }

  // L'heure ne vaut que pour un live qui arrive.
  const avecHeure = genre === "arrive";
  const apercu = texteDeLAnnonce({ genre, heure: avecHeure ? heure || null : null, message: message || null });

  const annoncer = () =>
    lancer(async () => {
      const r = await annoncerLeRetard({ matchId: rencontre.id, genre, heure: avecHeure ? heure : "", message });
      if (!r.ok) return void toast.error(r.erreur);
      setEnPlace(r.donnees ?? null);
      toast.success(
        genre === "arrive"
          ? "Annonce enregistrée. Le site l'affiche à partir de 15 minutes avant le coup d'envoi."
          : "Annonce enregistrée. Le site l'affiche dès maintenant.",
      );
    });

  const retirer = () =>
    lancer(async () => {
      const r = await retirerLAnnonce();
      if (!r.ok) return void toast.error(r.erreur);
      setEnPlace(null);
      setGenre("arrive");
      setHeure("");
      setMessage("");
      toast.success("Annonce retirée.");
    });

  return (
    <Panneau
      titre="Annonce du bandeau"
      description="Sans annonce, le site dit « Le live arrive » jusqu'à 20 minutes après le coup d'envoi, puis plus rien."
    >
      <div className="flex flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="min-w-0 text-sm">
            <span className="font-medium">{rencontre.affiche}</span>
            <span className="text-muted-foreground"> · {quand}</span>
          </p>
          <span className="text-xs text-muted-foreground">
            {enPlace ? (
              <PastilleStatut couleur="var(--spanish-accent-2)" libelle="Annonce en place" />
            ) : (
              <PastilleStatut couleur="var(--muted-foreground)" libelle="Aucune annonce" />
            )}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label id="annonce-genre">Le bandeau annonce</Label>
          <ToggleGroup
            type="single"
            variant="teinte"
            size="compact"
            spacing={2}
            aria-labelledby="annonce-genre"
            value={genre}
            // Un choix reste toujours pris : toucher celui qui l'est ne le retire pas.
            onValueChange={(v) => (v ? setGenre(v as GenreAnnonce) : undefined)}
            className="flex-wrap"
          >
            {GENRES_ANNONCE.map((g) => (
              <ToggleGroupItem key={g} value={g} className="leading-none">
                {LIBELLES_GENRE[g]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className={avecHeure ? "grid grid-cols-1 gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]" : "grid grid-cols-1 gap-4"}>
          {avecHeure ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="annonce-heure">Nouvelle heure</Label>
              <Input id="annonce-heure" type="time" value={heure} onChange={(e) => setHeure(e.target.value)} className="h-10" />
              {/* Le retard en un geste : chaque toucher repousse l'heure, a
                  partir de celle du champ ou, s'il est vide, du coup d'envoi. */}
              <div className="flex gap-2">
                {[10, 15].map((minutes) => (
                  <Button
                    key={minutes}
                    type="button"
                    variant="hubSecondary"
                    size="sm"
                    className="flex-1 tabular-nums"
                    disabled={enCours || !rencontre}
                    onClick={() => setHeure((avant) => decaler(avant || rencontre?.heure || "", minutes))}
                  >
                    +{minutes} min
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="annonce-message">Message</Label>
            <Input
              id="annonce-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={MESSAGE_ANNONCE_MAX}
              placeholder="Facultatif. Remplace la phrase ci-dessous."
              autoComplete="off"
              className="h-10"
            />
          </div>
        </div>

        <p className="rounded-md bg-spanish-accent-2 px-3 py-2 text-sm font-semibold text-spanish-bg-dark-minus">
          <span className="sr-only">Aperçu du bandeau : </span>
          {apercu}
        </p>

        <p className="text-xs text-muted-foreground">
          {avecHeure
            ? "Visible sur le site de 15 minutes avant le coup d'envoi à 70 minutes après, sans la limite des 20 minutes."
            : "Visible sur le site dès l'enregistrement, jusqu'à 70 minutes après le coup d'envoi."}{" "}
          L&apos;annonce se retire seule quand la diffusion commence.
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          {enPlace ? (
            <Button type="button" variant="hubSecondary" disabled={enCours} onClick={retirer}>
              Retirer l&apos;annonce
            </Button>
          ) : null}
          {/* « Match annulé » se lit sur tout le site dès l'instant où il est
              posé : un doigt qui glisse ne doit pas suffire. */}
          <Button
            type="button"
            variant="hub"
            disabled={enCours}
            onClick={() => (genre === "annule" && enPlace?.genre !== "annule" ? setConfirmation(true) : annoncer())}
          >
            {enCours ? "Enregistrement…" : enPlace ? "Mettre à jour l'annonce" : "Afficher l'annonce"}
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmation} onOpenChange={setConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Annoncer le match annulé ?</AlertDialogTitle>
            <AlertDialogDescription>
              Tous les visiteurs du site liront « {apercu} » pour {rencontre.affiche}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="hubSecondary">Revenir</AlertDialogCancel>
            <AlertDialogAction
              variant="hub"
              onClick={() => {
                setConfirmation(false);
                annoncer();
              }}
            >
              Annoncer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panneau>
  );
}
