"use client";

import { useEffect } from "react";
import type { SaisonPublique } from "@/lib/getSeasons";
import { useSeasonStore } from "@/store/useSeasonStore";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SeasonSelectorProps = {
  onSeasonChange: (seasonId: number | null) => void;
  /** Ressource a precharger a l'ouverture de la liste : "rankings" ou "matches". */
  prefetch?: "rankings" | "matches";
  /** Les saisons lues par le serveur : le selecteur s'affiche sans attendre. */
  saisons?: SaisonPublique[];
};

export default function SeasonSelector({
  onSeasonChange,
  prefetch,
  saisons,
}: SeasonSelectorProps) {
  const { seasons: chargees, fetchSeasons, selectedSeasonId, setSelectedSeason } =
    useSeasonStore();
  // Tant que le magasin est vide, la liste du serveur fait foi : le premier
  // rendu a deja le selecteur, sans requete ni decalage.
  const seasons = chargees.length > 0 ? chargees : (saisons ?? []);

  useEffect(() => {
    if (chargees.length > 0) return;
    if (saisons && saisons.length > 0) useSeasonStore.setState({ seasons: saisons });
    else fetchSeasons();
  }, [chargees.length, saisons, fetchSeasons]);

  if (seasons.length <= 1) return null;

  const activeSeason = seasons.find((s) => s.active);
  const currentValue = selectedSeasonId
    ? String(selectedSeasonId)
    : activeSeason
      ? String(activeSeason.id)
      : undefined;

  // A l'ouverture de la liste, on va chercher les saisons archivees en fond.
  // Le temps que l'utilisateur lise les options et clique, la reponse est deja
  // dans le cache du navigateur : le changement devient immediat.
  const handleOpenChange = (open: boolean) => {
    if (!open || !prefetch) return;

    for (const season of seasons) {
      if (season.active) continue;
      fetch(`/api/public/${prefetch}/${season.id}`).catch(() => {});
    }
  };

  const handleChange = (value: string) => {
    const id = Number(value);
    const isActive = seasons.find((s) => s.id === id)?.active;
    const seasonId = isActive ? null : id;
    setSelectedSeason(seasonId);
    onSeasonChange(seasonId);
  };

  return (
    <Select
      value={currentValue}
      onValueChange={handleChange}
      onOpenChange={handleOpenChange}
    >
      <SelectTrigger size="sm" aria-label="Saison">
        <SelectValue placeholder="Saison" />
      </SelectTrigger>
      <SelectContent>
        {seasons.map((season) => (
          <SelectItem key={season.id} value={String(season.id)}>
            {season.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
