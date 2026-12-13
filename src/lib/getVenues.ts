import type { Payload } from "payload";

/** L'adresse d'une salle, prete a afficher : une ligne pour la rue, une pour la ville. */
export type VenueAddress = {
  street: string;
  city: string;
};

/**
 * Les adresses des salles, indexees par leur identifiant LFFS, celui que
 * portent les matchs (`venue_id`).
 *
 * Lues en base, cote serveur. Elles venaient d'un fichier fige embarque dans le
 * navigateur (80 Ko, 408 salles) : une salle ajoutee ou corrigee
 * dans l'admin n'y arrivait jamais, et une salle absente du fichier ouvrait une
 * notification vide.
 *
 * Seules les salles demandees sont lues, et seulement leurs champs d'adresse.
 */
export async function adressesDesSalles(
  payload: Payload,
  lffsIds: (number | null | undefined)[],
): Promise<Map<number, VenueAddress>> {
  const ids = [...new Set(lffsIds.filter((id): id is number => typeof id === "number"))];
  if (ids.length === 0) return new Map();

  const result = await payload.find({
    collection: "venues",
    where: { lffs_id: { in: ids } },
    limit: ids.length,
    depth: 0,
    select: { lffs_id: true, street: true, street2: true, zip: true, city: true },
  });

  const adresses = new Map<number, VenueAddress>();
  for (const salle of result.docs) {
    const street = [salle.street, salle.street2].filter(Boolean).join(" ").trim();
    const city = [salle.zip, salle.city].filter(Boolean).join(" ").trim();
    // Une fiche sans rue ni ville ne donne rien a afficher : autant ne pas
    // proposer le bouton.
    if (typeof salle.lffs_id === "number" && (street || city)) {
      adresses.set(salle.lffs_id, { street, city });
    }
  }
  return adresses;
}
