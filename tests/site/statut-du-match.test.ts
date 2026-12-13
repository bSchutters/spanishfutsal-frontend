import { describe, expect, it } from "vitest";

import {
  dernierResultat,
  DUREE_MATCH_MS,
  prochainMatch,
  statutDuMatch,
} from "@/lib/statutDuMatch";

// 14 mars 2026, 20h30 a Bruxelles : heure d'hiver, soit 19h30 UTC.
const COUP_D_ENVOI = Date.UTC(2026, 2, 14, 19, 30);
const MINUTE = 60_000;

const match = (date: string, time: string, score: number | null = null) => ({
  date,
  time,
  homeScore: score,
  awayScore: score,
});

describe("statutDuMatch", () => {
  const m = match("2026-03-14", "20:30");

  it("lit l'heure en heure belge, pas dans le fuseau de la machine", () => {
    expect(statutDuMatch(m, COUP_D_ENVOI - MINUTE)).toBe("a-venir");
    expect(statutDuMatch(m, COUP_D_ENVOI)).toBe("en-cours");
  });

  it("tient compte de l'heure d'ete", () => {
    // 20h30 a Bruxelles le 14 juillet, c'est 18h30 UTC.
    const ete = match("2026-07-14", "20:30");
    expect(statutDuMatch(ete, Date.UTC(2026, 6, 14, 18, 29))).toBe("a-venir");
    expect(statutDuMatch(ete, Date.UTC(2026, 6, 14, 18, 30))).toBe("en-cours");
  });

  it("termine la rencontre au bout de la duree prevue", () => {
    expect(statutDuMatch(m, COUP_D_ENVOI + DUREE_MATCH_MS - 1)).toBe("en-cours");
    expect(statutDuMatch(m, COUP_D_ENVOI + DUREE_MATCH_MS)).toBe("termine");
  });

  it("ne dit rien d'une rencontre sans date ou sans heure", () => {
    expect(statutDuMatch(match("", "20:30"), COUP_D_ENVOI)).toBeNull();
    expect(statutDuMatch(match("2026-03-14", ""), COUP_D_ENVOI)).toBeNull();
  });
});

describe("prochainMatch", () => {
  const matchs = [
    match("2026-03-21", "21:00"),
    match("2026-03-14", "20:30"),
    match("2026-03-07", "20:00", 3),
    match("", ""),
  ];

  it("retient la rencontre en cours tant qu'elle n'est pas terminee", () => {
    expect(prochainMatch(matchs, COUP_D_ENVOI + 30 * MINUTE)?.date).toBe("2026-03-14");
  });

  it("passe a la suivante une fois la rencontre terminee", () => {
    expect(prochainMatch(matchs, COUP_D_ENVOI + DUREE_MATCH_MS)?.date).toBe("2026-03-21");
  });

  it("ne rend rien quand la saison est finie", () => {
    expect(prochainMatch(matchs, Date.UTC(2026, 5, 1))).toBeUndefined();
  });
});

describe("dernierResultat", () => {
  it("ignore une rencontre terminee dont le score n'est pas saisi", () => {
    const matchs = [match("2026-03-07", "20:00", 3), match("2026-03-14", "20:30")];
    expect(dernierResultat(matchs, Date.UTC(2026, 2, 15))?.date).toBe("2026-03-07");
  });

  it("prend la plus recente des rencontres terminees", () => {
    const matchs = [match("2026-03-14", "20:30", 2), match("2026-03-07", "20:00", 3)];
    expect(dernierResultat(matchs, Date.UTC(2026, 2, 15))?.date).toBe("2026-03-14");
  });

  it("attend la fin de la rencontre, meme si le score est deja saisi", () => {
    const matchs = [match("2026-03-14", "20:30", 2)];
    expect(dernierResultat(matchs, COUP_D_ENVOI + 30 * MINUTE)).toBeUndefined();
  });
});
