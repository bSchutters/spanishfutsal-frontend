import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { parseCookies } from "payload";
import { cache } from "react";

import { getPayloadClient } from "@/lib/payload";
import { aAccesHub, estAdmin, niveauModule, type UtilisateurHub } from "./droits";
import type { ModuleKey, Niveau } from "./modules";

/**
 * La session du Hub, lue depuis le cookie Payload de la requete.
 *
 * Tout ce qui est prive dans le Hub passe par `exigerAccesHub` ou
 * `exigerModule` : une page, une action serveur, une route. Masquer un
 * bouton ne suffit jamais, la verification se fait ici, cote serveur.
 */

export type UtilisateurSession = UtilisateurHub & {
  email: string;
  first_name?: string | null;
  last_name?: string | null;
};

export type SessionHub = {
  user: UtilisateurSession;
  /** Expiration du jeton, en secondes depuis 1970, ou null si illisible. */
  exp: number | null;
};

/** La date d'expiration inscrite dans le jeton, sans en verifier la signature : Payload l'a deja fait. */
function expirationDuJeton(token: string | undefined): number | null {
  if (!token) return null;
  try {
    const [, charge] = token.split(".");
    const json = JSON.parse(Buffer.from(charge, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof json.exp === "number" ? json.exp : null;
  } catch {
    return null;
  }
}

/** L'identifiant de la session en cours, lu dans le jeton que Payload a deja verifie. */
export async function sessionEnCours(): Promise<string | null> {
  const payload = await getPayloadClient();
  const token = parseCookies(await headers()).get(`${payload.config.cookiePrefix}-token`);
  if (!token) return null;
  try {
    const json = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { sid?: unknown };
    return typeof json.sid === "string" ? json.sid : null;
  } catch {
    return null;
  }
}

/** Une seule lecture par requete, quel que soit le nombre de composants qui la demandent. */
export const lireSession = cache(async (): Promise<SessionHub | null> => {
  const entetes = await headers();
  const payload = await getPayloadClient();
  const { user } = await payload.auth({ headers: entetes });
  if (!user) return null;

  const token = parseCookies(entetes).get(`${payload.config.cookiePrefix}-token`);
  return { user: user as unknown as UtilisateurSession, exp: expirationDuJeton(token) };
});

/** Redirige vers la connexion sans session, ou sans acces au Hub. */
export async function exigerAccesHub(): Promise<SessionHub> {
  const session = await lireSession();
  if (!session || !aAccesHub(session.user)) redirect("/hub/connexion");
  return session;
}

/** Comme `exigerAccesHub`, puis exige un niveau sur un module. */
export async function exigerModule(module: ModuleKey, niveau: Niveau = "read"): Promise<SessionHub> {
  const session = await exigerAccesHub();
  const actuel = niveauModule(session.user, module);
  const suffisant = actuel === "edit" || (actuel === "read" && niveau === "read");
  if (!suffisant) redirect(`/hub?refus=${module}`);
  return session;
}

/** Comme `exigerAccesHub`, puis exige le role d'administrateur. */
export async function exigerAdmin(): Promise<SessionHub> {
  const session = await exigerAccesHub();
  if (!estAdmin(session.user)) redirect("/hub?refus=admin");
  return session;
}

/** Prenom et nom, sinon le debut de l'adresse e-mail, jamais l'adresse entiere. */
/**
 * Les premiers caracteres tels qu'on les lit. `texte[0]` coupe un emoji ou une
 * lettre accentuee composee en deux et donne un caractere invalide.
 */
function debut(texte: string, combien: number): string {
  const decoupe = new Intl.Segmenter("fr", { granularity: "grapheme" });
  return [...decoupe.segment(texte)].slice(0, combien).map((s) => s.segment).join("");
}

/** Les initiales d'une personne, ou les deux premieres lettres de son adresse. */
export function initiales({
  first_name,
  last_name,
  email,
}: Pick<UtilisateurSession, "email" | "first_name" | "last_name">): string {
  const prenom = first_name?.trim();
  const nom = last_name?.trim();
  if (prenom && nom) return `${debut(prenom, 1)}${debut(nom, 1)}`.toUpperCase();
  if (prenom) return debut(prenom, 2).toUpperCase();
  return debut(email, 2).toUpperCase();
}

/** Le prenom seul, sinon le debut de l'adresse : entre six ou sept personnes, Bryan ne veut que ca. */
export function nomAffiche(user: Pick<UtilisateurSession, "email" | "first_name" | "last_name">): string {
  return user.first_name?.trim() || user.email.split("@")[0];
}
