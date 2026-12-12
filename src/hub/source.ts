/**
 * La frontiere entre la base et le Hub.
 *
 * Ce que la base rend n'est pas type : un document est un sac de champs, et
 * chaque module du Hub le convertit en son propre type (JoueurFiche, Article,
 * Commande, Membre) en lisant chaque champ avec prudence. Ces types-la sont
 * ceux du Hub, ecrits a la main, et ne doivent rien a Payload.
 *
 * Le seul endroit ou l'on affirme « ceci est un document » est ici. Sept
 * modules redeclaraient le meme type et transtypaient chacun de leur cote,
 * une trentaine de fois. Le jour ou le Hub quitte Payload, c'est ce fichier
 * et les fonctions de lecture qui changent, pas les conversions.
 */

/** Un document tel que la base le rend : un identifiant, et des champs a verifier un par un. */
export type DocBrut = Record<string, unknown> & { id: number | string };

/** Les documents d'une lecture. */
export function lesDocs(docs: readonly unknown[]): DocBrut[] {
  return docs as DocBrut[];
}

/** Le premier document d'une lecture, ou undefined si elle est vide. */
export function premierDoc(docs: readonly unknown[]): DocBrut | undefined {
  return docs[0] as DocBrut | undefined;
}

/** Un document seul : une relation deja chargee, une ligne, le retour d'une ecriture. */
export function unDoc(valeur: unknown): DocBrut {
  return valeur as DocBrut;
}

/** Un tableau imbrique dans un document (variantes, lignes de commande) ; vide s'il n'y en a pas. */
export function sousDocs(valeur: unknown): DocBrut[] {
  return Array.isArray(valeur) ? (valeur as DocBrut[]) : [];
}
