import type { Payload } from "payload";

import { peutEditer } from "@/hub/droits";
import { listerMatchsSaison } from "@/hub/joueurs/donnees";
import type { ModuleKey } from "@/hub/modules";
import { annonceDepuisParametres } from "@/lib/annonceDeRetard";
import { coupDEnvoi } from "@/lib/fenetreDuMatch";
import { getMatchs } from "@/lib/getMatchs";
import { extraireSalle, getXbotgoLive } from "@/lib/getXbotgoLive";
import { configurerWebPush, envoyerAPersonne } from "./envoi";
import { fenetreDuJob } from "./regles";
import {
  directAVerifier,
  feuilleARappeler,
  heureDuMatin,
  messageDirect,
  messageFeuille,
  type Fenetre,
  type MessageClub,
} from "./regles-club";

/**
 * L'envoi des deux rappels du club (voir regles-club.ts), a la suite des
 * rappels du calendrier, dans le meme job.
 *
 * Le journal tient dans le magasin cle-valeur, une cle par match et par
 * rappel, comme le suivi des taches : rien a ajouter au schema de la base.
 */

export type BilanClub = { feuilles: number; directs: number; envoyes: number };

const cle = (quoi: "feuille" | "direct", matchId: number) => `hub:rappel:${quoi}:${matchId}`;

/** Reserve l'envoi : faux si ce rappel est deja parti pour ce match. */
async function reserver(payload: Payload, quoi: "feuille" | "direct", matchId: number): Promise<boolean> {
  if (await payload.kv.get(cle(quoi, matchId)).catch(() => null)) return false;
  await payload.kv.set(cle(quoi, matchId), { le: new Date().toISOString() });
  return true;
}

/** Ceux qui peuvent agir : l'edition du module, et les notifications actives. */
async function envoyerAuModule(payload: Payload, module: ModuleKey, message: MessageClub): Promise<number> {
  const { docs } = await payload.find({ collection: "users", limit: 200, depth: 0 });
  let envoyes = 0;
  for (const compte of docs) {
    const hub = (compte as { hub?: { push_enabled?: boolean } }).hub;
    if (hub?.push_enabled !== true || !peutEditer(compte, module)) continue;
    const r = await envoyerAPersonne(payload, Number(compte.id), message);
    if (r.envoyes > 0) envoyes++;
  }
  return envoyes;
}

async function rappelerLesFeuilles(payload: Payload, fenetre: Fenetre, bilan: BilanClub): Promise<void> {
  const reglages = await payload.findGlobal({ slug: "hub-settings", depth: 0 });
  const heureMatin = String(reglages?.morning_reminder_time ?? "09:00");
  if (!heureDuMatin(heureMatin, fenetre)) return;

  const { matchs } = await listerMatchsSaison();
  for (const match of matchs) {
    if (!feuilleARappeler(match, heureMatin, fenetre)) continue;
    if (!(await reserver(payload, "feuille", match.id))) continue;
    bilan.feuilles++;
    bilan.envoyes += await envoyerAuModule(payload, "players", messageFeuille(match));
  }
}

async function signalerLeDirectAbsent(payload: Payload, fenetre: Fenetre, bilan: BilanClub): Promise<void> {
  const matchs = await getMatchs();
  const proches = matchs
    .filter((m) => m.date && m.time)
    .map((m) => ({ match: m, debut: coupDEnvoi(m.date, m.time) }))
    // Avant de lire les reglages : la plupart des passages n'ont aucun match en vue.
    .filter(({ match, debut }) =>
      directAVerifier({ id: match.id, coupDEnvoi: debut, diffuse: match.homeIsClub || Boolean(match.liveLink), annonce: false }, fenetre),
    );
  if (proches.length === 0) return;

  const parametres = await payload.findGlobal({ slug: "settings" });
  const annonce = annonceDepuisParametres(parametres);
  for (const { match, debut } of proches) {
    const aVerifier = directAVerifier(
      { id: match.id, coupDEnvoi: debut, diffuse: true, annonce: annonce?.matchId === match.id },
      fenetre,
    );
    if (!aVerifier) continue;
    // La meme salle que le bandeau du site : le lien du match, sinon celle du club.
    const salle = match.liveLink ? extraireSalle(match.liveLink) : extraireSalle(parametres?.xbotgo_room ?? "");
    // Sans salle XbotGo (une diffusion ailleurs), rien a verifier d'ici.
    if (!salle || (await getXbotgoLive(salle))) continue;
    if (!(await reserver(payload, "direct", match.id))) continue;
    bilan.directs++;
    bilan.envoyes += await envoyerAuModule(
      payload,
      "live",
      messageDirect({ id: match.id, affiche: `${match.homeTeam} - ${match.awayTeam}`, heure: match.time }),
    );
  }
}

/** Les deux rappels, l'un apres l'autre : l'echec de l'un ne retient pas l'autre. */
export async function envoyerRappelsDuClub(payload: Payload, maintenant = new Date()): Promise<BilanClub> {
  const bilan: BilanClub = { feuilles: 0, directs: 0, envoyes: 0 };
  if (!configurerWebPush()) return bilan;
  const fenetre = fenetreDuJob(maintenant);
  for (const rappel of [rappelerLesFeuilles, signalerLeDirectAbsent]) {
    try {
      await rappel(payload, fenetre, bilan);
    } catch (erreur) {
      console.error("Hub : rappel du club echoue", erreur);
    }
  }
  return bilan;
}
