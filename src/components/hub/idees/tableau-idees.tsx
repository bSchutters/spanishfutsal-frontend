"use client";

import { ExternalLink, MessageSquare, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";

import FormulaireEvenement, { type EtatFormulaire } from "@/components/hub/calendrier/formulaire-evenement";
import { useCleFiche } from "@/components/hub/fenetre";
import { Etiquette, PastilleStatut } from "@/components/hub/mise-en-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { changerStatutIdee, planifierIdee, voterIdee } from "@/hub/actions/idees";
import type { References } from "@/hub/calendrier/donnees";
import { formaterDateCourte } from "@/hub/dates";
import type { IdeeCarte, IdeeDetail } from "@/hub/idees/donnees";
import {
  COULEURS_STATUT_IDEE,
  LIBELLES_STATUT_IDEE,
  STATUTS_IDEE,
  trierIdees,
  type SensVote,
  type StatutIdee,
} from "@/hub/idees/schema";
import BoutonsStatut from "./boutons-statut";
import DetailIdee from "./detail-idee";
import FormulaireIdee, { type EtatFormulaireIdee, type ReferencesIdees } from "./formulaire-idee";
import Sondage, { type Membre } from "./sondage";

type Props = {
  idees: IdeeCarte[];
  references: ReferencesIdees;
  referencesCalendrier: References;
  membres: Membre[];
  peutEditer: boolean;
  utilisateurId: number;
  estAdmin: boolean;
  mobile: boolean;
};

/**
 * Le tableau des idees : trois colonnes, Nouvelle, Retenue, Ecartee, les
 * plus recentes en haut. Chaque carte porte son sondage et ses boutons de
 * statut. Sur telephone, un onglet par colonne et un bouton flottant pour
 * noter vite. Les donnees viennent de la page serveur : chaque action la
 * fait relire.
 */
const ECRAN_ETROIT = "(width < 48rem)";
const estEtroit = () => window.matchMedia(ECRAN_ETROIT).matches;
function abonnerLargeur(rappel: () => void) {
  const requete = window.matchMedia(ECRAN_ETROIT);
  requete.addEventListener("change", rappel);
  return () => requete.removeEventListener("change", rappel);
}

export default function TableauIdees({
  idees,
  references,
  referencesCalendrier,
  membres,
  peutEditer,
  utilisateurId,
  estAdmin,
  mobile: mobileDevine,
}: Props) {
  // La mise en page suit la largeur de l'ecran. Le serveur, qui ne la connait
  // pas, la devine au type d'appareil : une tablette large ou une fenetre
  // d'ordinateur etroite recevaient la mauvaise.
  const mobile = useSyncExternalStore(abonnerLargeur, estEtroit, () => mobileDevine);
  const router = useRouter();
  const parametres = useSearchParams();
  const [detailId, setDetailId] = useState<number | null>(() => {
    const demande = Number(parametres.get("idee"));
    return Number.isInteger(demande) && demande > 0 ? demande : null;
  });
  const cleDetail = useCleFiche(detailId);
  const [formulaire, setFormulaire] = useState<EtatFormulaireIdee | null>(null);
  const [planification, setPlanification] = useState<{ ideeId: number; etat: EtatFormulaire } | null>(null);
  const [enCours, lancer] = useTransition();

  const rafraichir = () => router.refresh();

  const voter = (id: number, sens: SensVote) => {
    lancer(async () => {
      const r = await voterIdee({ id, sens });
      if (!r.ok) return void toast.error(r.erreur);
      rafraichir();
    });
  };

  const changerStatut = (id: number, statut: StatutIdee) => {
    lancer(async () => {
      const r = await changerStatutIdee({ id, statut });
      if (!r.ok) return void toast.error(r.erreur);
      rafraichir();
    });
  };

  const ouvrirPlanification = (idee: IdeeDetail) => {
    const typePost = referencesCalendrier.types.find((t) => t.categorie === "post");
    if (!typePost) return void toast.error("Aucun type d'événement de catégorie post n'existe.");
    setDetailId(null);
    setPlanification({
      ideeId: idee.id,
      etat: {
        mode: "creer",
        valeurs: {
          titre: idee.titre,
          typeId: typePost.id,
          description: idee.description,
          post: { reseauxIds: idee.reseauxIds, formatIds: idee.formatIds, matchLieId: idee.matchLieId },
        },
      },
    });
  };

  const apresPostCree = (postId: number) => {
    if (!planification) return;
    const { ideeId } = planification;
    setPlanification(null);
    lancer(async () => {
      const r = await planifierIdee({ ideeId, postId });
      if (!r.ok) return void toast.error(r.erreur);
      toast.success("Post planifié, l'idée est retenue.");
      rafraichir();
    });
  };

  const colonnes = STATUTS_IDEE.map((statut) => ({
    statut,
    idees: trierIdees(
      idees.filter((i) => i.statut === statut),
      "date",
    ),
  }));

  const carte = (idee: IdeeCarte) => (
    <li key={idee.id}>
      <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 text-left shadow-sm">
        <button type="button" className="text-left" onClick={() => setDetailId(idee.id)}>
          <h3 className="line-clamp-3 text-sm font-medium leading-snug break-words hover:underline">{idee.titre}</h3>
          {idee.description ? <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{idee.description}</p> : null}
        </button>
        {idee.formats.length > 0 || idee.reseaux.length > 0 || idee.postPlanifie ? (
          <div className="flex flex-wrap gap-1">
            {idee.postPlanifie ? <Etiquette>Planifiée</Etiquette> : null}
            {[...idee.formats, ...idee.reseaux].map((nom) => (
              <Etiquette key={nom}>{nom}</Etiquette>
            ))}
          </div>
        ) : null}
        <Sondage
          pourIds={idee.votantsIds}
          contreIds={idee.contreIds}
          aVotePour={idee.aVote}
          aVoteContre={idee.aVoteContre}
          membres={membres}
          enCours={enCours}
          onVoter={(sens) => voter(idee.id, sens)}
          compact
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex flex-wrap items-center gap-1.5">
            {peutEditer ? (
              <BoutonsStatut statut={idee.statut} enCours={enCours} onChanger={(statut) => changerStatut(idee.id, statut)} compact />
            ) : null}
            {idee.lienInspiration ? (
              <Button asChild variant="hubSecondary" size="sm" className="h-7 px-2 text-xs">
                <a href={idee.lienInspiration} target="_blank" rel="noopener noreferrer" title={idee.lienInspiration}>
                  <ExternalLink aria-hidden="true" />
                  Inspi
                </a>
              </Button>
            ) : null}
          </span>
          <span className="flex min-w-0 max-w-full items-center gap-2">
            <span className="flex shrink-0 items-center gap-1">
              <MessageSquare className="size-3.5" aria-hidden="true" />
              {idee.nbCommentaires}
            </span>
            <span className="truncate">
              {idee.auteur || "Membre"} · {formaterDateCourte(idee.creeLe)}
            </span>
          </span>
        </div>
      </article>
    </li>
  );

  const colonne = (liste: IdeeCarte[]) => (
    // Sur telephone, de la place sous la derniere carte : le bouton flottant
    // « Nouvelle idee » recouvrait son pied.
    <ul className={cn("flex flex-col gap-2 p-1", mobile && peutEditer && "pb-20")}>
      {liste.length === 0 ? <li className="px-2 py-6 text-center text-xs text-muted-foreground">Rien ici.</li> : liste.map(carte)}
    </ul>
  );

  const enTete = (statut: StatutIdee, nombre: number) => (
    <span className="flex items-center gap-2">
      <PastilleStatut couleur={COULEURS_STATUT_IDEE[statut]} libelle={LIBELLES_STATUT_IDEE[statut]} />
      <Badge variant="secondary" className="rounded-full px-1.5 py-0 text-[11px] font-semibold leading-4">
        {nombre}
      </Badge>
    </span>
  );

  return (
    <div className={mobile ? "flex flex-col gap-4" : "flex min-h-0 flex-1 flex-col gap-4"}>
      {peutEditer && !mobile ? (
        <div className="flex justify-end">
          <Button variant="hub" size="sm" onClick={() => setFormulaire({ mode: "creer" })}>
            <Plus aria-hidden="true" />
            Nouvelle idée
          </Button>
        </div>
      ) : null}

      {mobile ? (
        <Tabs defaultValue="new">
          <TabsList className="w-full">
            {colonnes.map(({ statut, idees: liste }) => (
              <TabsTrigger key={statut} value={statut} className="min-w-0 flex-1 px-1 max-[22rem]:text-xs">
                {enTete(statut, liste.length)}
              </TabsTrigger>
            ))}
          </TabsList>
          {colonnes.map(({ statut, idees: liste }) => (
            <TabsContent key={statut} value={statut} className="mt-3">
              {colonne(liste)}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-3 gap-4 overflow-hidden">
          {colonnes.map(({ statut, idees: liste }) => (
            <section key={statut} className="flex min-h-0 flex-col rounded-lg border border-border bg-background/40">
              <h2 className="shrink-0 border-b border-border px-3 py-2 text-sm font-semibold">{enTete(statut, liste.length)}</h2>
              <div className="min-h-0 flex-1 overflow-y-auto p-2">{colonne(liste)}</div>
            </section>
          ))}
        </div>
      )}

      {peutEditer && mobile ? (
        <Button
          variant="hub"
          size="icon"
          className="fixed right-4 z-30 size-12 rounded-full shadow-lg"
          style={{ bottom: "calc(3.5rem + env(safe-area-inset-bottom) + 1rem)" }}
          aria-label="Nouvelle idée"
          onClick={() => setFormulaire({ mode: "creer" })}
        >
          <Plus className="size-5" aria-hidden="true" />
        </Button>
      ) : null}

      <DetailIdee
        key={cleDetail}
        id={detailId}
        membres={membres}
        peutEditer={peutEditer}
        utilisateurId={utilisateurId}
        estAdmin={estAdmin}
        onFermer={() => setDetailId(null)}
        onModifier={(idee) => {
          setDetailId(null);
          setFormulaire({ mode: "modifier", idee });
        }}
        onPlanifier={ouvrirPlanification}
        onChange={rafraichir}
      />

      <FormulaireIdee
        etat={formulaire}
        references={references}
        onFermer={() => setFormulaire(null)}
        onEnregistre={(idee) => {
          setFormulaire(null);
          rafraichir();
          setDetailId(idee.id);
        }}
      />

      <FormulaireEvenement
        etat={planification?.etat ?? null}
        references={referencesCalendrier}
        onFermer={() => setPlanification(null)}
        onEnregistre={(detail) => apresPostCree(detail.id)}
      />
    </div>
  );
}
