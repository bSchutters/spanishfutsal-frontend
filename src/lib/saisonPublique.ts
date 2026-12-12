import { unstable_cache } from "next/cache";

import { getPayloadClient } from "./payload";

/**
 * Les saisons que le site montre : l'active et les archivees, celles du
 * selecteur de saison. Une seule entree de cache pour toute la liste.
 */
const idsDesSaisonsPubliques = unstable_cache(
  async (): Promise<number[]> => {
    const payload = await getPayloadClient();
    const result = await payload.find({
      collection: "seasons",
      where: { or: [{ active: { equals: true } }, { archived: { equals: true } }] },
      limit: 100,
      depth: 0,
      select: {},
    });
    return result.docs.map((s) => s.id as number);
  },
  ["season-ids"],
  { tags: ["seasons"] },
);

/**
 * L'identifiant de saison recu dans une adresse, ou `null` s'il ne designe
 * aucune saison publique.
 *
 * Les routes par saison prenaient ce qu'on leur donnait : un identifiant
 * inconnu finissait en erreur 500, et « 1 », « 01 » ou « 1.0 » ouvraient chacun
 * leur entree de cache pour la meme saison. Ici seul un entier ecrit sans
 * fioriture passe, et il doit exister.
 */
export async function lireSaisonPublique(brut: string): Promise<number | null> {
  if (!/^[1-9]\d{0,8}$/.test(brut)) return null;

  const id = Number(brut);
  return (await idsDesSaisonsPubliques()).includes(id) ? id : null;
}
