import type { Payload } from "payload";

type SessionStockee = { id?: unknown };

/**
 * Ferme les sessions d'un compte, sauf celle dont on donne l'identifiant.
 * Payload ne le fait pas quand le mot de passe change : un appareil vole ou
 * un mot de passe devine gardait son acces sept jours de plus.
 */
export async function fermerSessions(payload: Payload, userId: number | string, garder: string | null = null): Promise<void> {
  const compte = (await payload.db.findOne({
    collection: "users",
    where: { id: { equals: userId } },
  })) as { sessions?: SessionStockee[] } | null;
  if (!compte) return;
  const sessions = Array.isArray(compte.sessions) ? compte.sessions : [];
  const gardees = garder ? sessions.filter((s) => s.id === garder) : [];
  if (gardees.length === sessions.length) return;
  await payload.db.updateOne({ collection: "users", id: userId, data: { sessions: gardees }, returning: false } as never);
}
