import { genreDepuis, type AnnonceDeRetard } from "./attenteDuDirect";
import { getPayloadClient } from "./payload";

/**
 * L'annonce du direct, gardee dans quatre champs des parametres.
 *
 * Elle s'ecrit depuis le Hub et se lit dans la route du direct. Une seule
 * annonce a la fois, attachee a une rencontre : elle ne peut pas deborder sur
 * le match suivant si personne ne pense a la retirer.
 */

type Parametres = {
  live_delay_match?: number | null;
  live_delay_time?: string | null;
  live_delay_message?: string | null;
  live_delay_kind?: string | null;
} | null;

/** L'annonce lue dans les parametres deja charges, ou null s'il n'y en a pas. */
export function annonceDepuisParametres(parametres: unknown): AnnonceDeRetard | null {
  const p = parametres as Parametres;
  if (!p?.live_delay_match) return null;

  return {
    genre: genreDepuis(p.live_delay_kind),
    matchId: p.live_delay_match,
    heure: p.live_delay_time || null,
    message: p.live_delay_message || null,
  };
}

export async function lireLAnnonce(): Promise<AnnonceDeRetard | null> {
  const payload = await getPayloadClient();
  return annonceDepuisParametres(await payload.findGlobal({ slug: "settings" }));
}

/** Pose l'annonce, ou la retire avec `null`. */
export async function ecrireLAnnonce(annonce: AnnonceDeRetard | null): Promise<void> {
  const payload = await getPayloadClient();
  await payload.updateGlobal({
    slug: "settings",
    data: {
      live_delay_match: annonce?.matchId ?? null,
      live_delay_time: annonce?.heure ?? null,
      live_delay_message: annonce?.message ?? null,
      live_delay_kind: annonce ? (annonce.genre ?? "arrive") : null,
    } as never,
  });
}
