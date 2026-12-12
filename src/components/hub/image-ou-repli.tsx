"use client";

import { useState, type ComponentProps, type ReactNode } from "react";

/**
 * Une image qui laisse la place a son repli quand elle n'arrive pas : un
 * fichier supprime du stockage montrait l'icone d'image cassee du navigateur
 * au lieu du maillot ou de la silhouette prevus pour « pas de photo ».
 */
export default function ImageOuRepli({
  src,
  repli,
  alt = "",
  ...props
}: Omit<ComponentProps<"img">, "src" | "onError"> & { src: string; repli: ReactNode }) {
  // L'adresse en echec plutot qu'un booleen : une autre image repart de zero.
  const [enEchec, setEnEchec] = useState<string | null>(null);
  if (enEchec === src) return <>{repli}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} src={src} alt={alt} onError={() => setEnEchec(src)} />;
}
