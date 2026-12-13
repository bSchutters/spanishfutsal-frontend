import { create } from "zustand";

import type { MatchPublic } from "@/lib/getMatchs";

type State = {
  matchs: MatchPublic[];
  isLoading: boolean;
  // Distingue « pas encore charge » de « charge et vide » : tant que c'est faux,
  // la page affiche le calendrier rendu par le serveur.
  hasFetched: boolean;
  // Remet l'etat au point de depart, pour que les donnees rendues par le
  // serveur reprennent la main a chaque arrivee sur la page.
  reset: () => void;
  fetchMatchs: (seasonId?: number | null) => Promise<void>;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export const useMatchsStore = create<State>((set) => ({
  matchs: [],
  isLoading: false,
  hasFetched: false,
  reset: () => set({ matchs: [], hasFetched: false }),
  fetchMatchs: async (seasonId) => {
    set({ isLoading: true, matchs: [] });

    try {
      const url = seasonId
        ? `${API_URL}/api/public/matches/${seasonId}`
        : `${API_URL}/api/public/matches`;
      const res = await fetch(url);
      const json = await res.json();

      // La route renvoie la forme que la page recoit du serveur : rien a
      // traduire. Elle renvoyait une autre forme, que ce store reconvertissait
      // champ par champ.
      set({ matchs: (json.data ?? []) as MatchPublic[] });
    } catch (error) {
      console.error("Error fetching matches:", error);
    } finally {
      set({ isLoading: false, hasFetched: true });
    }
  },
}));
