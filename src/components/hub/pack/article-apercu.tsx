"use client";

import { Shirt } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formaterPrix } from "@/hub/pack/calculs";
import { DISPOSITION_FLOCAGE_DEFAUT, type CoteDisposition, type DispositionFlocage } from "@/hub/pack/schema";
import ApercuFlocage, { ApercuLogo } from "./apercu-flocage";
import { type VarianteFormulaire } from "./article-saisie";

/** Les curseurs d'une disposition, en pourcentage de la photo, ou en degres pour un angle. */
function curseurDe(disposition: DispositionFlocage, onDisposition: (d: DispositionFlocage) => void) {
  return function curseur(cle: CoteDisposition, libelle: string, min: number, max: number, unite: "%" | "°" = "%") {
    return (
      <label className="flex flex-col gap-1 text-xs">
        <span className="flex justify-between text-muted-foreground">
          {libelle}
          <span className="tabular-nums">
            {disposition[cle].toLocaleString("fr-BE")}
            {unite === "%" ? " %" : "°"}
          </span>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={0.5}
          value={disposition[cle]}
          onChange={(e) => onDisposition({ ...disposition, [cle]: Number(e.target.value) })}
          className="accent-primary"
        />
      </label>
    );
  };
}

/** Remet les reglages donnes a leur valeur par defaut, sans toucher aux autres. */
const remettre = (disposition: DispositionFlocage, cles: CoteDisposition[]): DispositionFlocage => ({
  ...disposition,
  ...Object.fromEntries(cles.map((cle) => [cle, DISPOSITION_FLOCAGE_DEFAUT[cle]])),
});

