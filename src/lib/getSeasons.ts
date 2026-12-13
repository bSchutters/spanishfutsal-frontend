import { unstable_cache } from "next/cache";

import { getPayloadClient } from "./payload";

/** Une saison telle que le selecteur de saison la montre. */
export type SaisonPublique = {
  id: number;
  name: string;
  /** « P4G (25-26) » : la serie, puis la saison en abrege. */
  label: string;
  active: boolean;
  archived: boolean;
};

async function lireLesSaisons(): Promise<SaisonPublique[]> {
  const payload = await getPayloadClient();

  const result = await payload.find({
    collection: "seasons",
    where: {
      or: [{ active: { equals: true } }, { archived: { equals: true } }],
    },
    sort: "-start_date",
    limit: 100,
  });

  return result.docs.map((s) => {
    const shortName = s.name ? s.name.replace(/^20(\d{2})-20(\d{2})$/, "$1-$2") : s.name;
    const label = s.serie_name ? `${s.serie_name} (${shortName})` : shortName || s.name;

    return {
      id: s.id as number,
      name: s.name,
      label,
      active: Boolean(s.active),
      archived: Boolean(s.archived),
    };
  });
}

/**
 * Les saisons du selecteur : l'active et les archivees. Lues par la route
 * publique et par les pages elles-memes, qui les joignent au HTML : le
 * selecteur est la des le premier affichage au lieu d'arriver apres coup et
 * de pousser ce qui l'entoure.
 */
export const getSeasons = unstable_cache(lireLesSaisons, ["seasons"], {
  tags: ["seasons"],
});
