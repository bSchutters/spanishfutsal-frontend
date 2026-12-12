import { describe, expect, it } from "vitest";

import { etatDeTache } from "@/hub/taches";

/** Une tache en retard est une tache que le cron externe n'appelle plus. */

const MINUTE = 60 * 1000;
const maintenant = Date.UTC(2026, 11, 12, 10, 0);
const ilYA = (ms: number, reussi = true) => ({ le: new Date(maintenant - ms).toISOString(), reussi });

describe("etatDeTache", () => {
  it("dit qu'une tache n'est jamais passee", () => {
    expect(etatDeTache("rappels", null, maintenant)).toBe("jamais");
    expect(etatDeTache("rappels", { le: "illisible", reussi: true }, maintenant)).toBe("jamais");
  });

  it("tolere un passage manque des rappels, pas quatre", () => {
    expect(etatDeTache("rappels", ilYA(9 * MINUTE), maintenant)).toBe("a_l_heure");
    expect(etatDeTache("rappels", ilYA(21 * MINUTE), maintenant)).toBe("en_retard");
  });

  it("laisse un jour et deux heures aux taches quotidiennes", () => {
    expect(etatDeTache("synchro-matchs", ilYA(25 * 60 * MINUTE), maintenant)).toBe("a_l_heure");
    expect(etatDeTache("import", ilYA(27 * 60 * MINUTE), maintenant)).toBe("en_retard");
  });

  it("signale un dernier passage en echec", () => {
    expect(etatDeTache("rappels", ilYA(2 * MINUTE, false), maintenant)).toBe("en_echec");
  });
});
