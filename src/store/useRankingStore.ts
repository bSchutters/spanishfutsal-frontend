import { create } from "zustand";

import type { Ranking } from "@/lib/getRankings";

type State = {
  rankings: Ranking[];
  isLoading: boolean;
  // Distingue « pas encore charge » de « charge et vide » : tant que c'est faux,
  // la page affiche le classement rendu par le serveur.
  hasFetched: boolean;
  // Remet l'etat au point de depart, pour que les donnees rendues par le
  // serveur reprennent la main a chaque arrivee sur la page.
  reset: () => void;
  fetchRankings: (seasonId?: number | null) => Promise<void>;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export const useRankingStore = create<State>((set) => ({
  rankings: [],
  isLoading: false,
  hasFetched: false,
  reset: () => set({ rankings: [], hasFetched: false }),
  fetchRankings: async (seasonId) => {
    set({ isLoading: true, rankings: [] });

    try {
      const url = seasonId
        ? `${API_URL}/api/public/rankings/${seasonId}`
        : `${API_URL}/api/public/rankings`;
      const res = await fetch(url);
      const json = await res.json();

      // Meme forme que celle que la page recoit du serveur, deja triee.
      set({ rankings: (json.data ?? []) as Ranking[] });
    } catch (error) {
      console.error("Error fetching rankings:", error);
    } finally {
      set({ isLoading: false, hasFetched: true });
    }
  },
}));
