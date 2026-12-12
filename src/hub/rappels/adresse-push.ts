/**
 * Les services push des navigateurs. Le serveur envoie une requete a
 * l'adresse qu'un appareil declare : sans cette liste, un membre pouvait lui
 * faire appeler l'hote de son choix.
 */
const HOTES_PUSH = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  ".push.services.mozilla.com",
  ".notify.windows.com",
  ".push.apple.com",
];

/** Vrai pour une adresse https d'un service push connu. */
export function estAdressePush(adresse: unknown): boolean {
  if (typeof adresse !== "string" || adresse.length > 2000) return false;
  let url: URL;
  try {
    url = new URL(adresse);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  const hote = url.hostname.toLowerCase();
  return HOTES_PUSH.some((h) => (h.startsWith(".") ? hote.endsWith(h) : hote === h));
}
