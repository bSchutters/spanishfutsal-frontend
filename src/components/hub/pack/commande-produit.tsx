"use client";

import { Check, Plus, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formaterPrix, prixUnitaire, totalDes } from "@/hub/pack/calculs";
import { LONGUEUR_NOM_FLOCAGE, type Article, type PrixFlocage } from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import ApercuFlocage, { ApercuLogo } from "./apercu-flocage";
import { Champ, type LignePanier, nouvelleCle, Pastilles, photosDe, Prix, Quantite, remiseDe } from "./commande-elements";
import DiaporamaPhotos from "./diaporama-photos";
import { tanker } from "./police-tanker";

/**
 * Un article du catalogue : ses photos en diaporama (on les fait defiler sans
 * ouvrir l'article), son nom et son prix. Toucher la photo, ou le nom et le
 * prix, ouvre sa fiche.
 */
export function CarteProduit({ article, dansPanier, onOuvrir }: { article: Article; dansPanier: number; onOuvrir: () => void }) {
  const { variante, photos } = photosDe(article, article.variantes[0]?.id ?? "");
  const remise = remiseDe(article);
  const couleurs = article.variantes.map((v) => v.couleur).filter(Boolean);
  // Comme dans la fiche : le logo sur la face avant, les sponsors sur le dos.
  const indexDos = variante?.photoDosId ? photos.findIndex((p) => p.id === variante.photoDosId) : -1;
  const calques = [
    article.dispositionFlocage.logoAvant && photos.length > 0 && indexDos !== 0
      ? { index: 0, contenu: <ApercuLogo disposition={article.dispositionFlocage} logo={variante?.logo ?? "club"} /> }
      : null,
    article.floquable && indexDos >= 0 && variante
      ? {
          index: indexDos,
          contenu: (
            <ApercuFlocage numero="" nom="" couleurs={variante.couleursFlocage} disposition={article.dispositionFlocage} logo={variante.logo} />
          ),
        }
      : null,
  ].filter((c) => c !== null);

  return (
    <li className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200 hover:border-primary/50">
      <div className="relative">
        <DiaporamaPhotos photos={photos} legende={[article.nom, variante?.couleur].filter(Boolean).join(" ")} calques={calques} onPhoto={onOuvrir} compact />
        {remise > 0 ? (
          <span className="pointer-events-none absolute start-2 top-2 rounded-full bg-spanish-accent-2 px-2 py-0.5 text-[11px] font-bold text-spanish-bg-dark">
            −{remise} %
          </span>
        ) : null}
        {dansPanier > 0 ? (
          <span className="pointer-events-none absolute end-2 top-2 flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
            {dansPanier}
            <span className="sr-only"> dans votre commande</span>
          </span>
        ) : null}
      </div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOuvrir}
        className="flex flex-1 flex-col text-start focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <span className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
          <span className="line-clamp-3 text-sm leading-snug font-semibold break-words sm:text-base">{article.nom}</span>
          {couleurs.length > 0 ? (
            <span className="line-clamp-1 text-xs text-muted-foreground">
              {couleurs.join(", ")}
            </span>
          ) : null}
          <span className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
            <Prix euros={article.prix} className="text-xl text-spanish-accent-2 sm:text-2xl" />
            {remise > 0 ? <span className="text-xs text-muted-foreground tabular-nums line-through">{formaterPrix(article.prixCatalogue)}</span> : null}
          </span>
          {article.floquable ? <span className="text-[11px] text-muted-foreground">Numéro et nom au dos en option</span> : null}
        </span>
      </button>
    </li>
  );
}

/**
 * La fiche d'un article, dans une fenetre : les photos en grand, avec le logo
 * du club et l'apercu du flocage, puis la couleur, la taille, la quantite et
 * le flocage. Le prix de la ligne suit, sur le bouton du bas.
 */
