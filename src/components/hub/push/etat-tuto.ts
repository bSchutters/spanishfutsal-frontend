/**
 * Le tuto d'installation est-il range sur cet appareil ? Un seul reglage,
 * garde dans le navigateur, partage par la carte de la barre laterale,
 * l'encart de l'accueil et le bouton du profil qui le fait revenir.
 */

const CLE = "hub.installation.plusTard";
const abonnes = new Set<() => void>();
let masque: boolean | null = null;

export function lireTutoMasque(): boolean {
  if (masque === null) {
    try {
      masque = localStorage.getItem(CLE) === "1";
    } catch {
      masque = false;
    }
  }
  return masque;
}

/** Cote serveur, rien ne s'affiche : le tuto n'apparait qu'une fois le navigateur interroge. */
export const tutoMasqueServeur = () => true;

export function abonnerTutoMasque(callback: () => void): () => void {
  abonnes.add(callback);
  return () => {
    abonnes.delete(callback);
  };
}

function regler(valeur: boolean) {
  masque = valeur;
  try {
    if (valeur) localStorage.setItem(CLE, "1");
    else localStorage.removeItem(CLE);
  } catch {
    // Stockage refuse : le choix ne tient que jusqu'au rechargement.
  }
  abonnes.forEach((cb) => cb());
}

export const masquerTuto = () => regler(true);
export const reafficherTuto = () => regler(false);
