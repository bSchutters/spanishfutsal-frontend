import { headers } from "next/headers";
import type { Payload } from "payload";

/**
 * Une limite de debit sans serveur dedie : le compteur vit dans le magasin
 * cle-valeur de Payload, donc en base, ce qui survit aux fonctions Vercel qui
 * s'eteignent entre deux requetes. Une fenetre fixe suffit ici : il s'agit de
 * ralentir quelqu'un qui essaie des mots de passe, pas de lisser un trafic.
 *
 * Deux requetes simultanees peuvent compter pour une. C'est accepte.
 */

type Compteur = { n: number; fin: number };

export type Limite = { max: number; fenetreMs: number };

export const LIMITE_CONNEXION: Limite = { max: 10, fenetreMs: 15 * 60 * 1000 };

export async function verifierLimite(
  payload: Payload,
  cle: string,
  { max, fenetreMs }: Limite,
): Promise<{ ok: boolean; restant: number }> {
  const maintenant = Date.now();
  const compteur = await payload.kv.get<Compteur>(cle);

  if (!compteur || compteur.fin <= maintenant) {
    await payload.kv.set(cle, { n: 1, fin: maintenant + fenetreMs });
    return { ok: true, restant: max - 1 };
  }

  if (compteur.n >= max) return { ok: false, restant: 0 };

  await payload.kv.set(cle, { n: compteur.n + 1, fin: compteur.fin });
  return { ok: true, restant: max - compteur.n - 1 };
}

/**
 * La limite est-elle deja atteinte pour `cle` ? Une simple lecture, rien
 * n'est compte : pour ne compter que les echecs, verifierLimite vient apres,
 * sur l'echec seulement.
 */
export async function limiteAtteinte(payload: Payload, cle: string, { max }: Limite): Promise<boolean> {
  const compteur = await payload.kv.get<Compteur>(cle);
  return !!compteur && compteur.fin > Date.now() && compteur.n >= max;
}

/**
 * L'adresse du visiteur. D'abord les en-tetes que seule la plateforme ecrit ;
 * `x-forwarded-for`, que le client peut remplir lui-meme derriere un autre
 * mandataire, ne sert que de repli.
 */
export async function adresseIp(): Promise<string> {
  const entetes = await headers();
  const sure = entetes.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || entetes.get("x-real-ip")?.trim();
  const adresse = sure || entetes.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
  // Une adresse IP, rien d'autre : cette valeur devient une cle en base.
  return /^[0-9a-fA-F:.]{2,45}$/.test(adresse) ? adresse : "inconnue";
}
