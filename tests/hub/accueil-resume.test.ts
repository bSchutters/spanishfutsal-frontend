import { describe, expect, it } from "vitest";

import { bilanSaison, dansCombien, phraseDAccueil } from "@/hub/accueil/resume";

describe("bilanSaison", () => {
  it("lit le score dans le sens du terrain", () => {
    expect(
      bilanSaison([
        { score: "8 - 1", domicile: true },
        { score: "8 - 1", domicile: false },
        { score: "3 - 3", domicile: true },
      ]),
    ).toEqual({ victoires: 1, nuls: 1, defaites: 1 });
  });

  it("ignore les matchs sans score", () => {
    expect(bilanSaison([{ score: null, domicile: true }, { score: "reporté", domicile: false }])).toEqual({ victoires: 0, nuls: 0, defaites: 0 });
  });
});

describe("dansCombien", () => {
  // Match le vendredi 18 decembre 2026 a 21h00, heure belge.
  const debut = "2026-12-18T20:00:00.000Z";

  it("compte en jours civils belges", () => {
    expect(dansCombien(debut, new Date("2026-12-12T09:00:00.000Z"))).toBe("Dans 6 jours");
    expect(dansCombien(debut, new Date("2026-12-17T22:30:00.000Z"))).toBe("Demain");
    // 23h30 la veille a Bruxelles : encore « demain », meme a moins de 24 heures.
    expect(dansCombien(debut, new Date("2026-12-18T08:00:00.000Z"))).toBe("Aujourd'hui");
  });
});

describe("phraseDAccueil", () => {
  it("accorde", () => {
    expect(phraseDAccueil(0)).toBe("Rien ne vous attend");
    expect(phraseDAccueil(1)).toBe("1 chose vous attend");
    expect(phraseDAccueil(3)).toBe("3 choses vous attendent");
  });
});