/** Un groupe de reglages sous un petit titre, « Numéro », « Sponsors »... */
function Groupe({ titre, action, children }: { titre: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{titre}</p>
        {action}
      </div>
      {children ? <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">{children}</div> : null}
    </div>
  );
}

/** Le choix de la couleur d'un apercu, des qu'il y en a plusieurs. */
function ChoixCouleur({ variantes, choisie, onChoisir }: { variantes: VarianteFormulaire[]; choisie: string; onChoisir: (cle: string) => void }) {
  if (variantes.length < 2) return null;
  return (
    <ToggleGroup
      type="single"
      variant="puce"
      size="compact"
      spacing={1.5}
      value={choisie}
      onValueChange={(cle) => cle && onChoisir(cle)}
      aria-label="Couleur de l'aperçu"
      className="flex-wrap"
    >
      {variantes.map((v) => (
        <ToggleGroupItem
          key={v.cle}
          value={v.cle}
        >
          {v.couleur || "Sans nom"}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export type Vue = "face" | "dos";

/**
 * L'article tel que le joueur le verra, sous les yeux pendant tous les
 * reglages : une couleur, sa face avec le logo du club, son dos avec les
 * sponsors, le numero et le nom d'essai, puis son nom et son prix.
 */
export function ApercuArticle({
  nom,
  prix,
  variantes,
  couleur,
  onCouleur,
  vue,
  onVue,
  disposition,
  floquable,
  essaiNumero,
  essaiNom,
  onEssaiNumero,
  onEssaiNom,
}: {
  nom: string;
  prix: number | null;
  variantes: VarianteFormulaire[];
  couleur: string | null;
  onCouleur: (cle: string) => void;
  vue: Vue;
  onVue: (vue: Vue) => void;
  disposition: DispositionFlocage;
  floquable: boolean;
  essaiNumero: string;
  essaiNom: string;
  onEssaiNumero: (v: string) => void;
  onEssaiNom: (v: string) => void;
}) {
  const avecPhotos = variantes.filter((v) => v.photos.length > 0);
  const variante = avecPhotos.find((v) => v.cle === couleur) ?? avecPhotos[0];

  if (!variante) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-8 text-center text-sm text-muted-foreground">
        <Shirt className="size-8" aria-hidden="true" />
        Ajoutez des photos à une couleur : l&apos;article s&apos;affiche ici, tel que le joueur le verra.
      </div>
    );
  }

  const principale = variante.photos[0];
  const photoDos = variante.photos.find((p) => p.id === variante.photoDosId) ?? null;
  const dos = vue === "dos" && photoDos !== null;
  const affiche: Vue = dos ? "dos" : "face";
  const photo = dos && photoDos ? photoDos : principale;
  // Le logo de la face avant ne se pose pas sur une photo principale qui serait celle du dos.
  const logoAvant = disposition.logoAvant && principale.id !== variante.photoDosId;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ChoixCouleur variantes={avecPhotos} choisie={variante.cle} onChoisir={onCouleur} />
        <ToggleGroup
          type="single"
          variant="segment"
          spacing={0.5}
          value={affiche}
          // Toucher le cote affiche le garde choisi, sans le decocher.
          onValueChange={(cote) => onVue((cote || affiche) as Vue)}
          aria-label="Côté de l'article"
          className="ms-auto bg-secondary p-0.5"
        >
          {(["face", "dos"] as const).map((cote) => {
            const sansDos = cote === "dos" && !photoDos;
            return (
              <ToggleGroupItem
                key={cote}
                value={cote}
                disabled={sansDos}
                title={sansDos ? "Marquez la photo de dos de cette couleur : bouton « Dos » sur sa vignette." : undefined}
                // Desactive, le bouton garde le pointeur : son titre explique comment marquer la photo de dos.
                className="h-6 px-3 text-xs disabled:pointer-events-auto disabled:cursor-not-allowed disabled:opacity-40"
              >
                {cote === "face" ? "Face" : "Dos"}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </div>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="" className="size-full object-contain" />
        {dos ? (
          floquable ? (
            <ApercuFlocage numero={essaiNumero} nom={essaiNom.trim()} couleurs={variante.couleursFlocage} disposition={disposition} logo={variante.logo} />
          ) : null
        ) : logoAvant ? (
          <ApercuLogo disposition={disposition} logo={variante.logo} />
        ) : null}
      </div>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium">{[nom.trim() || "Nouvel article", variante.couleur].filter(Boolean).join(" · ")}</span>
        {prix !== null ? <span className="shrink-0 font-semibold tabular-nums">{formaterPrix(prix)}</span> : null}
      </p>
      {dos && floquable ? (
        <div className="grid grid-cols-[5rem_1fr] gap-2">
          <Input
            aria-label="Numéro d'essai"
            inputMode="numeric"
            maxLength={2}
            value={essaiNumero}
            onChange={(e) => onEssaiNumero(e.target.value.replace(/\D/g, ""))}
          />
          <Input aria-label="Nom d'essai" value={essaiNom} onChange={(e) => onEssaiNom(e.target.value.toUpperCase())} />
        </div>
      ) : null}
    </div>
  );
}

/** Les reglages du logo de la face avant : sa place, puis de quoi suivre une photo de biais. */
export function ReglagesLogo({ disposition, onDisposition }: { disposition: DispositionFlocage; onDisposition: (d: DispositionFlocage) => void }) {
  const curseur = curseurDe(disposition, onDisposition);
  return (
    <div className="flex flex-col gap-5 p-4">
      <Groupe titre="Place">
        {curseur("logoX", "Position horizontale", 5, 95)}
        {curseur("logoY", "Hauteur", 5, 80)}
        {curseur("logoTaille", "Taille", 2, 30)}
      </Groupe>
      <Groupe titre="Photo de biais">
        {curseur("logoLargeur", "Largeur", 30, 100)}
        {curseur("logoInclinaison", "Inclinaison", -45, 45, "°")}
        {curseur("logoRotation", "Rotation", -45, 45, "°")}
      </Groupe>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Sur la photo principale de chaque couleur : glissez la photo de face en premier.</p>
        <Button
          type="button"
          variant="hubSecondary"
          size="sm"
          onClick={() => onDisposition(remettre(disposition, ["logoX", "logoY", "logoTaille", "logoLargeur", "logoInclinaison", "logoRotation"]))}
        >
          Position par défaut
        </Button>
      </div>
    </div>
  );
}

/** Les reglages du flocage : le numero, le nom et les sponsors du club. */
export function ReglagesFlocage({
  disposition,
  onDisposition,
  aUnDos,
}: {
  disposition: DispositionFlocage;
  onDisposition: (d: DispositionFlocage) => void;
  aUnDos: boolean;
}) {
  const curseur = curseurDe(disposition, onDisposition);
  return (
    <div className="flex flex-col gap-5 p-4">
      {aUnDos ? null : (
        <p className="rounded-md bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
          Marquez la photo de dos d&apos;une couleur (bouton « Dos » sur sa vignette) : le flocage s&apos;y place, et l&apos;aperçu le montre.
        </p>
      )}
      <Groupe titre="Numéro">
        {curseur("numeroY", "Hauteur", 10, 80)}
        {curseur("numeroHauteur", "Taille", 5, 40)}
      </Groupe>
      <Groupe titre="Nom">
        {curseur("nomY", "Hauteur", 5, 90)}
        {curseur("nomHauteur", "Taille", 1, 12)}
        {curseur("nomLargeurMax", "Largeur maximale", 10, 80)}
      </Groupe>
      <Groupe
        titre="Sponsors du club"
        action={
          <Switch
            checked={disposition.sponsors}
            onCheckedChange={(sponsors) => onDisposition({ ...disposition, sponsors })}
            aria-label="Sponsors du club"
          />
        }
      >
        {disposition.sponsors ? (
          <>
            {curseur("sponsorHautY", "Hauteur de Sofexia", 5, 60)}
            {curseur("sponsorBasY", "Hauteur de Wabee", 30, 95)}
            {curseur("sponsorLargeur", "Largeur", 5, 50)}
          </>
        ) : null}
      </Groupe>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Sofexia au-dessus du numéro, Wabee en dessous, dans la couleur des lettres.</p>
        <Button
          type="button"
          variant="hubSecondary"
          size="sm"
          onClick={() =>
            onDisposition(remettre(disposition, ["nomY", "nomHauteur", "nomLargeurMax", "numeroY", "numeroHauteur", "sponsorHautY", "sponsorBasY", "sponsorLargeur"]))
          }
        >
          Positions par défaut
        </Button>
      </div>
    </div>
  );
}
