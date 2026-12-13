import { describe, expect, it } from "vitest";

import { fenetreDuJob } from "@/hub/rappels/regles";
import {
  directAVerifier,
  feuilleARappeler,
  heureDuMatin,
  messageDirect,
  messageFeuille,
  type MatchAFeuille,
} from "@/hub/rappels/regles-club";

// Un match le mercredi 9 decembre 2026 a 22h00, heure belge (21h00 UTC).
const match = (extra: Partial<MatchAFeuille> = {}): MatchAFeuille => ({
  id: 70,
  debut: "2026-12-09T21:00:00.000Z",
  adversaire: "ROJHALAT",
  domicile: true,
  score: "8 - 1",
  etat: "a_saisir",
  ...extra,
});

// Le job passe a 9h03, heure belge, tel jour de decembre.
const a9h03 = (jour: number) => fenetreDuJob(new Date(`2026-12-${String(jour).padStart(2, "0")}T08:03:00.000Z`));

describe("feuilleARappeler", () => {
  it("rappelle le lendemain matin une feuille vide", () => {
    expect(feuilleARappeler(match(), "09:00", a9h03(10))).toBe(true);
  });

  it("rappelle aussi une feuille commencee a laquelle il manque des buts", () => {
    expect(feuilleARappeler(match({ etat: "a_completer" }), "09:00", a9h03(10))).toBe(true);
  });

  it("se tait quand la feuille est saisie ou que le score n'est pas arrive", () => {
    expect(feuilleARappeler(match({ etat: "saisie" }), "09:00", a9h03(10))).toBe(false);
    expect(feuilleARappeler(match({ etat: "a_venir", score: null }), "09:00", a9h03(10))).toBe(false);
  });

  it("repose la question les deux matins suivants, pas au-dela", () => {
    expect(feuilleARappeler(match(), "09:00", a9h03(12))).toBe(true);
    expect(feuilleARappeler(match(), "09:00", a9h03(13))).toBe(false);
  });

  it("ne dit rien le jour du match ni en dehors de l'heure du matin", () => {
    expect(feuilleARappeler(match(), "09:00", a9h03(9))).toBe(false);
    expect(feuilleARappeler(match(), "09:00", fenetreDuJob(new Date("2026-12-10T10:00:00.000Z")))).toBe(false);
  });
});

describe("heureDuMatin", () => {
  it("n'est vraie que dans les dix minutes qui suivent l'heure reglee", () => {
    expect(heureDuMatin("09:00", a9h03(10))).toBe(true);
    expect(heureDuMatin("09:00", fenetreDuJob(new Date("2026-12-10T08:15:00.000Z")))).toBe(false);
    expect(heureDuMatin("09:00", fenetreDuJob(new Date("2026-12-10T07:55:00.000Z")))).toBe(false);
  });
});

describe("messageFeuille", () => {
  it("dit quel match et mene a sa feuille", () => {
    expect(messageFeuille(match())).toEqual({
      title: "Feuille de stats à saisir",
      body: "UDA vs ROJHALAT · 8 - 1",
      url: "/hub/joueurs/stats/70",
      tag: "feuille-70",
    });
    expect(messageFeuille(match({ domicile: false, etat: "a_completer" })).title).toBe("Feuille de stats à compléter");
    expect(messageFeuille(match({ domicile: false })).body).toBe("ROJHALAT vs UDA · 8 - 1");
  });
});

describe("directAVerifier", () => {
  const coupDEnvoi = Date.parse("2026-12-18T21:00:00.000Z");
  const base = { id: 7, coupDEnvoi, diffuse: true, annonce: false };
  const apres = (minutes: number) => fenetreDuJob(new Date(coupDEnvoi + minutes * 60_000));

  it("verifie entre cinq et quinze minutes apres le coup d'envoi", () => {
    expect(directAVerifier(base, apres(4))).toBe(false);
    expect(directAVerifier(base, apres(5))).toBe(true);
    expect(directAVerifier(base, apres(15))).toBe(true);
    expect(directAVerifier(base, apres(16))).toBe(false);
  });

  it("laisse tranquille un match non diffuse ou deja annonce en retard", () => {
    expect(directAVerifier({ ...base, diffuse: false }, apres(6))).toBe(false);
    expect(directAVerifier({ ...base, annonce: true }, apres(6))).toBe(false);
  });

  it("ignore un match sans heure", () => {
    expect(directAVerifier({ ...base, coupDEnvoi: NaN }, apres(6))).toBe(false);
  });
});

describe("messageDirect", () => {
  it("mene a la page Retard", () => {
    expect(messageDirect({ id: 7, affiche: "UD ASTURIANA - ROJHALAT", heure: "22:00" })).toEqual({
      title: "Le direct n'a pas démarré",
      body: "UD ASTURIANA - ROJHALAT · coup d'envoi à 22h00",
      url: "/hub/retard",
      tag: "direct-7",
    });
  });
});
