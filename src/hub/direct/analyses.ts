import { cleDePersonne, finReelle, type Trace } from "@/lib/audienceCalculs";

/**
 * Les lectures croisees d'un direct : le chemin jusqu'a l'image, la mi-temps, la
 * fidelite. Sans base ni reseau, comme le reste des calculs d'audience : une
 * erreur ici donnerait un nombre plausible et faux.
 *
 * Tout se compte en personnes, avec la meme cle que le rapport.
 */

export type Parcours = {
  visiteur: string;
  durable?: string | null;
  ouvertures?: { clic: string; image: string | null }[] | null;
  attente?: number | null;
  pannes?: number | null;
  retard?: number | null;
  systeme?: string | null;
  navigateur?: string | null;
  connexion?: string | null;
  ville?: string | null;
  lien?: string | null;
};

function mediane(valeurs: number[]): number | null {
  if (!valeurs.length) return null;
  const triees = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);
  return triees.length % 2 ? triees[milieu] : (triees[milieu - 1] + triees[milieu]) / 2;
}

function grouper<T extends { visiteur: string; durable?: string | null }>(
  lignes: T[],
  cle: (ligne: T) => string,
): T[][] {
  const groupes = new Map<string, T[]>();
  for (const ligne of lignes) groupes.set(cle(ligne), [...(groupes.get(cle(ligne)) ?? []), ligne]);
  return [...groupes.values()];
}

export type ResumeDuParcours = {
  /** Ont vu le bandeau, ont clique, ont eu l'image. Chacun contient le suivant. */
  vus: number;
  clics: number;
  images: number;
  /** Secondes entre le clic et l'image, valeur du milieu. */
  delai: number | null;
  /** Secondes de coupure par spectateur, en moyenne. */
  attente: number;
  /** Spectateurs ayant subi au moins une coupure de dix secondes. */
  avecPanne: number;
  retard: number | null;
  /** Ceux qui ont accepte la mesure : la base des repartitions ci-dessous. */
  reconnus: number;
  systemes: Record<string, number>;
  navigateurs: Record<string, number>;
  /** Vide le plus souvent : seul Android le dit. */
  connexions: Record<string, number>;
  villes: Record<string, number>;
  liens: Record<string, number>;
  /** Les couples appareil et navigateur de ceux qui n'ont jamais eu l'image. */
  sansImage: Record<string, number>;
};

export function resumerLeParcours(lignes: Parcours[]): ResumeDuParcours | null {
  if (!lignes.length) return null;

  const gens = grouper(lignes, cleDePersonne(lignes));
  const ouvertures = (g: Parcours[]) => g.flatMap((p) => p.ouvertures ?? []);
  const aEuLImage = (g: Parcours[]) => ouvertures(g).some((o) => o.image);

  const spectateurs = gens.filter(aEuLImage);
  const reconnus = gens.filter((g) => g.some((p) => p.durable));

  const delais = lignes
    .flatMap((p) => p.ouvertures ?? [])
    .flatMap((o) => (o.image ? [(Date.parse(o.image) - Date.parse(o.clic)) / 1000] : []));

  const compter = (qui: Parcours[][], champ: keyof Parcours) => {
    const compte: Record<string, number> = {};
    for (const g of qui) {
      // Une personne, une valeur : la premiere connue.
      const valeur = g.map((p) => p[champ]).find(Boolean);
      if (typeof valeur === "string") compte[valeur] = (compte[valeur] ?? 0) + 1;
    }
    return compte;
  };

  const sansImage: Record<string, number> = {};
  for (const g of gens) {
    if (!ouvertures(g).length || aEuLImage(g)) continue;
    const connu = g.find((p) => p.systeme);
    const nom = connu ? `${connu.systeme}, ${connu.navigateur ?? "Autre"}` : "Appareil inconnu";
    sansImage[nom] = (sansImage[nom] ?? 0) + 1;
  }

  const somme = (g: Parcours[], champ: "attente" | "pannes") => g.reduce((t, p) => t + (p[champ] ?? 0), 0);

  return {
    vus: gens.length,
    clics: gens.filter((g) => ouvertures(g).length).length,
    images: spectateurs.length,
    delai: mediane(delais),
    attente: spectateurs.length
      ? spectateurs.reduce((t, g) => t + somme(g, "attente"), 0) / spectateurs.length
      : 0,
    avecPanne: spectateurs.filter((g) => somme(g, "pannes") > 0).length,
    retard: mediane(lignes.flatMap((p) => (typeof p.retard === "number" ? [p.retard] : []))),
    reconnus: reconnus.length,
    systemes: compter(reconnus, "systeme"),
    navigateurs: compter(reconnus, "navigateur"),
    connexions: compter(reconnus, "connexion"),
    villes: compter(reconnus, "ville"),
    liens: compter(reconnus, "lien"),
    sansImage,
  };
}

