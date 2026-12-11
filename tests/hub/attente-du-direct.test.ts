import { describe, expect, it } from "vitest";

import { ATTENTE_APRES_MS, attenteDuDirect, heureLisible, texteDeLAnnonce } from "@/lib/attenteDuDirect";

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
      texte: "Direct à 22h00",
      annonce: false,
    });
  });

  it("fait patienter apres le coup d'envoi", () => {
    expect(attenteDuDirect({ ...base, maintenant: coupDEnvoi + 5 * MINUTE })?.texte).toBe(
      "Le direct arrive dans un instant",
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
    ).toEqual({ texte: "Direct retardé, début vers 22h15", annonce: true });
  });

  it("ignore l'annonce d'une autre rencontre", () => {
    const annonce = { matchId: 3, heure: "22:15", message: null };
    expect(attenteDuDirect({ ...base, annonce })?.annonce).toBe(false);
  });
});

describe("texteDeLAnnonce", () => {
  it("prefere les mots du club", () => {
    expect(texteDeLAnnonce({ heure: "22:15", message: "  Salle occupée, on arrive  " })).toBe(
      "Salle occupée, on arrive",
    );
  });

  it("a une phrase sans heure ni message", () => {
    expect(texteDeLAnnonce({ heure: null, message: null })).toBe("Le direct a un peu de retard");
  });

  it("ecrit l'heure comme le club", () => {
    expect(heureLisible("09:05:00")).toBe("09h05");
  });
});
