/**
 * L'identifiant du temps d'un onglet, tire au hasard. Partage par le comptage
 * des presences et par le parcours, pour que les deux parlent de la meme visite.
 */

const CLE = "uda-visiteur";

/** Un identifiant de session, cree au besoin. */
export function identifiant(): string | null {
  try {
    const existant = sessionStorage.getItem(CLE);
    if (existant) return existant;

    // Deux mots de base 36 : assez large pour qu'une collision entre deux
    // spectateurs d'un meme match soit hors de portee.
    const neuf = `${Math.random().toString(36).slice(2, 12)}${Math.random()
      .toString(36)
      .slice(2, 8)}`.replace(/[^a-z0-9]/g, "");

    sessionStorage.setItem(CLE, neuf);
    return neuf;
  } catch {
    // Navigation privee stricte, ou stockage refuse : on ne compte pas cette
    // personne plutot que de la compter a neuf a chaque battement.
    return null;
  }
}
