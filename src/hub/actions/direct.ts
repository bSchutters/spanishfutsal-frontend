"use server";

import { revalidatePath } from "next/cache";

import type { Resultat } from "@/hub/actions/evenements";
import { rencontreAAnnoncer } from "@/hub/direct/annonce";
import { exigerModule } from "@/hub/session";
import { ecrireLAnnonce } from "@/lib/annonceDeRetard";
import { MESSAGE_ANNONCE_MAX, type AnnonceDeRetard } from "@/lib/attenteDuDirect";

/**
 * L'annonce de retard du direct, posee et retiree depuis le Hub.
 *
 * Il faut l'edition sur le module Direct. L'annonce ne s'attache qu'a la
 * rencontre en cours ou a la prochaine, relue ici : le navigateur ne choisit
 * pas le match, il dit seulement lequel il avait sous les yeux.
 */

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function annoncerLeRetard(saisie: unknown): Promise<Resultat<AnnonceDeRetard>> {
  await exigerModule("live", "edit");

  const { matchId, heure, message } = (saisie ?? {}) as Record<string, unknown>;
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

  const annonce: AnnonceDeRetard = { matchId: rencontre.id, heure: heureLue || null, message: messageLu || null };

  try {
    await ecrireLAnnonce(annonce);
  } catch {
    return { ok: false, erreur: "L'annonce n'a pas pu être enregistrée." };
  }

  revalidatePath("/hub/direct");
  return { ok: true, donnees: annonce };
}

export async function retirerLAnnonce(): Promise<Resultat> {
  await exigerModule("live", "edit");

  try {
    await ecrireLAnnonce(null);
  } catch {
    return { ok: false, erreur: "L'annonce n'a pas pu être retirée." };
  }

  revalidatePath("/hub/direct");
  return { ok: true };
}
