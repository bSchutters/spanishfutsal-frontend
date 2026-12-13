import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** L'en-tete d'une page du Hub : le titre, une phrase, et les actions a droite. */
export function EnTetePage({
  titre,
  description,
  actions,
}: {
  titre: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    // Sur mobile, la barre du haut affiche deja le nom de la page : le titre
    // et la description ne restent que pour les lecteurs d'ecran, et les
    // actions eventuelles prennent leur place dans la colonne.
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 max-md:contents">
      <div className="min-w-0 max-md:sr-only">
        <h1 className="text-xl font-semibold tracking-tight">{titre}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** Un panneau : un bloc de contenu avec son titre, sur le fond des cartes. */
export function Panneau({
  titre,
  description,
  actions,
  niveau = "h2",
  children,
  className,
}: {
  titre?: ReactNode;
  description?: string;
  actions?: ReactNode;
  /** Le niveau du titre : h3 pour un panneau range sous un titre de page. */
  niveau?: "h2" | "h3";
  children: ReactNode;
  className?: string;
}) {
  const Titre = niveau;
  return (
    <section className={cn("rounded-lg border border-border bg-card", className)}>
      {titre ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <Titre className="text-sm font-semibold">{titre}</Titre>
            {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Une ligne libelle / valeur, empilee sur mobile, alignee sur grand ecran. */
export function Ligne({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-xs font-medium text-muted-foreground sm:pt-0.5 sm:text-sm">{libelle}</dt>
      {/* Une adresse e-mail de 47 caracteres n'a pas d'espace ou se couper. */}
      <dd className="min-w-0 text-sm [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** Une ligne de fiche dans une fenetre : le libelle sur 7 rem, la valeur a cote, empiles sur mobile. */
export function LigneFiche({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-3">
      <span className="text-xs font-medium text-muted-foreground sm:pt-0.5 sm:text-sm">{titre}</span>
      <div className="min-w-0 text-sm [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

/** Une etiquette courte, pour un niveau ou un statut : un Badge du Hub. */
export function Etiquette({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("h-5 px-1.5 py-0 text-[11px]", className)}>
      {children}
    </Badge>
  );
}

/**
 * Une ligne de liste qui se touche d'un bout a l'autre, dans un panneau :
 * l'accueil, les matchs des stats, les diffusions. Elle etait recopiee dans
 * chacune de ces pages.
 */
export const LIGNE_LIEN =
  "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40 focus-visible:bg-accent/40 focus-visible:outline-none";

/** Une ligne pour dire qu'un panneau n'a rien a montrer. */
export function Rien({ children }: { children: ReactNode }) {
  return <p className="px-4 py-3 text-sm text-muted-foreground">{children}</p>;
}

/** Un etat vide : une phrase, sans decoration. */
export function Vide({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

/** Un avis en tete de page, pour un refus ou une information. */
export function Avis({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-md border border-border bg-card px-4 py-3 text-sm">
      {children}
    </p>
  );
}

/** Une pastille de statut avec son libelle. */
export function PastilleStatut({ couleur, libelle }: { couleur: string; libelle: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap">
      <span className="inline-block size-2 shrink-0 rounded-full" style={{ backgroundColor: couleur }} aria-hidden="true" />
      {libelle}
    </span>
  );
}

/** Une pastille de la couleur d'un flux ou d'un type. */
export function Pastille({ couleur }: { couleur?: string | null }) {
  return (
    <span
      className="inline-block size-2.5 shrink-0 rounded-full border border-white/15"
      style={{ backgroundColor: couleur || "transparent" }}
      aria-hidden="true"
    />
  );
}
