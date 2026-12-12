import { describe, expect, it } from "vitest";

import { bilanSaison, dansCombien, derniersResultats, formeRecente, meilleurs, phraseDAccueil, salutation, voisinsDuClassement } from "@/hub/accueil/resume";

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
  });

  it("compte en heures puis en minutes le jour du match", () => {
    expect(dansCombien(debut, new Date("2026-12-18T08:00:00.000Z"))).toBe("Dans 12 h");
    expect(dansCombien(debut, new Date("2026-12-18T19:20:00.000Z"))).toBe("Dans 40 min");
    expect(dansCombien(debut, new Date("2026-12-18T20:30:00.000Z"))).toBe("Aujourd'hui");
  });
});

describe("formeRecente", () => {
  it("rend les derniers resultats dans l'ordre ou ils ont ete joues", () => {
    const matchs = [
      { score: null, domicile: true },
      { score: "2 - 0", domicile: true },
      { score: "4 - 4", domicile: false },
      { score: "5 - 1", domicile: false },
    ];
    expect(formeRecente(matchs)).toEqual(["D", "N", "V"]);
    expect(formeRecente(matchs, 2)).toEqual(["N", "V"]);
  });
});

describe("derniersResultats", () => {
  it("garde les matchs joues les plus recents", () => {
    const matchs = [
      { id: 4, score: null, domicile: true },
      { id: 3, score: "2 - 0", domicile: false },
      { id: 2, score: "1 - 1", domicile: true },
      { id: 1, score: "3 - 0", domicile: true },
    ];
    expect(derniersResultats(matchs, 2).map((r) => [r.match.id, r.resultat])).toEqual([
      [3, "D"],
      [2, "N"],
    ]);
  });
});

describe("voisinsDuClassement", () => {
  const classement = [30, 25, 22, 20, 18, 15, 9].map((points, rang) => ({ nom: `E${rang + 1}`, points, isClub: false }));
  const avecClub = (rang: number) => classement.map((l, i) => ({ ...l, isClub: i === rang }));

  it("entoure le club de deux equipes de chaque cote, avec l'ecart en points", () => {
    const lignes = voisinsDuClassement(avecClub(3));
    expect(lignes.map((l) => l.nom)).toEqual(["E2", "E3", "E4", "E5", "E6"]);
    expect(lignes.map((l) => l.ecart)).toEqual([5, 2, 0, -2, -5]);
  });

  it("garde cinq lignes quand le club est premier ou dernier", () => {
    expect(voisinsDuClassement(avecClub(0)).map((l) => l.nom)).toEqual(["E1", "E2", "E3", "E4", "E5"]);
    expect(voisinsDuClassement(avecClub(6)).map((l) => l.nom)).toEqual(["E3", "E4", "E5", "E6", "E7"]);
  });

  it("ne rend rien sans le club", () => {
    expect(voisinsDuClassement(classement)).toEqual([]);
  });
});

describe("meilleurs", () => {
  it("classe sur le compteur, ecarte les zeros, departage par les matchs joues", () => {
    const joueurs = [
      { nom: "A", stats: { goals: 4, matchesPlayed: 9 } },
      { nom: "B", stats: { goals: 0, matchesPlayed: 3 } },
      { nom: "C", stats: { goals: 4, matchesPlayed: 6 } },
      { nom: "D", stats: { goals: 7, matchesPlayed: 9 } },
      { nom: "E", stats: { goals: 1, matchesPlayed: 2 } },
    ];
    expect(meilleurs(joueurs, (j) => j.stats.goals).map((j) => j.nom)).toEqual(["D", "C", "A"]);
  });
});

describe("salutation", () => {
  it("passe a bonsoir a 18 heures, heure belge", () => {
    expect(salutation(new Date("2026-12-12T16:59:00.000Z"))).toBe("Bonjour");
    expect(salutation(new Date("2026-12-12T17:00:00.000Z"))).toBe("Bonsoir");
  });
});

describe("phraseDAccueil", () => {
  it("accorde", () => {
    expect(phraseDAccueil(0)).toBe("Rien ne vous attend");
    expect(phraseDAccueil(1)).toBe("1 chose vous attend");
    expect(phraseDAccueil(3)).toBe("3 choses vous attendent");
  });
});
