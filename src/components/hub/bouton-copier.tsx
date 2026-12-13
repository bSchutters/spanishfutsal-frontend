"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Copie une valeur dans le presse-papiers et le dit pendant deux secondes. */
export default function BoutonCopier({
  valeur,
  libelle = "Copier le lien",
  libelleCopie = "Lien copié",
  className = "h-11 w-full",
}: {
  valeur: string;
  libelle?: string;
  libelleCopie?: string;
  className?: string;
}) {
  const [copie, setCopie] = useState(false);
  const minuterie = useRef<ReturnType<typeof setTimeout>>(undefined);

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(valeur);
      setCopie(true);
      // Un second clic relance les deux secondes : la coche ne repart pas
      // au milieu de son affichage.
      clearTimeout(minuterie.current);
      minuterie.current = setTimeout(() => setCopie(false), 2000);
    } catch {
      window.prompt("Copiez cette valeur :", valeur);
    }
  };

  // Les deux icones sont superposees et se relaient en fondu : la coche
  // grandit a la place de l'icone de copie au lieu de la remplacer d'un coup.
  const icone = "transition-[opacity,scale,filter] duration-200 ease-[var(--ease-out-strong)]";
  const cachee = "scale-50 opacity-0 blur-[2px]";

  return (
    <Button type="button" variant="hubSecondary" className={className} onClick={copier}>
      <span className="grid *:col-start-1 *:row-start-1" aria-hidden="true">
        <Copy className={cn(icone, copie && cachee)} />
        <Check className={cn(icone, !copie && cachee)} />
      </span>
      {copie ? libelleCopie : libelle}
    </Button>
  );
}
