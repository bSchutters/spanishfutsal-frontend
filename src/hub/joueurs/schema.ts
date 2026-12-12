import * as z from "zod/mini";

import { surLaFeuille, type Poste } from "@/lib/postes";

export { surLaFeuille, type Poste };

z.config({ jitless: true });

/**
 * Les regles pures du module Joueurs : la saisie d'une feuille de stats et
 * les conversions entre la feuille du Hub et les deux
 * tableaux de la collection Matchs (`field_players_stats`, `goalkeeper_stats`),
 * que le site public lit tels quels. Partage entre les formulaires, les
 * actions et les tests.
 */

const entier = (valeur: unknown): number => (typeof valeur === "number" && Number.isFinite(valeur) ? Math.max(0, Math.trunc(valeur)) : 0);

const identifiant = z.number().check(z.int(), z.positive());
const compteur = (max: number, quoi: string) =>
  z.number().check(z.int(), z.gte(0, `${quoi} : pas de valeur négative.`), z.lte(max, `${quoi} : ${max} au plus.`));

/** Une ligne de la feuille : un joueur qui a joue, et ce qu'il a fait. */
export const schemaLigneStats = z.object({
  joueurId: identifiant,
  buts: compteur(30, "Buts"),
  assists: compteur(30, "Assists"),
  jaunes: compteur(2, "Cartons jaunes"),
  rouges: compteur(1, "Cartons rouges"),
  cleanSheet: z.boolean(),
});

export type LigneStats = z.infer<typeof schemaLigneStats>;

export const schemaFeuilleStats = z.object({
  matchId: identifiant,
  lignes: z.array(schemaLigneStats).check(z.maxLength(40, "Trop de lignes.")),
  /** Les buts marques contre son camp par l'adversaire : au score, sans auteur chez nous. */
  csc: compteur(30, "Buts contre son camp"),
  /** Match gagne par forfait : les buts du score ne sont a personne. */
  forfait: z.boolean(),
  /** L'empreinte de la feuille telle qu'elle a ete ouverte (voir empreinteDeLaFeuille). */
  empreinte: z.optional(z.string()),
});

/** Ce que la feuille porte en plus des lignes : les buts sans auteur. */
export type SansAuteur = { csc: number; forfait: boolean };

/** Les buts sans auteur d'un match tel que la collection le stocke. */
export function sansAuteurDepuisMatch(match: Record<string, unknown>): SansAuteur {
  return { csc: entier(match.own_goals), forfait: match.forfait === true };
}

/**
 * Ce qui identifie une feuille enregistree. Elle part avec la saisie et
 * revient avec l'enregistrement : si elle ne correspond plus a ce qui est en
 * base, quelqu'un d'autre a enregistre entre-temps, et ecrire par-dessus
 * effacerait son travail sans prevenir. Seules les statistiques comptent : un
 * score mis a jour par l'import LFFS ne bloque personne.
 */
export function empreinteDeLaFeuille(lignes: readonly LigneStats[], sansAuteur: SansAuteur): string {
  const triees = [...lignes]
    .sort((a, b) => a.joueurId - b.joueurId)
    .map((l) => [l.joueurId, l.buts, l.assists, l.jaunes, l.rouges, l.cleanSheet ? 1 : 0]);
  return JSON.stringify([triees, sansAuteur.csc, sansAuteur.forfait ? 1 : 0]);
}

export type SaisieFeuilleStats = z.infer<typeof schemaFeuilleStats>;

/** Une ligne telle que la collection Matchs la stocke. */
export type LigneMatch = {
  joueur: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  clean_sheet?: boolean;
};

export type TableauxMatch = { field_players_stats: LigneMatch[]; goalkeeper_stats: LigneMatch[] };

/**
 * La feuille du Hub vers les deux tableaux de la collection : un gardien va
 * dans les stats gardiens avec sa clean sheet, un joueur de champ dans les
 * stats joueurs, sans. Un joueur inconnu ou hors feuille est ignore, et un
 * joueur ne figure qu'une fois. L'ordre suit celui de la feuille.
 */
export function versTableauxMatch(lignes: readonly LigneStats[], postes: ReadonlyMap<number, Poste | null>): TableauxMatch {
  const resultat: TableauxMatch = { field_players_stats: [], goalkeeper_stats: [] };
  const vus = new Set<number>();
  for (const ligne of lignes) {
    if (vus.has(ligne.joueurId) || !postes.has(ligne.joueurId)) continue;
    const poste = postes.get(ligne.joueurId) ?? "Joueur";
    if (!surLaFeuille(poste)) continue;
    vus.add(ligne.joueurId);
    const commun = { joueur: ligne.joueurId, goals: ligne.buts, assists: ligne.assists, yellow_cards: ligne.jaunes, red_cards: ligne.rouges };
    if (poste === "Gardien") resultat.goalkeeper_stats.push({ ...commun, clean_sheet: ligne.cleanSheet });
    else resultat.field_players_stats.push(commun);
  }
  return resultat;
}

type LigneBrute = {
  joueur?: unknown;
  goals?: unknown;
  assists?: unknown;
  yellow_cards?: unknown;
  red_cards?: unknown;
  clean_sheet?: unknown;
};

const idDeRelation = (relation: unknown): number | null => {
  const brut = typeof relation === "object" && relation !== null ? (relation as { id?: unknown }).id : relation;
  const id = Number(brut);
  return Number.isInteger(id) && id > 0 ? id : null;
};


/**
 * Les deux tableaux de la collection vers les lignes de la feuille, tels
 * qu'ils sont, relations peuplees ou non. Une ligne sans joueur est ignoree.
 */