export function FicheProduit({
  article,
  flocage,
  onAjouter,
  onFermer,
}: {
  article: Article;
  flocage: PrixFlocage;
  onAjouter: (ligne: LignePanier) => void;
  onFermer: () => void;
}) {
  const [varianteId, setVarianteId] = useState(article.variantes[0]?.id ?? "");
  const [taille, setTaille] = useState(article.tailles.length === 1 ? article.tailles[0] : "");
  const [quantite, setQuantite] = useState(1);
  const [avecFlocage, setAvecFlocage] = useState(false);
  const [numero, setNumero] = useState("");
  const [nom, setNom] = useState("");

  const { variante, photos } = photosDe(article, varianteId);
  const remise = remiseDe(article);
  // La photo de dos de la couleur choisie, si elle en a une parmi les photos montrees.
  const indexDos = variante?.photoDosId ? photos.findIndex((p) => p.id === variante.photoDosId) : -1;
  // Les sponsors du club y sont toujours ; le numero et le nom, une fois le flocage demande.
  const apercu =
    article.floquable && indexDos >= 0 && variante
      ? {
          index: indexDos,
          contenu: (
            <ApercuFlocage
              numero={avecFlocage ? numero : ""}
              nom={avecFlocage ? nom.trim() : ""}
              couleurs={variante.couleursFlocage}
              disposition={article.dispositionFlocage}
              logo={variante.logo}
            />
          ),
        }
      : null;
  // Le logo du club sur la photo principale, la face avant, si l'article le prevoit.
  const logo =
    article.dispositionFlocage.logoAvant && photos.length > 0 && indexDos !== 0
      ? { index: 0, contenu: <ApercuLogo disposition={article.dispositionFlocage} logo={variante?.logo ?? "club"} /> }
      : null;

  const numeroValide = numero === "" || /^\d{1,2}$/.test(numero);
  const flocageIncomplet = avecFlocage && numero === "" && nom.trim() === "";
  const unitaire = prixUnitaire(article.prix, flocage, avecFlocage ? numero : "", avecFlocage ? nom.trim() : "");
  const total = totalDes([{ prixUnitaire: unitaire, quantite }]);
  const sansTaille = article.tailles.length === 0;
  const manque = !sansTaille && !taille ? "Choisissez une taille" : flocageIncomplet ? "Indiquez un numéro ou un nom" : !numeroValide ? "Deux chiffres au plus" : null;

  const blocFlocage = useRef<HTMLDivElement>(null);

  const basculerFlocage = (actif: boolean) => {
    setAvecFlocage(actif);
    if (actif) requestAnimationFrame(() => blocFlocage.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  const ajouter = () => {
    if (manque) return;
    onAjouter({
      cle: nouvelleCle(),
      id: null,
      articleId: article.id,
      varianteId,
      taille,
      quantite,
      numero: avecFlocage ? numero : "",
      nom: avecFlocage ? nom.trim() : "",
    });
  };

  return (
    // Sur grand ecran, la photo occupe un carre exact a la hauteur de la fenetre, et les reglages defilent a cote.
    <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="relative shrink-0 bg-white lg:aspect-square lg:h-full">
        <div className="mx-auto w-full max-w-[44dvh] lg:max-w-none">
          {/* La cle remet le diaporama sur la photo principale a chaque changement de couleur. */}
          <DiaporamaPhotos
            key={variante?.id}
            photos={photos}
            legende={[article.nom, variante?.couleur].filter(Boolean).join(" ")}
            allerA={avecFlocage && indexDos >= 0 ? indexDos : null}
            calques={[logo, apercu].filter((c) => c !== null)}
          />
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6 sm:px-7 sm:pt-6 [scrollbar-color:var(--spanish-bg-lighter)_transparent] [scrollbar-width:thin]">
          <DialogTitle className="text-xl leading-tight font-semibold sm:text-2xl lg:pe-10">{article.nom}</DialogTitle>
          {article.description ? <DialogDescription className="mt-1.5 text-sm">{article.description}</DialogDescription> : null}
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <Prix euros={article.prix} className="text-3xl text-spanish-accent-2" />
            {remise > 0 ? (
              <>
                <span className="text-sm text-muted-foreground tabular-nums line-through">{formaterPrix(article.prixCatalogue)}</span>
                <span className="rounded-full bg-spanish-accent-2/15 px-2 py-0.5 text-xs font-semibold text-spanish-accent-2">Remise club −{remise} %</span>
              </>
            ) : null}
          </div>

          <div className="mt-6 flex flex-col gap-5">
            {article.variantes.length > 1 ? (
              <Champ libelle="Couleur">
                <Pastilles
                  libelle="Couleur"
                  options={article.variantes.map((v) => ({ valeur: v.id, libelle: v.couleur || "Couleur unique" }))}
                  valeur={varianteId}
                  onChange={setVarianteId}
                />
              </Champ>
            ) : null}
            {sansTaille ? null : (
              <Champ libelle="Taille">
                <Pastilles libelle="Taille" options={article.tailles.map((t) => ({ valeur: t, libelle: t }))} valeur={taille} onChange={setTaille} carre />
              </Champ>
            )}
            {article.floquable ? (
              <div ref={blocFlocage} className="scroll-mb-4 rounded-xl border border-border bg-background/40 p-4">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span>
                    <span className="block text-sm font-medium">Flocage au dos</span>
                    <span className="block text-xs text-muted-foreground">
                      Numéro +{formaterPrix(flocage.numero)}, nom +{formaterPrix(flocage.nom)} par pièce.
                    </span>
                  </span>
                  <Switch checked={avecFlocage} onCheckedChange={basculerFlocage} aria-label="Flocage au dos" />
                </label>
                {avecFlocage ? (
                  <div className="mt-4 flex flex-col gap-2 motion-safe:animate-in motion-safe:fade-in-0">
                    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="flocage-numero" className="text-xs text-muted-foreground">
                          Numéro
                        </Label>
                        <Input
                          id="flocage-numero"
                          inputMode="numeric"
                          placeholder="10"
                          maxLength={2}
                          value={numero}
                          onChange={(e) => setNumero(e.target.value.replace(/\D/g, ""))}
                          className={cn(tanker.className, "h-12 text-center text-2xl md:text-2xl")}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="flocage-nom" className="text-xs text-muted-foreground">
                          Nom
                        </Label>
                        <Input
                          id="flocage-nom"
                          placeholder="NOM"
                          maxLength={LONGUEUR_NOM_FLOCAGE}
                          // Un nom de famille n'est pas dans le dictionnaire : le correcteur le remplacait.
                          autoCapitalize="characters"
                          autoCorrect="off"
                          spellCheck={false}
                          enterKeyHint="done"
                          value={nom}
                          onChange={(e) => setNom(e.target.value.toUpperCase())}
                          className={cn(tanker.className, "h-12 text-xl tracking-wide md:text-xl")}
                        />
                      </div>
                    </div>
                    {indexDos >= 0 ? <p className="text-xs text-muted-foreground">L&apos;aperçu sur la photo de dos est indicatif.</p> : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 border-t border-border bg-card px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-7">
          {/* La quantite et l'ajout, toujours a portee : le prix de la ligne est sur le bouton. */}
          <div className="flex items-center gap-3 max-sm:flex-col max-sm:items-start">
            <Quantite valeur={quantite} onChange={setQuantite} libelle="Quantité" />
            <Button
              type="button"
              variant="hub"
              className="h-auto min-h-12 min-w-0 flex-1 justify-between gap-3 px-4 py-2 text-base whitespace-normal max-sm:w-full max-sm:flex-none"
              disabled={manque !== null}
              onClick={ajouter}
            >
              {manque ? (
                <span className="mx-auto text-center text-sm leading-tight">{manque}</span>
              ) : (
                <>
                  <span className="flex items-center gap-2">
                    <Plus aria-hidden="true" />
                    Ajouter
                  </span>
                  <Prix euros={total} className="text-xl" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* La croix ferme toute la fenetre : en haut a droite, sur la photo au telephone, sur le fond marine a l'ordinateur. */}
      <button
        type="button"
        onClick={onFermer}
        aria-label="Fermer"
        className="absolute end-3 top-3 flex size-9 items-center justify-center rounded-lg bg-black/55 text-white transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-primary lg:bg-transparent lg:text-muted-foreground lg:hover:bg-spanish-bg-lighter lg:hover:text-foreground"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
