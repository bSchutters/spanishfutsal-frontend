import { describe, expect, it } from "vitest";

import { suivreLaConnexion } from "@/lib/connexion";

/** Des morceaux de quatre secondes, et le temps que chacun met a arriver. */
const apres = (...temps: number[]) => {
  const suivi = suivreLaConnexion();
  return temps.map((ms) => suivi.recu(ms, 4_000));
};

describe("la connexion du spectateur", () => {
  it("se tait quand les morceaux arrivent vite, meme apres une panne de la salle", () => {
    expect(apres(300, 400, 350, 300)).toEqual([false, false, false, false]);
  });

  it("ne conclut rien d'un seul retard", () => {
    expect(apres(300, 300, 9_000, 300)).toEqual([false, false, false, false]);
  });

  it("previent quand le debit ne suit plus, et se tait une fois retabli", () => {
    expect(apres(5_000, 5_000, 5_000, 500, 500, 500).slice(2)).toEqual([true, true, false, false]);
  });

  it("previent des le premier morceau quand le debit est tres faible", () => {
    expect(apres(20_000, 20_000)).toEqual([true, true]);
  });

  it("ne clignote pas quand le debit est tout juste suffisant", () => {
    expect(apres(5_000, 5_000, 5_000, 3_600, 3_600, 3_600).slice(2)).toEqual([true, true, true, true]);
  });
});
