"use client";

import { PastilleStatut } from "@/components/hub/mise-en-page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COULEURS_STATUT, LIBELLES_STATUT, STATUTS, type Statut } from "@/hub/calendrier/schema";
import { cn } from "@/lib/utils";

/** Le statut d'un post, dans le meme composant de liste que le reste du Hub, avec sa pastille de couleur. */
export default function SelecteurStatut({
  valeur,
  onChange,
  disabled,
  className,
}: {
  valeur: Statut;
  onChange: (statut: Statut) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Select value={valeur} onValueChange={(v) => onChange(v as Statut)} disabled={disabled}>
      <SelectTrigger size="sm" aria-label="Statut" className={cn("bg-secondary", className)}>
        {/* Le libelle est donne ici : sans lui le bouton s'affichait vide puis
            s'elargissait, et poussait ses voisins au moment ou l'on vise. */}
        <SelectValue>
          <PastilleStatut couleur={COULEURS_STATUT[valeur]} libelle={LIBELLES_STATUT[valeur]} />
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {STATUTS.map((s) => (
          <SelectItem key={s} value={s}>
            <PastilleStatut couleur={COULEURS_STATUT[s]} libelle={LIBELLES_STATUT[s]} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
