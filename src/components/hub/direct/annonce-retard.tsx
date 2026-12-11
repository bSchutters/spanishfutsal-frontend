"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Panneau, PastilleStatut, Rien } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { annoncerLeRetard, retirerLAnnonce } from "@/hub/actions/direct";
import type { RencontreAAnnoncer } from "@/hub/direct/annonce";
import { MESSAGE_ANNONCE_MAX, texteDeLAnnonce, type AnnonceDeRetard } from "@/lib/attenteDuDirect";

/**
 * Annoncer un retard du direct, depuis le bord du terrain.
 *
 * Le site fait deja patienter de lui-meme autour du coup d'envoi. Ce panneau
 * sert quand le retard est plus long ou qu'on connait la nouvelle heure : le
 * bandeau du site reprend alors ces mots-la. Deux champs, tous deux
 * facultatifs, et l'apercu de la phrase exacte avant de l'envoyer.
 */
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
  const [heure, setHeure] = useState(annonce?.heure ?? "");
  const [message, setMessage] = useState(annonce?.message ?? "");
  const [enCours, lancer] = useTransition();

  if (!rencontre) {
    return (
      <Panneau titre="Annonce de retard">
        <Rien>Aucune rencontre à venir.</Rien>
      </Panneau>
    );
  }

  const apercu = texteDeLAnnonce({ heure: heure || null, message: message || null });

  const annoncer = () =>
    lancer(async () => {
      const r = await annoncerLeRetard({ matchId: rencontre.id, heure, message });
      if (!r.ok) return void toast.error(r.erreur);
      setEnPlace(r.donnees ?? null);
      toast.success("Annonce enregistrée. Le site l'affiche autour du coup d'envoi.");
    });

  const retirer = () =>
    lancer(async () => {
      const r = await retirerLAnnonce();
      if (!r.ok) return void toast.error(r.erreur);
      setEnPlace(null);
      setHeure("");
      setMessage("");
      toast.success("Annonce retirée.");
    });

  return (
    <Panneau
      titre="Annonce de retard"
      description="Le bandeau du site dit d'attendre, avec vos mots, tant que le direct n'a pas commencé."
    >
      <div className="flex flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="min-w-0 text-sm">
            <span className="font-medium">{rencontre.affiche}</span>
            <span className="text-muted-foreground"> · {quand}</span>
          </p>
          <span className="text-xs text-muted-foreground">
            {enPlace ? (
              <PastilleStatut couleur="#fed164" libelle="Annonce en place" />
            ) : (
              <PastilleStatut couleur="#64748b" libelle="Aucune annonce" />
            )}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="annonce-heure">Nouvelle heure</Label>
            <Input id="annonce-heure" type="time" value={heure} onChange={(e) => setHeure(e.target.value)} className="h-10" />
          </div>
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
          Visible sur le site à partir de 15 minutes avant le coup d&apos;envoi. L&apos;annonce se retire seule quand la diffusion
          commence.
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          {enPlace ? (
            <Button type="button" variant="hubSecondary" disabled={enCours} onClick={retirer}>
              Retirer l&apos;annonce
            </Button>
          ) : null}
          <Button type="button" variant="hub" disabled={enCours} onClick={annoncer}>
            {enCours ? "Enregistrement…" : enPlace ? "Mettre à jour l'annonce" : "Annoncer le retard"}
          </Button>
        </div>
      </div>
    </Panneau>
  );
}
