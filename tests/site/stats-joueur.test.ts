import { describe, expect, it } from "vitest";

import { statsDuJoueur } from "@/lib/statsJoueur";

const joueur = { id: 7, poste: "Ailier" };

describe("statsDuJoueur", () => {
  it("compte un match par rencontre jouee", () => {
    const stats = statsDuJoueur(joueur, [
      { field_players_stats: [{ joueur: 7, goals: 2 }] },
      { field_players_stats: [{ joueur: 7, goals: 1, assists: 1 }] },
      { field_players_stats: [{ joueur: 9, goals: 4 }] },
    ]);

    expect(stats.matchesPlayed).toBe(2);
    expect(stats.goals).toBe(3);
    expect(stats.assists).toBe(1);
  });

  it("ne compte qu'une fois la rencontre jouee a deux postes", () => {
    const stats = statsDuJoueur(joueur, [
      {
        field_players_stats: [{ joueur: 7, goals: 1, yellow_cards: 1 }],
        goalkeeper_stats: [{ joueur: 7, goals: 1, clean_sheet: true }],
      },
    ]);

    expect(stats.matchesPlayed).toBe(1);
    expect(stats.goals).toBe(2);
    expect(stats.yellowCards).toBe(1);
    expect(stats.cleanSheets).toBe(1);
    expect(stats.isGoalkeeper).toBe(true);
  });

  it("reconnait le joueur quand la relation est peuplee", () => {
    const stats = statsDuJoueur(joueur, [
      { field_players_stats: [{ joueur: { id: 7 }, goals: 1 }] },
    ]);

    expect(stats.matchesPlayed).toBe(1);
  });

  it("rend des zeros sans feuille de match", () => {
    const stats = statsDuJoueur({ id: 1, poste: "Gardien" }, [
      {},
      { field_players_stats: null, goalkeeper_stats: null },
    ]);

    expect(stats).toEqual({
      matchesPlayed: 0,
      goals: 0,
      assists: 0,
      yellowCards: 0,
      redCards: 0,
      cleanSheets: 0,
      isGoalkeeper: true,
    });
  });
});
