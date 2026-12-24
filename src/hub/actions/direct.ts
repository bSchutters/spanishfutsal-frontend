"use server";

import { revalidatePath } from "next/cache";

import type { Resultat } from "@/hub/actions/evenements";
import { rencontreAAnnoncer } from "@/hub/direct/annonce";
import { estUnique, GENRES_MOMENT, type GenreMoment, type Moment } from "@/hub/direct/moments";
import { exigerModule } from "@/hub/session";
import { ecrireLAnnonce } from "@/lib/annonceDeRetard";
import { GENRES_ANNONCE, MESSAGE_ANNONCE_MAX, type AnnonceDeRetard, type GenreAnnonce } from "@/lib/attenteDuDirect";
import { coupDEnvoi } from "@/lib/fenetreDuMatch";
import { getPayloadClient } from "@/lib/payload";

/**
 * L'annonce du direct (le live arrive, match incertain, match annule), posee
 * et retiree depuis le Hub, page Retard.
 *
 * Il faut l'edition sur le module Direct. L'annonce ne s'attache qu'a la
 * rencontre en cours ou a la prochaine, relue ici : le navigateur ne choisit
 * pas le match, il dit seulement lequel il avait sous les yeux.
 */

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function annoncerLeRetard(saisie: unknown): Promise<Resultat<AnnonceDeRetard>> {
  await exigerModule("live", "edit");

  const { matchId, heure, message, genre } = (saisie ?? {}) as Record<string, unknown>;
  if (!GENRES_ANNONCE.includes(genre as GenreAnnonce)) return { ok: false, erreur: "Choisissez ce que le bandeau annonce." };
  const genreLu = genre as GenreAnnonce;
  const heureLue = typeof heure === "string" ? heure.trim() : "";
  const messageLu = typeof message === "string" ? message.trim() : "";

  if (heureLue && !HEURE.test(heureLue)) return { ok: false, erreur: "L'heure s'écrit comme 22:15." };
  if (messageLu.length > MESSAGE_ANNONCE_MAX) {
    return { ok: false, erreur: `Le message tient en ${MESSAGE_ANNONCE_MAX} caractères au plus.` };
  }

  const rencontre = await rencontreAAnnoncer();
  if (!rencontre || rencontre.id !== matchId) {
    return { ok: false, erreur: "Cette rencontre n'est plus la prochaine. Rechargez la page." };
  }

  const annonce: AnnonceDeRetard = {
    genre: genreLu,
    matchId: rencontre.id,
    // L'heure n'a de sens que pour un live qui arrive.
    heure: genreLu === "arrive" ? heureLue || null : null,
    message: messageLu || null,
  };

  try {
    await ecrireLAnnonce(annonce);
  } catch {
    return { ok: false, erreur: "L'annonce n'a pas pu être enregistrée." };
  }

  revalidatePath("/hub/retard");
  return { ok: true, donnees: annonce };
}

export async function retirerLAnnonce(): Promise<Resultat> {
  await exigerModule("live", "edit");

  try {
    await ecrireLAnnonce(null);
  } catch {
    return { ok: false, erreur: "L'annonce n'a pas pu être retirée." };
  }

  revalidatePath("/hub/retard");
  return { ok: true };
}

// Un match et ses arrets de jeu : au-dela, l'heure saisie est une erreur.
const MATCH_AVANT_MS = 30 * 60 * 1000;
const MATCH_APRES_MS = 3 * 60 * 60 * 1000;

/**
 * Note un moment du match : maintenant, ou a l'heure donnee pour completer
 * apres coup. L'heure se lit le soir du match, passage de minuit compris.
 */
export async function noterUnMoment(saisie: unknown): Promise<Resultat<Moment>> {
  await exigerModule("live", "edit");

  const { matchId, genre, heure } = (saisie ?? {}) as Record<string, unknown>;
  if (!GENRES_MOMENT.includes(genre as GenreMoment) || !Number.isInteger(matchId)) {
    return { ok: false, erreur: "Choisissez le moment à noter." };
  }
  const genreLu = genre as GenreMoment;
  const heureLue = typeof heure === "string" ? heure.trim() : "";
  if (heureLue && !HEURE.test(heureLue)) return { ok: false, erreur: "L'heure s'écrit comme 22:15." };

  const payload = await getPayloadClient();
  const match = await payload.findByID({
    collection: "matches",
    id: matchId as number,
    depth: 0,
    disableErrors: true,
    overrideAccess: true,
  });
  const debut = match?.date && match.time ? coupDEnvoi(match.date, match.time) : NaN;
  if (!match?.date || Number.isNaN(debut)) return { ok: false, erreur: "Ce match n'a pas d'heure de coup d'envoi." };

  let instant = Date.now();
  if (heureLue) {
    instant = coupDEnvoi(match.date, heureLue);
    if (instant < debut - MATCH_AVANT_MS) instant += 24 * 60 * 60 * 1000;
  }
  if (instant < debut - MATCH_AVANT_MS || instant > debut + MATCH_APRES_MS) {
    return { ok: false, erreur: "Cette heure est en dehors du match." };
  }

  const data = { match: match.id, genre: genreLu, instant: new Date(instant).toISOString() };

  try {
    const { docs } = estUnique(genreLu)
      ? await payload.find({
          collection: "live-moments",
          where: { and: [{ match: { equals: match.id } }, { genre: { equals: genreLu } }] },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
      : { docs: [] };

    const fiche = docs[0]
      ? await payload.update({ collection: "live-moments", id: docs[0].id, data, overrideAccess: true })
      : await payload.create({ collection: "live-moments", data, overrideAccess: true });

    revalidatePath("/hub/direct", "layout");
    return { ok: true, donnees: { id: fiche.id as number, genre: genreLu, instant: data.instant } };
  } catch {
    return { ok: false, erreur: "Le moment n'a pas pu être enregistré." };
  }
}

export async function retirerUnMoment(id: unknown): Promise<Resultat> {
  await exigerModule("live", "edit");
  if (!Number.isInteger(id)) return { ok: false, erreur: "Moment inconnu." };

  try {
    const payload = await getPayloadClient();
    await payload.delete({ collection: "live-moments", id: id as number, overrideAccess: true });
  } catch {
    return { ok: false, erreur: "Le moment n'a pas pu être retiré." };
  }

  revalidatePath("/hub/direct", "layout");
  return { ok: true };
}
