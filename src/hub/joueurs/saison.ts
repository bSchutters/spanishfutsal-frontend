/**
 * Le classement de la saison dans le Hub : les memes chiffres que la page
 * Equipe du site, ranges pour repondre a « qui a marque le plus ? » sans
 * recompter les feuilles a la main. Sans base : le tri se verifie a sec.
 */

export const TRIS = ["buts", "assists", "matchs", "cartons"] as const;
export type Tri = (typeof TRIS)[number];

export const LIBELLES_TRI: Record<Tri, string> = {
  buts: "Buts",
  assists: "Assists",
  matchs: "Matchs",
  cartons: "Cartons",
};

export type LigneSaison = {
  id: number;
  prenom: string;
  nom: string;
  numero: number | null;
  gardien: boolean;
  matchs: number;
  buts: number;
  assists: number;
  jaunes: number;
  rouges: number;
  cleanSheets: number;
};

export function lireTri(valeur: string | undefined): Tri {
  return TRIS.includes(valeur as Tri) ? (valeur as Tri) : "buts";
}

/** Ce qui departage, dans l'ordre : le critere choisi, puis les autres. */
// A egalite, celui qui a joue passe devant celui qui n'a pas joue, puis celui
// qui a fait autant en moins de matchs.
const aJoue = (l: LigneSaison) => (l.matchs > 0 ? 1 : 0);

const CLES: Record<Tri, Array<(l: LigneSaison) => number>> = {
  buts: [(l) => l.buts, (l) => l.assists, aJoue, (l) => -l.matchs],
  assists: [(l) => l.assists, (l) => l.buts, aJoue, (l) => -l.matchs],
  matchs: [(l) => l.matchs, (l) => l.buts, (l) => l.assists],
  // Un rouge pese plus que n'importe quel nombre de jaunes.
  cartons: [(l) => l.rouges, (l) => l.jaunes, aJoue, (l) => -l.matchs],
};

/** Du plus haut au plus bas ; a egalite parfaite, l'ordre alphabetique. */
export function trierSaison(lignes: readonly LigneSaison[], tri: Tri): LigneSaison[] {
  return [...lignes].sort((a, b) => {
    for (const cle of CLES[tri]) {
      const ecart = cle(b) - cle(a);
      if (ecart !== 0) return ecart;
    }
    return a.nom.localeCompare(b.nom, "fr") || a.prenom.localeCompare(b.prenom, "fr");
  });
}

export function totauxSaison(lignes: readonly LigneSaison[]) {
  return lignes.reduce(
    (t, l) => ({
      buts: t.buts + l.buts,
      assists: t.assists + l.assists,
      jaunes: t.jaunes + l.jaunes,
      rouges: t.rouges + l.rouges,
    }),
    { buts: 0, assists: 0, jaunes: 0, rouges: 0 },
  );
}
