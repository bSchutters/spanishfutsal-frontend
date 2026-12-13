import * as z from "zod/mini";

// `zod/mini` et non `zod` : meme moteur, mais une API en fonctions que le
// bundler peut elaguer. La version classique embarquait ses methodes et ses
// traductions, 106 Ko compresses sur la page contact pour cinq champs.
//
// Zod teste au chargement s'il peut compiler ses validateurs avec
// `Function("")`. La politique de securite du site interdit eval : l'essai
// echoue en silence, mais Chrome enregistre une violation CSP a chaque visite.
// Sans JIT, rien ne change pour ce formulaire, et la violation disparait.
z.config({ jitless: true });

/** Les sujets proposes par le formulaire, seuls acceptes par le serveur. */
export const SUJETS = [
  "Sponsoring",
  "Partenariat",
  "Sportif",
  "Nous rejoindre en tant que joueur",
  "Rejoindre le staff",
  "Autre",
] as const;

const estUnSujet = (valeur: string) => (SUJETS as readonly string[]).includes(valeur);

/** Longueur maximale du message, affichee par le compteur du formulaire. */
export const LONGUEUR_MESSAGE = 1500;

// Chaque champ est debarrasse de ses espaces de bord avant d'etre juge : une
// espace apres l'adresse, glissee par le clavier du telephone, la faisait
// refuser. Un prenom ou un nom d'une lettre existe : le minimum est a 1.
export const formSchema = z.object({
  firstName: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, "Indiquez votre prénom"),
      z.maxLength(50, "Votre prénom ne doit pas dépasser 50 caractères"),
    ),
  lastName: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, "Indiquez votre nom"),
      z.maxLength(50, "Votre nom ne doit pas dépasser 50 caractères"),
    ),
  email: z.pipe(
    z.string().check(z.trim()),
    z.email("Veuillez entrer une adresse email valide"),
  ),
  topic: z.string().check(z.refine(estUnSujet, "Veuillez sélectionner un sujet")),
  message: z
    .string()
    .check(
      z.trim(),
      z.minLength(10, "Votre message doit contenir au moins 10 caractères"),
      z.maxLength(LONGUEUR_MESSAGE, `Votre message ne doit pas dépasser ${LONGUEUR_MESSAGE} caractères`),
    ),
});

/** Les valeurs du formulaire, une fois validees. */
export type FormValues = z.infer<typeof formSchema>;
