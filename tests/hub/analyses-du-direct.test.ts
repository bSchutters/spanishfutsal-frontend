import { autourDuMatch } from "@/lib/fenetreDuMatch";
import { describe, expect, it } from "vitest";

import { bilanDeLaMiTemps, mesurerLaFidelite, resumerLeParcours, type Parcours } from "@/hub/direct/analyses";
import { navigateurDe, systemeDe } from "@/lib/appareil";
import type { Trace } from "@/lib/audienceCalculs";
import { lireUnCookie } from "@/lib/cookiesDeMesure";
import { lireLeParcours } from "@/lib/parcoursRecu";
import { campagneDe } from "@/lib/provenance";

const H = Date.parse("2026-12-18T20:00:00Z");
const a = (minute: number) => new Date(H + minute * 60_000).toISOString();

const trace = (visiteur: string, debut: number, fin: number, durable?: string): Trace => ({
  id: `${visiteur}-${debut}`,
  visiteur,
  debut: a(debut),
  fin: a(fin),
  parti: true,
  durable,
});

describe("du bandeau a l'image", () => {
  const lignes: Parcours[] = [
    // A vu le bandeau sans jamais regarder : ne dit pas d'ou l'on regardait.
    { visiteur: "curieux", ville: "Namur", lien: "story" },
    {
      visiteur: "bloque",
      durable: "bloque000",
      systeme: "iPhone",
      navigateur: "Appli Instagram",
      ouvertures: [{ clic: a(1), image: null }],
    },
    // Deux onglets d'une meme personne, dont un seul a eu l'image.
    { visiteur: "o1", durable: "habitue00", ville: "Bruxelles", ouvertures: [{ clic: a(2), image: null }] },
    {
      visiteur: "o2",
      durable: "habitue00",
      ville: "Bruxelles",
      ouvertures: [{ clic: a(3), image: new Date(H + 184_000).toISOString() }],
      attente: 12,
      pannes: 1,
    },
  ];
  const r = resumerLeParcours(lignes)!;

  it("compte des personnes, chaque etape contenant la suivante", () => {
    expect([r.vus, r.clics, r.images]).toEqual([3, 2, 1]);
  });

  it("mesure l'attente et les coupures de ceux qui ont eu l'image", () => {
    expect(r.delai).toBe(4);
    expect(r.attente).toBe(12);
    expect(r.avecPanne).toBe(1);
  });

  it("dit avec quoi l'image n'est jamais venue", () => {
    expect(r.sansImage).toEqual({ "iPhone, Appli Instagram": 1 });
    expect(r.villes).toEqual({ Bruxelles: 1 });
    expect(r.liens).toEqual({ story: 1 });
  });

  it("ne dit rien sans donnees", () => {
    expect(resumerLeParcours([])).toBeNull();
  });
});

describe("la mi-temps", () => {
  const traces = [
    trace("reste", 0, 80),
    trace("revient", 0, 34),
    trace("revient", 52, 80),
    trace("part", 10, 35),
    trace("parti-tot", 0, 5),
    trace("nouveau", 55, 70),
  ];
  const parcours: Parcours[] = [
    { visiteur: "part", ouvertures: [{ clic: a(10), image: a(10) }, { clic: a(51), image: null }] },
    { visiteur: "revient", ouvertures: [{ clic: a(51), image: null }, { clic: a(52), image: a(52) }] },
  ];

  it("separe ceux qui restent, reviennent, partent, arrivent et butent", () => {
    expect(bilanDeLaMiTemps(traces, parcours, H + 35 * 60_000, H + 50 * 60_000)).toEqual({
      avant: 3,
      restes: 2,
      partis: 1,
      nouveaux: 1,
      bloques: 1,
    });
  });

  it("ne dit rien si la reprise precede la mi-temps", () => {
    expect(bilanDeLaMiTemps(traces, parcours, 2, 1)).toBeNull();
  });
});

describe("la fidelite", () => {
  const f = mesurerLaFidelite(
    [
      { durable: "fidele", matchId: 1 },
      { durable: "fidele", matchId: 1 },
      { durable: "fidele", matchId: 3 },
      { durable: "fidele", matchId: 5 },
      { durable: "perdu", matchId: 1 },
      { durable: "perdu", matchId: 2 },
      { durable: "neuf", matchId: 5 },
      { durable: "essai", matchId: 99 },
    ],
    [1, 2, 3, 4, 5],
  );

  it("range les gens par nombre de directs", () => {
    expect([f.reconnus, f.uneFois, f.deuxFois, f.troisFoisEtPlus, f.perdus]).toEqual([3, 1, 1, 1, 1]);
  });

  it("dit qui venait pour la premiere fois", () => {
    expect(f.parDiffusion.get(5)).toEqual({ nouveaux: 1, habitues: 1 });
    expect(f.parDiffusion.get(1)).toEqual({ nouveaux: 2, habitues: 0 });
  });
});

describe("le parcours recu d'un navigateur", () => {
  const base = { match: 4, visiteur: "abcdefgh12", envoye: 1_000_000, vu: 940_000 };

  it("recale les heures d'une horloge fausse", () => {
    const lu = lireLeParcours({ ...base, ouvertures: [{ clic: 990_000, image: 995_000 }] }, H)!;
    expect(lu.vuLe).toBe(new Date(H - 60_000).toISOString());
    expect(lu.ouvertures).toEqual([
      { clic: new Date(H - 10_000).toISOString(), image: new Date(H - 5_000).toISOString() },
    ]);
  });

  it("refuse ou borne ce qui n'a pas de sens", () => {
    expect(lireLeParcours(null, H)).toBeNull();
    expect(lireLeParcours({ ...base, visiteur: "<script>" }, H)).toBeNull();
    expect(lireLeParcours({ ...base, vu: 0, envoye: 1e12 }, H)).toBeNull();
    const lu = lireLeParcours(
      { ...base, attente: 1e9, pannes: -4, lien: "a b<", connexion: "x", durable: "?", ouvertures: [null, 3, {}] },
      H,
    )!;
    expect(lu).toMatchObject({ attente: 7200, pannes: 0, lien: null, connexion: null, durable: null, ouvertures: [] });
  });
});

describe("la fenetre du match", () => {
  it("ecarte les essais de l'apres-midi, et ne borne rien sans coup d'envoi", () => {
    const essai = new Date(H - 6 * 3600_000).toISOString();
    expect(autourDuMatch(H, a(20))).toBe(true);
    expect(autourDuMatch(H, essai)).toBe(false);
    expect(autourDuMatch(NaN, essai)).toBe(true);
  });
});

describe("les petites lectures", () => {
  it("reconnait l'appareil et l'application", () => {
    const ig = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605 Mobile/22B83 Instagram 360.0";
    const edge = "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0";
    expect([systemeDe(ig), navigateurDe(ig)]).toEqual(["iPhone", "Appli Instagram"]);
    expect([systemeDe(edge), navigateurDe(edge)]).toEqual(["Windows", "Edge"]);
  });

  it("nettoie le lien suivi", () => {
    expect(campagneDe("?de=Story")).toBe("story");
    expect(campagneDe("?utm_campaign=Match du 23/12")).toBe("match-du-23-12");
    expect(campagneDe("?de=%3C%3E")).toBeNull();
    expect(campagneDe("")).toBeNull();
  });

  it("trouve un cookie sans se tromper de nom", () => {
    expect(lireUnCookie("a=1; uda-mesure=oui; uda-mesure-x=non", "uda-mesure")).toBe("oui");
    expect(lireUnCookie("xuda-mesure=oui", "uda-mesure")).toBeNull();
  });
});
