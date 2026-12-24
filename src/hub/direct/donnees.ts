import type { Trace } from "@/lib/audienceCalculs";
import { autourDuMatch, coupDEnvoi } from "@/lib/fenetreDuMatch";
import { getMatchs } from "@/lib/getMatchs";
import { getPayloadClient } from "@/lib/payload";
import { mesurerLaFidelite, type Fidelite, type Parcours } from "./analyses";
import type { Moment } from "./moments";
import type { DetailDiffusion, Diffusion } from "./schema";

export { evolution, precedente } from "./schema";
export type { DetailDiffusion, Diffusion };

/**
 * La lecture du module Direct : les rapports d'audience des diffusions.
 *
 * Rien ne s'y ecrit. Les chiffres sont produits par le site lui-meme a la fin
 * de chaque diffusion, dans la collection `live-reports` ; le Hub ne fait que
 * les relire. Le droit d'acceder au module est verifie par la page, la lecture
 * se fait ensuite en systeme, cette collection ne portant pas de regle par
 * personne.
 */

type FicheBrute = {
  id: number;
  match?: number | { id: number } | null;
  affiche?: string | null;
  debut?: string | null;
  fin?: string | null;
  uniques?: number | null;
  pointe?: number | null;
  duree_moyenne?: number | null;
  part_mobile?: number | null;
  courbe?: unknown;
  details?: unknown;
};

function nombre(valeur: unknown): number {
  return typeof valeur === "number" && Number.isFinite(valeur) ? valeur : 0;
}

function convertir(fiche: FicheBrute): Diffusion {
  const match = fiche.match;

  return {
    id: fiche.id,
    matchId: typeof match === "object" && match ? match.id : (match ?? null),
    affiche: fiche.affiche ?? "Diffusion",
    debut: fiche.debut ?? null,
    fin: fiche.fin ?? null,
    uniques: nombre(fiche.uniques),
    pointe: nombre(fiche.pointe),
    dureeMoyenne: nombre(fiche.duree_moyenne),
    partMobile: nombre(fiche.part_mobile),
    courbe: Array.isArray(fiche.courbe) ? (fiche.courbe as number[]) : [],
    detail: (fiche.details as DetailDiffusion) ?? {},
  };
}

/**
 * Les diffusions, de la plus recente a la plus ancienne.
 *
 * Le match d'essai est ecarte : son rapport existe pour eprouver la chaine de
 * bout en bout, il n'a rien a faire dans l'audience du club. Un rapport dont la
 * rencontre a disparu passe, faute de savoir ce qu'il etait.
 */
export async function listerLesDiffusions(combien = 200): Promise<Diffusion[]> {
  const payload = await getPayloadClient();

  const { docs } = await payload.find({
    collection: "live-reports",
    where: { "match.essai": { not_equals: true } },
    sort: "-debut",
    limit: combien,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });

  return (docs as unknown as FicheBrute[]).map(convertir);
}

/**
 * Ce qu'il faut pour analyser une diffusion au-dela de son rapport. Dans la meme
 * fenetre que lui : les essais de l'apres-midi n'y comptent pas.
 */
export async function lireLaSoiree(matchId: number) {
  const payload = await getPayloadClient();
  const commun = {
    where: { match: { equals: matchId } },
    pagination: false,
    limit: 5000,
    depth: 0,
    overrideAccess: true,
  } as const;

  const [traces, parcours, moments, match] = await Promise.all([
    payload.find({ collection: "live-audience", ...commun }),
    payload.find({ collection: "live-parcours", ...commun }),
    listerLesMoments(matchId),
    payload.findByID({ collection: "matches", id: matchId, depth: 0, disableErrors: true, overrideAccess: true }),
  ]);

  const debut = match?.date && match.time ? coupDEnvoi(match.date, match.time) : NaN;

  return {
    traces: (traces.docs as unknown as Trace[]).filter((t) => autourDuMatch(debut, t.debut)),
    parcours: (parcours.docs as unknown as (Parcours & { vu_le: string })[]).filter((p) =>
      autourDuMatch(debut, p.vu_le),
    ),
    moments,
    coupDEnvoi: Number.isNaN(debut) ? null : new Date(debut).toISOString(),
  };
}

/** Les moments notes pour un match, dans l'ordre. */
export async function listerLesMoments(matchId: number): Promise<Moment[]> {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "live-moments",
    where: { match: { equals: matchId } },
    sort: "instant",
    pagination: false,
    limit: 200,
    depth: 0,
    overrideAccess: true,
  });

  return docs.map(({ id, genre, instant }) => ({ id, genre, instant }) as Moment);
}

/** La fidelite de ceux qu'un numero permet de reconnaitre, sur ces diffusions. */
export async function lireLaFidelite(diffusions: Diffusion[]): Promise<Fidelite> {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "live-audience",
    where: { durable: { exists: true } },
    select: { durable: true, match: true, debut: true },
    pagination: false,
    limit: 50_000,
    depth: 0,
    overrideAccess: true,
  });

  const envois = new Map((await getMatchs()).map((m) => [m.id, coupDEnvoi(m.date ?? "", m.time ?? "")]));
  const presences = (docs as unknown as { durable: string; match: number; debut: string }[])
    .filter(({ match, debut }) => autourDuMatch(envois.get(match) ?? NaN, debut))
    .map(({ durable, match }) => ({ durable, matchId: match }));

  // La liste arrive de la plus recente a la plus ancienne.
  const ordre = diffusions.flatMap((d) => (d.matchId === null ? [] : [d.matchId])).reverse();
  return mesurerLaFidelite(presences, ordre);
}
