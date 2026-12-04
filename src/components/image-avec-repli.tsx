"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * L'Image de Next, avec un repli : si la version optimisee n'arrive pas, le
 * navigateur charge le fichier d'origine.
 *
 * Le plan Hobby de Vercel transforme 5 000 images par mois. Au-dela, toute
 * variante absente du cache repond 402 (OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED)
 * et le visiteur voyait le texte alternatif a la place de la photo, jusqu'a ce
 * que le quota se libere (constate le 03/12/2026). Le repli ne coute rien quand
 * tout va bien : les variantes en cache restent servies optimisees, seules
 * celles qui echouent passent par l'original, plus lourd (jusqu'a 900 Ko pour
 * les anciennes photos PNG des joueurs).
 *
 * Une erreur survenue avant l'hydratation n'est pas perdue : quand `onError`
 * est fourni, Next reaffecte `src` une fois l'image montee pour la provoquer a
 * nouveau (next/dist/client/image-component.js).
 *
 * Si l'original echoue lui aussi, on s'arrete la : Next affiche le texte
 * alternatif, comme avant.
 */
export default function ImageAvecRepli({ alt, onError, ...props }: ImageProps) {
  // L'image dont la version optimisee a echoue, comparee a `src` plutot qu'un
  // simple booleen : si le composant recoit une autre image, elle repart
  // optimisee.
  const [srcEnEchec, setSrcEnEchec] = useState<ImageProps["src"] | null>(null);
  const repli = srcEnEchec !== null && srcEnEchec === props.src;

  return (
    <Image
      {...props}
      alt={alt}
      unoptimized={props.unoptimized || repli}
      onError={(evenement) => {
        if (!repli && !props.unoptimized) setSrcEnEchec(props.src);
        onError?.(evenement);
      }}
    />
  );
}
