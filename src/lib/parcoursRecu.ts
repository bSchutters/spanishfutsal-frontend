import { NUMERO_VALIDE } from "./cookiesDeMesure";

/**
 * La lecture d'un parcours envoye par un navigateur.
 *
 * La route est publique : rien n'est cru sur parole, tout est borne. Sans base
 * ni reseau, pour se verifier a sec.
 */

export type Ouverture = { clic: string; image: string | null };

export type ParcoursRecu = {
  matchId: number;
  visiteur: string;
  durable: string | null;
  vuLe: string;
  ouvertures: Ouverture[];
  attente: number;
  pannes: number;
  retard: number | null;
  connexion: string | null;
  lien: string | null;
};

const OUVERTURES_MAX = 30;
const JOURNEE_MS = 6 * 60 * 60 * 1000;

function borne(valeur: unknown, max: number): number {
  const lue = Number(valeur);
  return Number.isFinite(lue) ? Math.min(max, Math.max(0, Math.round(lue))) : 0;
}

/**
 * Rend le parcours, ou null s'il ne veut rien dire.
 *
 * Les heures arrivent a l'horloge du visiteur, qui peut avancer ou retarder :
 * elles sont recalees sur la notre, d'apres l'heure a laquelle il dit envoyer.
 */
export function lireLeParcours(corps: unknown, maintenant: number): ParcoursRecu | null {
  const brut = (corps ?? {}) as Record<string, unknown>;
  const matchId = Number(brut.match);
  const visiteur = String(brut.visiteur ?? "");
  const envoye = Number(brut.envoye);

  if (!Number.isInteger(matchId) || !NUMERO_VALIDE.test(visiteur) || !Number.isFinite(envoye)) return null;

  const recaler = (valeur: unknown): string | null => {
    if (typeof valeur !== "number" || !Number.isFinite(valeur)) return null;
    const instant = valeur + maintenant - envoye;
    if (instant > maintenant + 1000 || instant < maintenant - JOURNEE_MS) return null;
    return new Date(instant).toISOString();
  };

  const vuLe = recaler(brut.vu);
  if (!vuLe) return null;

  const ouvertures = (Array.isArray(brut.ouvertures) ? brut.ouvertures : [])
    .slice(-OUVERTURES_MAX)
    .flatMap((o): Ouverture[] => {
      const clic = recaler(o?.clic);
      return clic ? [{ clic, image: recaler(o?.image) }] : [];
    });

  const durable = String(brut.durable ?? "");
  const lien = String(brut.lien ?? "");

  return {
    matchId,
    visiteur,
    durable: NUMERO_VALIDE.test(durable) ? durable : null,
    vuLe,
    ouvertures,
    attente: borne(brut.attente, 7200),
    pannes: borne(brut.pannes, 500),
    retard: typeof brut.retard === "number" ? borne(brut.retard, 600) : null,
    connexion: brut.connexion === "wifi" || brut.connexion === "cellular" ? brut.connexion : null,
    lien: /^[a-z0-9-]{1,40}$/.test(lien) ? lien : null,
  };
}
