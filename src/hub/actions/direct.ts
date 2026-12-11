"use server";

import { revalidatePath } from "next/cache";

import type { Resultat } from "@/hub/actions/evenements";
import { rencontreAAnnoncer } from "@/hub/direct/annonce";
import { exigerModule } from "@/hub/session";
import { ecrireLAnnonce } from "@/lib/annonceDeRetard";
import { GENRES_ANNONCE, MESSAGE_ANNONCE_MAX, type AnnonceDeRetard, type GenreAnnonce } from "@/lib/attenteDuDirect";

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

  revalidatePath("/hub/direct/retard");
  return { ok: true, donnees: annonce };
}

export async function retirerLAnnonce(): Promise<Resultat> {
  await exigerModule("live", "edit");

  try {
    await ecrireLAnnonce(null);
  } catch {
    return { ok: false, erreur: "L'annonce n'a pas pu être retirée." };
  }

  revalidatePath("/hub/direct/retard");
  return { ok: true };
}
