import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

/**
 * Politique de securite du contenu. `'unsafe-inline'` sur les scripts est
 * inevitable ici : Next diffuse la charge utile des composants serveur dans
 * des balises <script> en ligne. La contourner demanderait un nonce, donc un
 * middleware, donc le rendu dynamique de toutes les pages, alors que les
 * vingt-trois sont aujourd'hui statiques. Le reste de la politique est ferme,
 * et `frame-ancestors`, `base-uri`, `form-action` et `object-src` couvrent des
 * attaques que l'echappement de React ne couvre pas.
 */
// En developpement, Next enveloppe chaque module dans un `eval` pour le
// rechargement a chaud. Sans cette permission, l'hydratation echoue des la
// premiere page : le compte a rebours reste fige, les menus ne s'ouvrent plus.
// La production, elle, ne compile aucun `eval`.
const EN_DEV = process.env.NODE_ENV !== "production";

// Une construction de production essayee depuis un telephone, en http sur le
// reseau local : sans ce reglage, la directive ci-dessous convertirait la
// feuille de style et les scripts vers un https qui n existe pas, et la page
// arriverait toute nue. Voir aussi le cookie de session dans Users.ts. A ne
// jamais poser sur Vercel.
const ESSAI_HTTP_RESEAU_LOCAL = process.env.ESSAI_HTTP_RESEAU_LOCAL === "1";

// Le flux public qui tient lieu de diffusion pendant un essai du direct
// (`/api/salle-essai?flux=1`). La meme valeur par defaut que src/lib/fluxDEssai.ts,
// recopiee ici : ce fichier se charge avant tout le reste et n'importe rien du
// site. En developpement seulement, comme l'essai lui-meme.
const ORIGINE_FLUX_ESSAI = new URL(
  process.env.FLUX_ESSAI || "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
).origin;

