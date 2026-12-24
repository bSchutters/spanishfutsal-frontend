/**
 * Les deux cookies de la mesure d'audience, partages par le navigateur, qui les
 * lit, et par la route `/api/mesure`, qui les pose.
 *
 * Pourquoi un cookie pose par le serveur alors que le navigateur a son propre
 * stockage : Safari efface au bout de sept jours sans visite tout ce qu'un
 * script a ecrit, stockage local compris. Entre deux matchs espaces de deux
 * semaines, un habitue sur iPhone redevenait donc un inconnu. Un cookie pose
 * par le serveur du site echappe a cette regle.
 */

/** « oui » quand le bandeau a ete lu, « non » apres un refus. */
export const COOKIE_REPONSE = "uda-mesure";
/** Le numero tire au hasard, absent apres un refus. */
export const COOKIE_VISITEUR = "uda-visiteur-durable";

/** Treize mois, renouveles a chaque visite. */
export const DUREE_COOKIE_S = 390 * 24 * 60 * 60;

/** Un numero tire au hasard par le navigateur, et rien d'autre. */
export const NUMERO_VALIDE = /^[a-z0-9]{8,64}$/;

/** La valeur d'un cookie dans un en-tete `Cookie` ou `document.cookie`. */
export function lireUnCookie(entete: string, nom: string): string | null {
  for (const morceau of entete.split(";")) {
    const [cle, ...reste] = morceau.trim().split("=");
    if (cle === nom) return reste.join("=") || null;
  }

  return null;
}
