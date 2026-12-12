import { describe, expect, it } from "vitest";

import { aChange } from "@/lib/lffs/import-matches";

const enBase = {
  date: "2026-03-14T00:00:00.000Z",
  time: "20:30:00",
  season: { id: 3 },
  home_score: 4,
  away_score: null,
};

describe("aChange", () => {
  it("tient pour nouveau un match absent de la base", () => {
    expect(aChange(undefined, { date: "2026-03-14" })).toBe(true);
  });

  it("ignore la forme longue de la date et de l'heure", () => {
    expect(
      aChange(enBase, { date: "2026-03-14", time: "20:30", season: 3 }),
    ).toBe(false);
  });

  it("voit un changement d'heure, de date ou de score", () => {
    expect(aChange(enBase, { time: "21:00" })).toBe(true);
    expect(aChange(enBase, { date: "2026-03-15" })).toBe(true);
    expect(aChange(enBase, { home_score: 5 })).toBe(true);
  });

  it("ne distingue pas un champ vide d'un champ absent", () => {
    expect(aChange(enBase, { away_score: undefined, venue: null })).toBe(false);
  });

  it("voit un changement de saison, peuplee ou non", () => {
    expect(aChange(enBase, { season: 4 })).toBe(true);
    expect(aChange({ ...enBase, season: 3 }, { season: 3 })).toBe(false);
  });
});
