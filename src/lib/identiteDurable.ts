/**
 * L'identite qui survit a la fermeture du navigateur.
 *
 * Elle sert a une seule chose : savoir combien de spectateurs reviennent d'un
 * match a l'autre. C'est la seule mesure que le comptage anonyme ne peut pas
 * donner, puisque celui-ci oublie tout a la fermeture de l'onglet.
 *
 * Rien n'est ecrit avant que la personne n'ait accepte dans le bandeau. Si elle
 * refuse, seul son refus est retenu, pour ne pas lui reposer la question a
 * chaque page, et aucun numero n'est cree.
 *
 * Rien n'est ecrit avant que la personne n'ait repondu au bandeau. C'est le point
 * qui compte : un identifiant qui survit a la session est un suivi, et un suivi
 * se decide avant, pas apres. Tant que le bandeau n'est pas ferme, le site
 * compte comme il l'a toujours fait, en anonyme et le temps d'un onglet.
 *
 * Le numero lui-meme est tire au hasard. Il ne contient ni nom, ni adresse, ni
 * rien qui vienne de l'appareil : deux personnes ne peuvent pas le partager, et
 * personne ne peut remonter de lui a quelqu'un.
 */

import {
  COOKIE_REPONSE,
  COOKIE_VISITEUR,
  lireUnCookie,
  NUMERO_VALIDE,
} from "./cookiesDeMesure";

/**
 * Exportee : le gabarit pose un script qui lit cette cle avant le premier
 * rendu, pour masquer le bandeau chez ceux qui l'ont deja ferme.
 */
export const CLE_ACCORD = "uda-mesure-lue";
const CLE_IDENTITE = "uda-visiteur-durable";
const CLE_RENOUVELEE = "uda-mesure-renouvelee";

/** Deux mots de base 36, assez larges pour ne jamais se rencontrer. */
function tirerUnNumero(): string {
  return `${Math.random().toString(36).slice(2, 12)}${Math.random()
    .toString(36)
    .slice(2, 8)}`.replace(/[^a-z0-9]/g, "");
}

/**
 * Les abonnes au changement d'accord.
 *
 * Le stockage du navigateur est une source exterieure a React : on s'y abonne
 * plutot que de le lire dans un effet, faute de quoi le premier rendu affiche
 * une chose et le second une autre.
 */
let ecouteurs: (() => void)[] = [];

export function souscrireALAccord(rappel: () => void): () => void {
  ecouteurs = [...ecouteurs, rappel];
  return () => {
    ecouteurs = ecouteurs.filter((autre) => autre !== rappel);
  };
}

function prevenirLesAbonnes(): void {
  for (const rappel of ecouteurs) rappel();
}

/**
 * Lit une valeur dans le stockage du navigateur, sinon dans le cookie pose par
 * le serveur. Safari vide le premier au bout de sept jours sans visite, le
 * second reste (voir cookiesDeMesure.ts).
 */
function lire(cle: string, cookie: string): string | null {
  try {
    const locale = localStorage.getItem(cle);
    if (locale) return locale;
  } catch {
    // Stockage refuse : le cookie peut encore repondre.
  }

  try {
    return lireUnCookie(document.cookie, cookie);
  } catch {
    return null;
  }
}

const reponse = () => lire(CLE_ACCORD, COOKIE_REPONSE);

/** La personne a-t-elle accepte la mesure sur cet appareil ? */
export function accordDonne(): boolean {
  return reponse() === "oui";
}

/**
 * La personne a-t-elle repondu, par oui ou par non ? C'est ce qui masque le
 * bandeau. Le script du gabarit lit les deux memes valeurs avant le premier
 * rendu (voir app/(app)/layout.tsx).
 */
export function reponseDonnee(): boolean {
  const donnee = reponse();
  return donnee === "oui" || donnee === "non";
}

/** Ecrit dans le stockage du navigateur, sans se plaindre s'il est refuse. */
function retenir(accord: "oui" | "non", numero: string | null): void {
  try {
    localStorage.setItem(CLE_ACCORD, accord);
    if (numero) localStorage.setItem(CLE_IDENTITE, numero);
    else localStorage.removeItem(CLE_IDENTITE);
  } catch {
    // Le cookie prend le relais.
  }
}

/** Demande au serveur de poser les memes valeurs en cookie. */
function confierAuServeur(accord: "oui" | "non", numero: string | null): void {
  fetch("/api/mesure", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reponse: accord, numero }),
    keepalive: true,
  }).catch(() => {
    // Hors ligne : la prochaine visite recommencera.
  });
}

/**
 * Retient le refus et efface le numero s'il existait : refuser apres avoir
 * accepte retire donc l'accord. Le site compte alors en anonyme, le temps d'un
 * onglet, comme avant toute reponse.
 */
export function refuserLAccord(): void {
  retenir("non", null);
  // Tout de suite, sans attendre le serveur.
  document.cookie = `${COOKIE_VISITEUR}=; path=/; max-age=0`;
  confierAuServeur("non", null);
  prevenirLesAbonnes();
}

/** Retient l'accord et cree l'identite, dans cet ordre et pas avant. */
export function donnerLAccord(): void {
  const numero = numeroConnu() ?? tirerUnNumero();
  retenir("oui", numero);
  confierAuServeur("oui", numero);
  prevenirLesAbonnes();
}

function numeroConnu(): string | null {
  const numero = lire(CLE_IDENTITE, COOKIE_VISITEUR);
  return numero && NUMERO_VALIDE.test(numero) ? numero : null;
}

/**
 * Renouvelle la reponse deja donnee, une fois par onglet.
 *
 * Remet en place ce que Safari a efface, repousse l'expiration du cookie, et le
 * pose chez ceux qui avaient repondu avant qu'il n'existe. Ne fait rien tant que
 * la personne n'a pas repondu.
 */
export function renouvelerLaReponse(): void {
  try {
    if (sessionStorage.getItem(CLE_RENOUVELEE)) return;
    sessionStorage.setItem(CLE_RENOUVELEE, "1");
  } catch {
    // Sans stockage de session, on renouvelle a chaque page : sans consequence.
  }

  if (accordDonne()) {
    const numero = numeroConnu() ?? tirerUnNumero();
    retenir("oui", numero);
    confierAuServeur("oui", numero);
  } else if (reponseDonnee()) {
    confierAuServeur("non", null);
  }
}

/** L'identite durable, ou null tant que la personne n'a pas accepte. */
export function identiteDurable(): string | null {
  return accordDonne() ? numeroConnu() : null;
}
