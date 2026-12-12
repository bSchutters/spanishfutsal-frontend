"use client";

import { cn } from "@/lib/utils";
import { CalendarPlus, ExternalLink, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import Commentaires from "@/components/hub/calendrier/commentaires";
import { Etiquette, LigneFiche, PastilleStatut } from "@/components/hub/mise-en-page";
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
import { Fenetre, FenetreContenu, FenetreDescription, FenetreEntete, FenetreTitre } from "@/components/hub/fenetre";
import { Skeleton } from "@/components/ui/skeleton";
import { changerStatutIdee, lireIdee, supprimerIdee, voterIdee } from "@/hub/actions/idees";
import { formaterDateCourte } from "@/hub/dates";
import type { IdeeDetail } from "@/hub/idees/donnees";
import { COULEURS_STATUT_IDEE, LIBELLES_STATUT_IDEE, type SensVote, type StatutIdee } from "@/hub/idees/schema";
import BoutonsStatut from "./boutons-statut";
import Sondage, { type Membre } from "./sondage";

/** Le ticket d'une idee : ce qu'elle propose, qui la porte, les votes et les commentaires. */
export default function DetailIdee({
  id,
  membres,
  peutEditer,
  utilisateurId,
  estAdmin,
  onFermer,
  onModifier,
  onPlanifier,
  onChange,
}: {
  id: number | null;
  membres: Membre[];
  peutEditer: boolean;
  utilisateurId: number;
  estAdmin: boolean;
  onFermer: () => void;
  onModifier: (idee: IdeeDetail) => void;
  onPlanifier: (idee: IdeeDetail) => void;
  onChange: () => void;
}) {
  const [detail, setDetail] = useState<IdeeDetail | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState(false);
  const [enCours, lancer] = useTransition();

  const recharger = (cible: number) => {
    lancer(async () => {
      const r = await lireIdee(cible);
      if (r.ok && r.donnees) {
        setDetail(r.donnees);
        setErreur(null);
      } else if (!r.ok) {
        setErreur(r.erreur);
      }
    });
  };

  useEffect(() => {
    if (id !== null) recharger(id);
  }, [id]);

  const voter = (sens: SensVote) => {
    if (!detail) return;
    lancer(async () => {
      const r = await voterIdee({ id: detail.id, sens });
      if (!r.ok) return void toast.error(r.erreur);
      recharger(detail.id);
      onChange();
    });
  };

  const changerLeStatut = (statut: StatutIdee) => {
    if (!detail) return;
    lancer(async () => {
      const r = await changerStatutIdee({ id: detail.id, statut });
      if (!r.ok) return void toast.error(r.erreur);
      recharger(detail.id);
      onChange();
    });
  };

  const supprimer = () => {
    if (!detail) return;
    lancer(async () => {
      const r = await supprimerIdee(detail.id);
      if (!r.ok) return void toast.error(r.erreur);
      toast.success("Idée supprimée.");
      setConfirmation(false);
      onChange();
      onFermer();
    });
  };

  return (
    <Fenetre open={id !== null} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <FenetreContenu defileEntiere>
        {detail ? (
          <>
            {peutEditer ? (
              <div className="actions-panneau absolute right-11 top-2.5 flex items-center gap-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-foreground"
                  aria-label="Modifier"
                  title="Modifier"
                  onClick={() => onModifier(detail)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-destructive"
                  aria-label="Supprimer"
                  title="Supprimer"
                  onClick={() => setConfirmation(true)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            ) : null}
            {/* La place des actions n'est reservee que sur la premiere ligne :
                le titre, dessous, prend toute la largeur. */}
            <FenetreEntete className="pe-5">
              <div className={cn("flex min-h-9 flex-wrap items-center gap-2", peutEditer ? "pe-28" : "pe-8")}>
                <PastilleStatut couleur={COULEURS_STATUT_IDEE[detail.statut]} libelle={LIBELLES_STATUT_IDEE[detail.statut]} />
                {detail.postPlanifie ? <Etiquette>Planifiée</Etiquette> : null}
              </div>
              <FenetreTitre className="break-words">{detail.titre}</FenetreTitre>
              <FenetreDescription>
                {detail.auteur || "Membre"} · {formaterDateCourte(detail.creeLe)}
              </FenetreDescription>
            </FenetreEntete>

            <div className="flex flex-col gap-4 px-5 py-4">
              <Sondage
                pourIds={detail.votantsIds}
                contreIds={detail.contreIds}
                aVotePour={detail.aVote}
                aVoteContre={detail.aVoteContre}
                membres={membres}
                enCours={enCours}
                onVoter={voter}
              />

              {peutEditer ? (
                <div className="flex flex-wrap items-center gap-2">
                  <BoutonsStatut statut={detail.statut} enCours={enCours} onChanger={changerLeStatut} />
                  {!detail.postPlanifie ? (
                    <Button type="button" variant="hubSecondary" size="sm" onClick={() => onPlanifier(detail)}>
                      <CalendarPlus aria-hidden="true" />
                      Planifier
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {detail.description ? (
                <LigneFiche titre="Description">
                  <p className="whitespace-pre-wrap break-words">{detail.description}</p>
                </LigneFiche>
              ) : null}

              {detail.reseaux.length > 0 ? <LigneFiche titre="Réseaux">{detail.reseaux.join(", ")}</LigneFiche> : null}
              {detail.formats.length > 0 ? <LigneFiche titre="Formats">{detail.formats.join(", ")}</LigneFiche> : null}

              {detail.lienInspiration ? (
                <LigneFiche titre="Inspiration">
                  <a
                    href={detail.lienInspiration}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-1 text-primary hover:underline"
                  >
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{detail.lienInspiration.replace(/^https?:\/\//, "")}</span>
                  </a>
                </LigneFiche>
              ) : null}

              {detail.matchLie ? (
                <LigneFiche titre="Match lié">
                  <Link href={`/hub/calendrier?evenement=${detail.matchLie.id}`} className="text-primary hover:underline">
                    {detail.matchLie.titre || "Voir le match"}
                  </Link>
                </LigneFiche>
              ) : null}

              {detail.postPlanifie ? (
                <LigneFiche titre="Post">
                  <Link href={`/hub/calendrier?evenement=${detail.postPlanifie.id}`} className="text-primary hover:underline">
                    {detail.postPlanifie.titre || "Voir le post"}
                  </Link>
                </LigneFiche>
              ) : null}

              <div className="border-t border-border pt-4">
                <Commentaires
                  relationTo="ideas"
                  cibleId={detail.id}
                  commentaires={detail.commentaires}
                  utilisateurId={utilisateurId}
                  estAdmin={estAdmin}
                  onChange={() => {
                    recharger(detail.id);
                    onChange();
                  }}
                />
              </div>
            </div>

            <AlertDialog open={confirmation} onOpenChange={setConfirmation}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer cette idée ?</AlertDialogTitle>
                  <AlertDialogDescription>« {detail.titre} » disparaîtra du tableau, avec ses votes et ses commentaires.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel variant="hubSecondary">Garder</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={enCours}
                    onClick={(e) => {
                      // La confirmation reste ouverte pendant la suppression, supprimer() la ferme une fois l'idee partie.
                      e.preventDefault();
                      supprimer();
                    }}
                  >
                    Supprimer
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          <div className="flex flex-col gap-3 px-5 py-6">
            <FenetreEntete className="sr-only">
              <FenetreTitre className="sr-only">Idée</FenetreTitre>
              <FenetreDescription className="sr-only">Chargement du ticket</FenetreDescription>
            </FenetreEntete>
            {erreur ? (
              <p className="text-sm text-destructive">{erreur}</p>
            ) : (
              <>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="mt-4 h-24 w-full" />
              </>
            )}
          </div>
        )}
      </FenetreContenu>
    </Fenetre>
  );
}
