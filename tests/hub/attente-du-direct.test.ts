import { describe, expect, it } from "vitest";

import {
  ATTENTE_APRES_MS,
  annoncePosee,
  attenteDuDirect,
  heureLisible,
  texteDeLAnnonce,
} from "@/lib/attenteDuDirect";

/**
 * Le bandeau d'attente du direct.
 *
 * Une erreur ici se voit de tout le monde, un soir de match : un bandeau qui
 * promet un direct qui ne viendra pas, ou qui se tait alors qu'il faut
 * patienter.
 */

const MINUTE = 60 * 1000;
const coupDEnvoi = Date.UTC(2026, 11, 18, 21, 0);

const base = {
  matchId: 7,
  heureDuMatch: "22:00",
  coupDEnvoi,
  maintenant: coupDEnvoi,
  diffusee: true,
  annonce: null,
};

describe("attenteDuDirect", () => {
  it("annonce l'heure avant le coup d'envoi", () => {
    expect(attenteDuDirect({ ...base, maintenant: coupDEnvoi - 10 * MINUTE })).toEqual({
      texte: "Le live arrive à 22h00",
      annonce: false,
      genre: "arrive",
    });
  });

  it("fait patienter apres le coup d'envoi", () => {
    expect(attenteDuDirect({ ...base, maintenant: coupDEnvoi + 5 * MINUTE })?.texte).toBe(
      "Le live arrive",
    );
  });

  it("se tait une fois le delai passe", () => {
    expect(attenteDuDirect({ ...base, maintenant: coupDEnvoi + ATTENTE_APRES_MS })).toBeNull();
  });

  it("ne dit rien pour une rencontre que le club ne diffuse pas", () => {
    expect(attenteDuDirect({ ...base, diffusee: false })).toBeNull();
  });

  it("fait passer l'annonce du Hub devant l'horloge, meme tard, meme sans diffusion prevue", () => {
    const annonce = { matchId: 7, heure: "22:15", message: null };
    expect(
      attenteDuDirect({ ...base, diffusee: false, maintenant: coupDEnvoi + 40 * MINUTE, annonce }),
    ).toEqual({ texte: "Le live arrive vers 22h15", annonce: true, genre: "arrive" });
  });

  it("ignore l'annonce d'une autre rencontre", () => {
    const annonce = { matchId: 3, heure: "22:15", message: null };
    expect(attenteDuDirect({ ...base, annonce })?.annonce).toBe(false);
  });
});

describe("annoncePosee", () => {
  // Coup d'envoi a 22h00 heure belge, le 18 decembre.
  const HEURE = 60 * MINUTE;
  const jour = { matchId: 7, coupDEnvoi };
  const annule = { genre: "annule" as const, matchId: 7, heure: null, message: null };

  it("previent d'un forfait des le matin du match", () => {
    expect(annoncePosee({ ...jour, annonce: annule, maintenant: coupDEnvoi - 10 * HEURE })).toEqual({
      texte: "Match annulé, pas de live",
      annonce: true,
      genre: "annule",
    });
  });

  it("previent aussi d'un match incertain", () => {
    const annonce = { ...annule, genre: "incertain" as const };
    expect(annoncePosee({ ...jour, annonce, maintenant: coupDEnvoi - 2 * HEURE })?.genre).toBe("incertain");
  });

  it("previent des la veille, et plus tot encore", () => {
    expect(annoncePosee({ ...jour, annonce: annule, maintenant: coupDEnvoi - 23 * HEURE })?.genre).toBe("annule");
    expect(annoncePosee({ ...jour, annonce: annule, maintenant: coupDEnvoi - 72 * HEURE })?.genre).toBe("annule");
  });

  it("ne promet pas le live des le matin", () => {
    const annonce = { ...annule, genre: "arrive" as const };
    expect(annoncePosee({ ...jour, annonce, maintenant: coupDEnvoi - 2 * HEURE })).toBeNull();
  });

  it("ignore l'annonce d'une autre rencontre", () => {
    const annonce = { ...annule, matchId: 3 };
    expect(annoncePosee({ ...jour, annonce, maintenant: coupDEnvoi - 2 * HEURE })).toBeNull();
  });

  it("se tait une fois l'heure du match passee", () => {
    expect(annoncePosee({ ...jour, annonce: annule, maintenant: coupDEnvoi + 80 * MINUTE })).toBeNull();
  });
});

describe("texteDeLAnnonce", () => {
  it("prefere les mots du club", () => {
    expect(texteDeLAnnonce({ heure: "22:15", message: "  Salle occupée, on arrive  " })).toBe(
      "Salle occupée, on arrive",
    );
  });

  it("a une phrase sans heure ni message", () => {
    expect(texteDeLAnnonce({ heure: null, message: null })).toBe("Le live arrive");
  });

  it("ne parle jamais de retard", () => {
    for (const genre of ["arrive", "incertain", "annule"] as const) {
      expect(texteDeLAnnonce({ genre, heure: "22:15", message: null })).not.toMatch(/retard/i);
    }
  });

  it("previent d'un match incertain ou annule, sans heure", () => {
    expect(texteDeLAnnonce({ genre: "incertain", heure: "22:15", message: null })).toBe(
      "Match incertain, plus d'infos bientôt",
    );
    expect(texteDeLAnnonce({ genre: "annule", heure: "22:15", message: null })).toBe("Match annulé, pas de live");
    expect(texteDeLAnnonce({ genre: "annule", heure: null, message: "Match remis au 8 janvier" })).toBe(
      "Match remis au 8 janvier",
    );
  });

  it("garde l'annonce d'un match annule au-dela des 20 minutes", () => {
    const annonce = { genre: "annule" as const, matchId: 7, heure: null, message: null };
    expect(attenteDuDirect({ ...base, maintenant: coupDEnvoi + 60 * MINUTE, annonce })).toEqual({
      texte: "Match annulé, pas de live",
      annonce: true,
      genre: "annule",
    });
  });

  it("ecrit l'heure comme le club", () => {
    expect(heureLisible("09:05:00")).toBe("09h05");
  });
});