const CSP_PUBLIC = [
  "default-src 'self'",
  // youtube.com sert le script de l'API IFrame, qui permet de masquer les
  // commandes natives du lecteur et de piloter la lecture depuis les notres.
  // C'est une ouverture plus large que `frame-src` : ce script s'execute dans
  // notre origine, la ou un cadre reste isole.
  //
  // stats.sbryan.be sert le script d'Umami, les statistiques de visites (voir
  // le gabarit app/(app)/layout.tsx). Il figure aussi dans `connect-src`, ou
  // le script envoie chaque page vue.
  `script-src 'self' 'unsafe-inline' https://www.youtube.com https://stats.sbryan.be${EN_DEV ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // i.ytimg.com sert les images du lecteur une fois qu'il tourne. La vignette
  // de la facade, elle, passe par le proxy d'images du site : aucune requete
  // ne part chez Google avant que le visiteur ne lance la diffusion.
  //
  // Vercel Blob sert directement les medias du site (voir payload.config.ts).
  // Les pages publiques les recoivent par /_next/image, donc depuis 'self',
  // mais le Hub affiche les photos des joueurs et du Pack telles quelles.
  "img-src 'self' data: blob: https://i.ytimg.com https://*.public.blob.vercel-storage.com",
  "font-src 'self'",
  // Le lecteur HLS telecharge les segments depuis le diffuseur du club et les
  // assemble en memoire, d'ou `connect-src` pour les requetes et
  // `media-src blob:` pour la source ainsi construite.
  //
  // Le domaine est ouvert au caractere generique, et non a un hote precis :
  // ils en exploitent au moins trois, un par role et par region, et un
  // basculement de leur cote refuserait le flux sans aucun message. Le
  // caractere generique ne couvre qu'un niveau, les sous-domaines de
  // sous-domaines resteraient refuses.
  `connect-src 'self' https://*.xbotgo.net https://stats.sbryan.be${EN_DEV ? ` ${ORIGINE_FLUX_ESSAI}` : ""}`,
  `media-src 'self' blob: https://*.xbotgo.net${EN_DEV ? ` ${ORIGINE_FLUX_ESSAI}` : ""}`,
  // hls.js decode les segments dans un worker pour laisser le fil principal
  // libre. Sans cette ligne, `script-src` sert de repli, le worker est refuse,
  // et le decodage retombe sur le fil principal : tenable sur un ordinateur,
  // hachant sur un telephone.
  "worker-src 'self' blob:",
  // Seule ouverture de la politique : le lecteur du match en direct. Le
  // domaine sans cookie de YouTube, et lui seul, peut donc etre place dans un
  // cadre. Rien n'y est charge tant que le visiteur n'a pas clique.
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  // Convertit toute requete http en https. Indispensable en production, nuisible
  // en developpement : le navigateur exempte `localhost`, qu'il tient pour sure,
  // mais pas une adresse du reseau local. Depuis un telephone branche sur
  // http://192.168.x.x, il convertissait donc la feuille de style et le
  // JavaScript vers un https qui n'existe pas, et le site arrivait tout nu.
  ...(EN_DEV || ESSAI_HTTP_RESEAU_LOCAL ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// L'admin Payload embarque son propre editeur et ses propres travailleurs :
// lui imposer la politique publique le casserait. On garde ce qui l'empeche
// d'etre affiche dans le cadre d'un autre site, le reste passe.
const CSP_ADMIN = "frame-ancestors 'self'";

const ENTETES_COMMUNS = [
  // Empeche le navigateur de deviner un type MIME et d'executer en script
  // un fichier servi comme autre chose.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // N'envoie l'adresse complete de la page qu'aux pages du meme site.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Le site ne demande ni camera, ni micro, ni position : on le declare.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Toutes les pages sauf l'admin.
        source: "/((?!admin).*)",
        headers: [
          ...ENTETES_COMMUNS,
          { key: "Content-Security-Policy", value: CSP_PUBLIC },
          // Redondant avec `frame-ancestors` pour les navigateurs recents, mais il
          // reste la seule protection comprise par les tres anciens. Il ne coute rien.
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/admin/:chemin*",
        headers: [
          ...ENTETES_COMMUNS,
          { key: "Content-Security-Policy", value: CSP_ADMIN },
        ],
      },
      // L'espace prive du club et ses flux n'ont rien a faire dans un moteur
      // de recherche. robots.txt les exclut deja, cet en-tete vaut aussi pour
      // les pages atteintes par un lien.
      ...["/hub", "/hub/:chemin*", "/abonnement/:chemin*", "/pack/:chemin*", "/api/hub/:chemin*"].map(
        (source) => ({
          source,
          headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
        }),
      ),
    ];
  },
  devIndicators: false,
  images: {
    // Liste par defaut de Next, plus 2560 et 3072. Entre 2048 et 3840 il n y
    // avait aucun palier : un portable de 1039 px en densite 2 demande 2078 px
    // et se voyait servir la variante 3840. Les deux bannieres plein ecran
    // (accueil et /a-propos) sont concernees, elles pesaient 291 Ko.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3072, 3840],
    // Duree de vie d'une image transformee dans le cache de Vercel : la plus
    // grande de cette valeur et du Cache-Control de l'image d'origine. Les
    // medias de Vercel Blob arrivent avec `s-maxage=300`, la duree retenue
    // etait donc le defaut de Next 16, 4 heures. Passe ce delai, la visite
    // suivante relance la transformation, comptee comme une nouvelle. Une
    // vingtaine de photos et de logos, a plusieurs tailles, retransformes
    // jusqu'a six fois par jour : le quota du plan Hobby (5 000 par mois) a ete
    // epuise le 03/12/2026, et les tailles absentes du cache repondaient 402,
    // le visiteur voyait le texte alternatif a la place de la photo.
    //
    // 31 jours, la valeur que conseille Vercel : chaque variante n'est plus
    // transformee qu'une fois par mois. Contrepartie : un fichier remplace sans
    // changer d'adresse peut garder son ancienne version jusqu'a 31 jours.
    // Payload donne une nouvelle adresse a chaque envoi (suffixe -1, -2 quand
    // le nom existe deja), le cas ne se presente donc qu'en touchant au Blob a
    // la main.
    minimumCacheTTL: 2678400,
    // Depuis Next 16, toute image locale doit correspondre a un motif declare
    // ici, et une query string est refusee sauf mention explicite. Les fichiers
    // de public/ n'en ont jamais. `/api/media/file/**` ne sert plus qu'en
    // l'absence de jeton Vercel Blob : Payload stocke alors les medias sur le
    // disque et les sert lui-meme. Avec le jeton, ils arrivent par le motif
    // distant `*.public.blob.vercel-storage.com` plus bas.
    localPatterns: [
      { pathname: "/assets/**", search: "" },
      { pathname: "/api/media/file/**" },
    ],
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "https",
        hostname: "strapi.sbryan.studio",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      {
        // Vignettes des diffusions. Elles passent par le proxy d'images plutot
        // que d'etre chargees directement : la page n'appelle ainsi aucun
        // serveur de Google avant que le visiteur ne lance le lecteur.
        protocol: "https",
        hostname: "i.ytimg.com",
      },
    ],
  },
};

const configAvecPayload = withPayload(nextConfig);

/**
 * `withPayload` ajoute sur toutes les routes `Accept-CH`, `Critical-CH` et
 * `Vary: Sec-CH-Prefers-Color-Scheme`, pour que l'admin connaisse le theme du
 * navigateur des la premiere requete. `Critical-CH` a un prix : quand l'indice
 * manque, Chrome annule la requete et la refait avec, ce qui apparait comme une
 * redirection 307 vers la meme page et coute un aller-retour a chaque premiere
 * visite, sur toutes les pages, mesure a 600 a 770 ms par Lighthouse. Les pages
 * publiques sont statiques : elles ne peuvent rien faire de cet indice, et le
 * `Vary` fragmente en plus leur cache CDN par theme. On garde ces en-tetes
 * pour l'admin seul.
 */
const entetesDePayload = configAvecPayload.headers;

configAvecPayload.headers = async () => {
  const regles = entetesDePayload ? await entetesDePayload() : [];
  return regles.map((regle) =>
    regle.headers.some((entete) => entete.key === "Critical-CH")
      ? { ...regle, source: "/admin/:chemin*" }
      : regle,
  );
};

export default configAvecPayload;
