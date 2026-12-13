import { describe, expect, it } from "vitest";

import { coupDEnvoi } from "@/lib/fenetreDuMatch";
import { instantDansLeFuseau } from "@/lib/fuseau";

/**
 * L'heure belge d'une fiche de match, vue d'un serveur en UTC. Une heure
 * d'ecart ici, et le direct s'ouvre trop tot ou le rappel part trop tard.
 */
const iso = (instant: number) => new Date(instant).toISOString();

describe("instantDansLeFuseau", () => {
  it("lit l'heure d'ete et l'heure d'hiver", () => {
    expect(iso(instantDansLeFuseau(2026, 9, 2, 22, 0))).toBe("2026-09-02T20:00:00.000Z");
    expect(iso(instantDansLeFuseau(2027, 1, 13, 22, 0))).toBe("2027-01-13T21:00:00.000Z");
  });

  it("tient autour des changements d'heure", () => {
    // 25 octobre 2026, retour a l'heure d'hiver a 3h00.
    expect(iso(instantDansLeFuseau(2026, 10, 25, 1, 30))).toBe("2026-10-24T23:30:00.000Z");
    expect(iso(instantDansLeFuseau(2026, 10, 25, 4, 0))).toBe("2026-10-25T03:00:00.000Z");
    // 28 mars 2027, passage a l'heure d'ete a 2h00.
    expect(iso(instantDansLeFuseau(2027, 3, 28, 1, 30))).toBe("2027-03-28T00:30:00.000Z");
    expect(iso(instantDansLeFuseau(2027, 3, 28, 4, 0))).toBe("2027-03-28T02:00:00.000Z");
  });
});

describe("coupDEnvoi", () => {
  it("place une rencontre de 20h30 a la bonne heure", () => {
    expect(iso(coupDEnvoi("2026-12-18", "20:30"))).toBe("2026-12-18T19:30:00.000Z");
    expect(iso(coupDEnvoi("2026-09-18", "20:30:00"))).toBe("2026-09-18T18:30:00.000Z");
  });

  it("rend NaN pour une fiche vide ou illisible", () => {
    expect(coupDEnvoi("", "20:30")).toBeNaN();
    expect(coupDEnvoi("2026-12-18", "")).toBeNaN();
    expect(coupDEnvoi("2026-12-18", "25:00")).toBeNaN();
  });
});
