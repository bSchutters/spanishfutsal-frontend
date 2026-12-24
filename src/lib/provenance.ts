/**
 * D'ou le visiteur arrive, par grandes familles.
 *
 * Releve a la premiere page vue et garde le temps de l'onglet, parce que c'est
 * la seule occasion : une fois la navigation commencee, le referent devient le
 * site lui-meme et l'information est perdue.
 *
 * Seule la famille est conservee, jamais l'adresse complete de la page d'origine
 * qui peut designer un groupe prive ou une conversation. Rien la-dedans ne
 * permet de reconnaitre quelqu'un.
 */

export type Provenance =
  | "direct"
  | "facebook"
  | "instagram"
  | "recherche"
  | "autre"
  | "interne";

const CLE = "uda-provenance";
const CLE_CAMPAGNE = "uda-campagne";

const FAMILLES: [RegExp, Provenance][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|m\.facebook\.com)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [
    /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|ecosia\.org|qwant\.com|search\.brave\.com)$/,
    "recherche",
  ],
];

/**
 * Les navigateurs integres aux applications se nomment eux-memes. Ils arrivent
 * souvent sans referent : sans ce second indice, un clic depuis une story
 * Instagram passait pour un lien direct.
 */
function applicationDe(navigateur: string): Provenance | null {
  if (/\bInstagram\b/.test(navigateur)) return "instagram";
  if (/\bFB(AN|AV|_IAB)\b/.test(navigateur)) return "facebook";
  return null;
}

/** La famille d'une visite, d'apres son referent puis son navigateur. */
export function familleDeProvenance(
  referent: string,
  hoteDuSite: string,
  navigateur: string,
): Provenance {
  try {
    if (!referent) return applicationDe(navigateur) ?? "direct";

    const hote = new URL(referent).hostname.toLowerCase();
    if (hote === hoteDuSite) return "interne";

    for (const [motif, famille] of FAMILLES) {
      if (motif.test(hote)) return famille;
    }

    return applicationDe(navigateur) ?? "autre";
  } catch {
    return "direct";
  }
}

const lire = (): Provenance =>
  familleDeProvenance(
    document.referrer,
    location.hostname,
    navigator.userAgent,
  );

/**
 * Le lien precis qui a amene la visite : `?de=story`, ou l'etiquette
 * `utm_campaign` d'une publication. Un mot choisi par le club, jamais une
 * adresse.
 */
export function campagneDe(recherche: string): string | null {
  const parametres = new URLSearchParams(recherche);
  const brute = parametres.get("de") ?? parametres.get("utm_campaign") ?? "";
  const propre = brute.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return propre || null;
}

export function campagne(): string | null {
  try {
    return sessionStorage.getItem(CLE_CAMPAGNE);
  } catch {
    return null;
  }
}

/** A appeler une fois par page, le plus tot possible. */
export function noterLaProvenance(): void {
  try {
    // Le dernier lien suivi l'emporte : c'est lui qui a amene la personne.
    const lien = campagneDe(location.search);
    if (lien) sessionStorage.setItem(CLE_CAMPAGNE, lien);
  } catch {
    // Stockage refuse : la visite n'aura pas de lien connu.
  }

  try {
    if (sessionStorage.getItem(CLE)) return;

    const trouvee = lire();

    // Une navigation interne n'apprend rien : on attend la vraie premiere page.
    if (trouvee === "interne") return;

    sessionStorage.setItem(CLE, trouvee);
  } catch {
    // Stockage refuse : la provenance vaudra « direct », ce qui est le defaut
    // le plus honnete faute de mieux.
  }
}

export function provenance(): Provenance {
  try {
    return (sessionStorage.getItem(CLE) as Provenance) ?? "direct";
  } catch {
    return "direct";
  }
}
