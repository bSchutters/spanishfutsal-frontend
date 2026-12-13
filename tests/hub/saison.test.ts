import { describe, expect, it } from "vitest";

import { lireTri, totauxSaison, trierSaison, type LigneSaison } from "@/hub/joueurs/saison";

const ligne = (nom: string, extra: Partial<LigneSaison> = {}): LigneSaison => ({
  id: nom.length,
  prenom: "Prénom",
  nom,
  numero: 1,
  gardien: false,
  matchs: 5,
  buts: 0,
  assists: 0,
  jaunes: 0,
  rouges: 0,
  cleanSheets: 0,
  ...extra,
});

const noms = (lignes: LigneSaison[]) => lignes.map((l) => l.nom);

describe("trierSaison", () => {
  it("classe par buts, puis par assists", () => {
    const lignes = [ligne("Alba", { buts: 3 }), ligne("Bravo", { buts: 7 }), ligne("Costa", { buts: 3, assists: 4 })];
    expect(noms(trierSaison(lignes, "buts"))).toEqual(["Bravo", "Costa", "Alba"]);
  });

  it("a buts et assists egaux, met devant celui qui a joue le moins de matchs", () => {
    const lignes = [ligne("Alba", { buts: 3, matchs: 9 }), ligne("Bravo", { buts: 3, matchs: 4 })];
    expect(noms(trierSaison(lignes, "buts"))).toEqual(["Bravo", "Alba"]);
  });

  it("laisse en bas de liste ceux qui n'ont pas joue", () => {
    const lignes = [ligne("Alba", { matchs: 0 }), ligne("Bravo", { matchs: 8 })];
    expect(noms(trierSaison(lignes, "buts"))).toEqual(["Bravo", "Alba"]);
    expect(noms(trierSaison(lignes, "cartons"))).toEqual(["Bravo", "Alba"]);
  });

  it("fait peser un rouge plus que les jaunes", () => {
    const lignes = [ligne("Alba", { jaunes: 5 }), ligne("Bravo", { rouges: 1 }), ligne("Costa", { jaunes: 1 })];
    expect(noms(trierSaison(lignes, "cartons"))).toEqual(["Bravo", "Alba", "Costa"]);
  });

  it("range par ordre alphabetique a egalite parfaite, sans toucher a la liste recue", () => {
    const lignes = [ligne("Zapata"), ligne("Alba")];
    expect(noms(trierSaison(lignes, "matchs"))).toEqual(["Alba", "Zapata"]);
    expect(noms(lignes)).toEqual(["Zapata", "Alba"]);
  });
});

describe("lireTri", () => {
  it("retombe sur les buts pour une valeur absente ou inconnue", () => {
    expect(lireTri(undefined)).toBe("buts");
    expect(lireTri("n'importe quoi")).toBe("buts");
    expect(lireTri("cartons")).toBe("cartons");
  });
});

describe("totauxSaison", () => {
  it("additionne l'effectif", () => {
    expect(totauxSaison([ligne("Alba", { buts: 3, jaunes: 1 }), ligne("Bravo", { buts: 2, assists: 4, rouges: 1 })])).toEqual({
      buts: 5,
      assists: 4,
      jaunes: 1,
      rouges: 1,
    });
  });
});
