"use client";

import { Minus, Plus } from "lucide-react";

import { formaterPrix } from "@/hub/pack/calculs";
import { type Article, type LigneSaisie } from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import { tanker } from "./police-tanker";

export type LignePanier = LigneSaisie & { cle: string };

let compteur = 0;

export const nouvelleCle = () => `p${++compteur}`;

export const QUANTITE_MAX = 20;

/** Une couleur d'un article et ses photos ; une couleur sans photo montre celles de la premiere qui en a. */
export function photosDe(article: Article, varianteId: string) {
  const variante = article.variantes.find((v) => v.id === varianteId) ?? article.variantes[0];
  const photos = variante?.photos.length ? variante.photos : (article.variantes.find((v) => v.photos.length > 0)?.photos ?? []);
  return { variante, photos };
}

/** La remise d'un article en pourcentage arrondi, ou zero. */
export const remiseDe = (article: Article) => (article.prix < article.prixCatalogue ? Math.round((1 - article.prix / article.prixCatalogue) * 100) : 0);

/** Un prix dans la police du flocage. */
export function Prix({ euros, className }: { euros: number; className?: string }) {
  return <span className={cn(tanker.className, "tracking-wide tabular-nums", className)}>{formaterPrix(euros)}</span>;
}

/** Un choix parmi des pastilles : la couleur, la taille. Assez grandes pour le pouce. */
export function Pastilles({
  libelle,
  options,
  valeur,
  onChange,
  carre = false,
}: {
  libelle: string;
  options: { valeur: string; libelle: string }[];
  valeur: string;
  onChange: (valeur: string) => void;
  carre?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={libelle} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const choisi = o.valeur === valeur;
        return (
          <button
            key={o.valeur}
            type="button"
            role="radio"
            aria-checked={choisi}
            onClick={() => onChange(o.valeur)}
            className={cn(
              // Une couleur au nom long passe a la ligne dans sa pastille au lieu d'en sortir.
              "max-w-full rounded-lg border-2 px-3.5 py-1 text-sm leading-tight font-medium break-words transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              carre ? "min-h-11 min-w-12" : "min-h-10",
              choisi
                ? "border-primary bg-primary text-primary-foreground"
                : "border-spanish-bg-lighter bg-spanish-bg-light text-foreground hover:border-primary/60",
            )}
          >
            {o.libelle}
          </button>
        );
      })}
    </div>
  );
}

/** Une quantite, de 1 a 20, avec deux boutons plutot qu'un champ a taper. */
export function Quantite({ valeur, onChange, libelle, petit = false }: { valeur: number; onChange: (n: number) => void; libelle: string; petit?: boolean }) {
  const bouton = cn(
    "flex items-center justify-center rounded-md transition-colors hover:bg-spanish-bg-lighter focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-35 disabled:hover:bg-transparent",
    petit ? "size-7" : "size-10",
  );
  return (
    <div
      role="group"
      aria-label={libelle}
      className={cn("inline-flex shrink-0 items-center rounded-lg border-2 border-spanish-bg-lighter bg-spanish-bg-light", petit ? "" : "p-0.5")}
    >
      <button type="button" className={bouton} aria-label="Une pièce de moins" disabled={valeur <= 1} onClick={() => onChange(valeur - 1)}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className={cn("min-w-8 text-center font-semibold tabular-nums", petit ? "text-sm" : "text-base")}>{valeur}</span>
      <button
        type="button"
        className={bouton}
        aria-label="Une pièce de plus"
        disabled={valeur >= QUANTITE_MAX}
        onClick={() => onChange(valeur + 1)}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Un reglage de la fiche d'un article : son libelle, puis son choix. */
export function Champ({ libelle, detail, children }: { libelle: string; detail?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-sm font-medium">
        {libelle}
        {detail ? <span className="ms-2 font-normal text-muted-foreground">{detail}</span> : null}
      </p>
      {children}
    </div>
  );
}