/** Etait la dans les cinq minutes qui precedent la mi-temps. */
const JUSTE_AVANT_MS = 5 * 60 * 1000;

export type BilanDeLaMiTemps = {
  avant: number;
  /** Parmi eux, ceux qui ont vu au moins un bout de la seconde periode. */
  restes: number;
  partis: number;
  /** Jamais vus avant la mi-temps. */
  nouveaux: number;
  /** Ont clique sur Regarder depuis la mi-temps sans jamais avoir l'image. */
  bloques: number;
};

export function bilanDeLaMiTemps(
  traces: Trace[],
  parcours: Parcours[],
  pause: number,
  reprise: number,
): BilanDeLaMiTemps | null {
  if (!(reprise > pause)) return null;

  const cle = cleDePersonne([...traces, ...parcours]);
  const avant = new Set<string>();
  const apres = new Set<string>();
  const dejaVus = new Set<string>();

  for (const trace of traces) {
    const debut = Date.parse(trace.debut);
    const fin = finReelle(trace);
    if (debut <= pause) dejaVus.add(cle(trace));
    if (debut <= pause && fin >= pause - JUSTE_AVANT_MS) avant.add(cle(trace));
    if (fin > reprise) apres.add(cle(trace));
  }

  const restes = [...avant].filter((p) => apres.has(p)).length;

  const bloques = grouper(parcours, cle).filter((g) => {
    const depuis = g.flatMap((p) => p.ouvertures ?? []).filter((o) => Date.parse(o.clic) >= pause);
    return depuis.length > 0 && depuis.every((o) => !o.image);
  }).length;

  return {
    avant: avant.size,
    restes,
    partis: avant.size - restes,
    nouveaux: [...apres].filter((p) => !dejaVus.has(p)).length,
    bloques,
  };
}

/** Une personne reconnue, presente a une diffusion. */
export type Presence = { durable: string; matchId: number };

export type Fidelite = {
  /** Personnes reconnues, toutes diffusions confondues. */
  reconnus: number;
  uneFois: number;
  deuxFois: number;
  troisFoisEtPlus: number;
  /** Venus au moins deux fois, mais absents des trois dernieres diffusions. */
  perdus: number;
  /** Pour chaque diffusion, combien venaient pour la premiere fois ou non. */
  parDiffusion: Map<number, { nouveaux: number; habitues: number }>;
};

const DERNIERES = 3;

/** `ordre` : les diffusions, de la plus ancienne a la plus recente. */
export function mesurerLaFidelite(presences: Presence[], ordre: number[]): Fidelite {
  const rangs = new Map(ordre.map((matchId, rang) => [matchId, rang]));
  const gens = new Map<string, Set<number>>();

  for (const { durable, matchId } of presences) {
    const rang = rangs.get(matchId);
    if (rang === undefined) continue;
    gens.set(durable, (gens.get(durable) ?? new Set()).add(rang));
  }

  const parDiffusion = new Map(ordre.map((matchId) => [matchId, { nouveaux: 0, habitues: 0 }]));
  let uneFois = 0;
  let deuxFois = 0;
  let troisFoisEtPlus = 0;
  let perdus = 0;

  for (const vus of gens.values()) {
    const premier = Math.min(...vus);
    if (vus.size === 1) uneFois += 1;
    else if (vus.size === 2) deuxFois += 1;
    else troisFoisEtPlus += 1;

    if (vus.size >= 2 && Math.max(...vus) < ordre.length - DERNIERES) perdus += 1;

    for (const rang of vus) {
      const ligne = parDiffusion.get(ordre[rang]);
      if (ligne) ligne[rang === premier ? "nouveaux" : "habitues"] += 1;
    }
  }

  return { reconnus: gens.size, uneFois, deuxFois, troisFoisEtPlus, perdus, parDiffusion };
}
