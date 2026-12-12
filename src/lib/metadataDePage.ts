import type { Metadata } from "next";

import { OG_IMAGE, SITE_URL } from "./site";

/**
 * Les metadonnees d'une page du site, a partir de son titre, de sa description
 * et de son chemin.
 *
 * Un bloc `openGraph` declare par une page remplace celui du gabarit en entier,
 * il ne le complete pas. Chaque page recopiait donc titre, description, adresse
 * et image, et perdait au passage ce qu'elle oubliait : le nom du site, la
 * langue, le type, et la carte Twitter restait celle de l'accueil. Tout est
 * pose ici une fois.
 */
export function metadataDePage({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  /** Le chemin de la page, « /contact ». */
  path: string;
}): Metadata {
  const url = `${SITE_URL}${path}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      images: [OG_IMAGE],
      siteName: "UD Asturiana",
      type: "website",
      locale: "fr_BE",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE],
    },
    alternates: { canonical: url },
  };
}