export function depuisTableauxMatch(match: Record<string, unknown>): LigneStats[] {
  const lignes: LigneStats[] = [];
  const lire = (brut: unknown, gardien: boolean) => {
    if (!Array.isArray(brut)) return;
    for (const ligne of brut as LigneBrute[]) {
      const joueurId = idDeRelation(ligne.joueur);
      if (joueurId === null) continue;
      lignes.push({
        joueurId,
        buts: entier(ligne.goals),
        assists: entier(ligne.assists),
        jaunes: entier(ligne.yellow_cards),
        rouges: entier(ligne.red_cards),
        cleanSheet: gardien && ligne.clean_sheet === true,
      });
    }
  };
  lire(match.goalkeeper_stats, true);
  lire(match.field_players_stats, false);
  return lignes;
}

const SANS_AUTEUR_VIDE: SansAuteur = { csc: 0, forfait: false };

/** Le total des buts saisis, a comparer au score du club. */
export function butsSaisis(lignes: readonly Pick<LigneStats, "buts">[]): number {
  return lignes.reduce((total, ligne) => total + ligne.buts, 0);
}

/**
 * Le message quand la feuille et le score ne racontent pas la meme chose.
 * Rien tant que le score manque : un match futur n'a pas de score. Un ecart
 * n'empeche pas d'enregistrer. Les buts contre son camp de l'adversaire
 * comptent avec ceux de la feuille, et un forfait ne se compare pas : ses
 * buts ne sont a personne.
 */
export function ecartAvecLeScore(
  lignes: readonly Pick<LigneStats, "buts">[],
  butsClub: number | null,
  sansAuteur: SansAuteur = SANS_AUTEUR_VIDE,
): string | null {
  if (butsClub === null || sansAuteur.forfait) return null;
  const saisis = butsSaisis(lignes) + sansAuteur.csc;
  if (saisis === butsClub) return null;
  if (saisis < butsClub) {
    const manque = butsClub - saisis;
    return `Il manque ${manque} but${manque > 1 ? "s" : ""} par rapport au score (${butsClub}).`;
  }
  const trop = saisis - butsClub;
  return `${trop} but${trop > 1 ? "s" : ""} de trop par rapport au score (${butsClub}).`;
}

/**
 * Les buts du score qui n'ont pas encore d'auteur sur la feuille. Zero sans
 * score, et zero quand la feuille en compte autant ou plus.
 */
export function butsManquants(
  lignes: readonly Pick<LigneStats, "buts">[],
  butsClub: number | null,
  sansAuteur: SansAuteur = SANS_AUTEUR_VIDE,
): number {
  if (butsClub === null || sansAuteur.forfait) return 0;
  return Math.max(0, butsClub - butsSaisis(lignes) - sansAuteur.csc);
}

/** « Manque 1 but », « Manque 2 buts ». */
export function libelleButsManquants(manque: number): string {
  return `Manque ${manque} but${manque > 1 ? "s" : ""}`;
}

export type EtatSaisie = "a_saisir" | "a_completer" | "saisie" | "a_venir";

/**
 * Ou en est un match : a venir tant qu'il n'a pas de score, a saisir quand le
 * score est la sans aucune ligne, a completer quand la feuille est commencee
 * mais compte moins de buts que le score, saisi sinon. Un match sans score
 * mais deja passe reste « a venir » : le score arrive par l'import, la feuille
 * se remplit apres. Un forfait est saisi sans aucune ligne : personne n'a joue.
 */
export function etatSaisie(match: {
  score: string | null;
  nbLignes: number;
  butsManquants?: number;
  forfait?: boolean;
}): EtatSaisie {
  if (match.forfait) return "saisie";
  if (match.nbLignes > 0) return (match.butsManquants ?? 0) > 0 ? "a_completer" : "saisie";
  return match.score === null ? "a_venir" : "a_saisir";
}

export const LIBELLES_ETAT_SAISIE: Record<EtatSaisie, string> = {
  a_saisir: "À saisir",
  a_completer: "À compléter",
  saisie: "Saisie",
  a_venir: "À venir",
};

export const COULEURS_ETAT_SAISIE: Record<EtatSaisie, string> = {
  a_saisir: "#f2c14e",
  a_completer: "#f0965a",
  saisie: "#7bd389",
  a_venir: "#9fb3c9",
};

/** Les buts du club dans un score « 3 - 1 », selon le camp. Null sans score. */
export function butsDuClub(score: string | null, domicile: boolean): number | null {
  if (!score) return null;
  const lu = /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(score);
  if (!lu) return null;
  return Number(domicile ? lu[1] : lu[2]);
}

/**
 * Les numeros portes par plusieurs personnes de la liste. Rien n'empeche de
 * les enregistrer, c'est parfois voulu le temps d'une reattribution, mais la
 * liste les montre pour qu'ils ne passent pas inapercus.
 */
export function numerosEnDoublon(joueurs: readonly { numero: number | null }[]): Set<number> {
  const compte = new Map<number, number>();
  for (const j of joueurs) {
    if (j.numero === null) continue;
    compte.set(j.numero, (compte.get(j.numero) ?? 0) + 1);
  }
  return new Set([...compte].filter(([, fois]) => fois > 1).map(([n]) => n));
}

/**
 * Par numero, les sans numero en fin, et a egalite par nom : l'ordre de la
 * feuille de match. Ne modifie pas la liste recue.
 */
export function trierJoueurs<T extends { nom: string; prenom: string; numero: number | null }>(joueurs: readonly T[]): T[] {
  const rang = (n: number | null) => n ?? Number.MAX_SAFE_INTEGER;
  return [...joueurs].sort(
    (a, b) => rang(a.numero) - rang(b.numero) || `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, "fr"),
  );
}
