/**
 * Le message a montrer quand une ecriture echoue, en francais.
 *
 * Les actions du Hub renvoyaient le message brut de l'erreur : une phrase en
 * anglais de Payload (« The following field is invalid »), voire une requete
 * SQL entiere quand la base refuse. Ici, seuls les messages ecrits pour etre
 * lus passent tels quels : ceux que nos regles levent expres, en francais.
 * Tout le reste est traduit ou remplace, et le detail part dans les journaux.
 */

type ErreurDeChamp = { label?: unknown; path?: unknown; message?: unknown };

const texte = (valeur: unknown): string => (typeof valeur === "string" ? valeur.trim() : "");

/** Une phrase par defaut de Payload, en anglais, qui ne dit rien a personne. */
const ANGLAIS = /^(this |the |value |please |you |invalid |not |something )/i;

function champsInvalides(erreur: object): string | null {
  const donnees = "data" in erreur ? (erreur.data as { errors?: unknown } | null) : null;
  const liste = Array.isArray(donnees?.errors) ? (donnees.errors as ErreurDeChamp[]) : [];
  if (liste.length === 0) return null;

  const premier = liste[0];
  const message = texte(premier.message);
  // Une regle de validation ecrite pour le Hub parle deja francais.
  if (message && !ANGLAIS.test(message)) return message;

  const nom = texte(premier.label) || texte(premier.path);
  return nom ? `Le champ « ${nom} » n'est pas valide.` : "Un champ n'est pas valide.";
}

export function messageDErreur(erreur: unknown, parDefaut = "L'enregistrement a échoué."): string {
  if (!erreur || typeof erreur !== "object") return parDefaut;

  const nom = "name" in erreur ? texte(erreur.name) : "";
  const statut = "status" in erreur && typeof erreur.status === "number" ? erreur.status : null;
  const message = "message" in erreur ? texte(erreur.message) : "";

  if (nom === "ValidationError") return champsInvalides(erreur) ?? "Un champ n'est pas valide.";
  if (nom === "Forbidden" || statut === 403) {
    return message && !ANGLAIS.test(message) ? message : "Vous n'avez pas le droit de faire cela.";
  }
  if (nom === "NotFound" || statut === 404) return "Cet élément n'existe plus, ou ne vous est pas ouvert.";

  // Une erreur levee expres par nos regles (APIError, Error) porte un message
  // ecrit pour etre lu. Le reste vient de la base ou d'une bibliotheque.
  if ((nom === "APIError" || nom === "Error") && message && !ANGLAIS.test(message)) return message;

  console.error("Ecriture refusee dans le Hub :", erreur);
  return parDefaut;
}
