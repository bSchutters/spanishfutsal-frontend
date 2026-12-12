import type { Payload } from "payload";

/**
 * Le dernier passage de chaque tache automatique.
 *
 * Les rappels, la synchro des matchs et l'import LFFS sont lances de
 * l'exterieur, par un service de cron que rien dans le depot ne montre. Quand
 * il s'arrete, rien ne casse : les rappels ne partent simplement plus, et
 * personne ne le sait avant de l'avoir attendu en vain. Chaque tache note
 * donc ici son passage, et la page Membres le montre aux administrateurs.
 *
 * Une cle par tache dans le magasin cle-valeur de Payload, donc en base : la
 * note survit aux fonctions Vercel qui s'eteignent entre deux requetes.
 */

export const TACHES = {
  rappels: {
    libelle: "Rappels",
    rythme: "toutes les 5 minutes",
    /** Au-dela, la tache est en retard. */
    toleranceMs: 20 * 60 * 1000,
  },
  "synchro-matchs": {
    libelle: "Synchro des matchs",
    rythme: "une fois par jour",
    toleranceMs: 26 * 60 * 60 * 1000,
  },
  import: {
    libelle: "Import LFFS",
    rythme: "une fois par jour",
    toleranceMs: 26 * 60 * 60 * 1000,
  },
} as const;

export type NomDeTache = keyof typeof TACHES;

export type Passage = {
  /** L'instant du passage, en ISO. */
  le: string;
  reussi: boolean;
};

export type EtatDeTache = "a_l_heure" | "en_retard" | "en_echec" | "jamais";

const cle = (nom: NomDeTache) => `hub:tache:${nom}`;

/**
 * Note le passage d'une tache. Un echec d'ecriture ne doit jamais faire
 * echouer la tache elle-meme : il est consigne et oublie.
 */
export async function noterPassage(payload: Payload, nom: NomDeTache, reussi: boolean): Promise<void> {
  try {
    await payload.kv.set(cle(nom), { le: new Date().toISOString(), reussi } satisfies Passage);
  } catch (erreur) {
    console.error(`Hub : passage de la tache ${nom} non note`, erreur);
  }
}

export async function lirePassages(payload: Payload): Promise<Record<NomDeTache, Passage | null>> {
  const noms = Object.keys(TACHES) as NomDeTache[];
  const lus = await Promise.all(noms.map((nom) => payload.kv.get<Passage>(cle(nom)).catch(() => null)));
  return Object.fromEntries(noms.map((nom, i) => [nom, lus[i] ?? null])) as Record<NomDeTache, Passage | null>;
}

/** Ou en est une tache, d'apres son dernier passage. */
export function etatDeTache(nom: NomDeTache, passage: Passage | null, maintenant: number): EtatDeTache {
  if (!passage) return "jamais";
  const le = Date.parse(passage.le);
  if (Number.isNaN(le)) return "jamais";
  if (maintenant - le > TACHES[nom].toleranceMs) return "en_retard";
  return passage.reussi ? "a_l_heure" : "en_echec";
}

export type TacheSuivie = { nom: NomDeTache; passage: Passage | null; etat: EtatDeTache };

/** Chaque tache avec son dernier passage et son etat a l'instant de la lecture. */
export async function suivreLesTaches(payload: Payload): Promise<TacheSuivie[]> {
  const passages = await lirePassages(payload);
  const maintenant = Date.now();
  return (Object.keys(TACHES) as NomDeTache[]).map((nom) => ({
    nom,
    passage: passages[nom],
    etat: etatDeTache(nom, passages[nom], maintenant),
  }));
}

export const LIBELLES_ETAT_TACHE: Record<EtatDeTache, string> = {
  a_l_heure: "À l'heure",
  en_retard: "En retard",
  en_echec: "En échec",
  jamais: "Jamais passée",
};

export const COULEURS_ETAT_TACHE: Record<EtatDeTache, string> = {
  a_l_heure: "#7bd389",
  en_retard: "#f0965a",
  en_echec: "#f0965a",
  jamais: "#9fb3c9",
};
