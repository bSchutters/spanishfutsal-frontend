"use client";

import { useEffect } from "react";

import { renouvelerLaReponse } from "@/lib/identiteDurable";
import { noterLeBandeau, noterLOuverture } from "@/lib/parcours";
import { useLiveStore } from "@/store/useLiveStore";

/**
 * Note le chemin jusqu'au direct, sans rien afficher.
 *
 * Monte dans le gabarit a cote du bandeau : il s'abonne a l'etat partage plutot
 * que d'ajouter ces lignes aux deux endroits qui ouvrent le lecteur. Seul le
 * flux du club est suivi, comme pour le comptage : YouTube a ses propres
 * chiffres.
 */
export default function SuiviDuDirect() {
  useEffect(() => renouvelerLaReponse(), []);

  const matchId = useLiveStore((s) => (s.live?.hlsUrl ? (s.live.match?.id ?? null) : null));
  const lecteurOuvert = useLiveStore((s) => s.lecture?.mode === "hls");

  useEffect(() => {
    if (matchId !== null) noterLeBandeau(matchId);
  }, [matchId]);

  useEffect(() => {
    if (!lecteurOuvert) return;
    // Lu au moment du clic : une coupure du flux ne doit pas compter pour une
    // seconde ouverture.
    const match = useLiveStore.getState().live?.match?.id;
    if (typeof match === "number") noterLOuverture(match);
  }, [lecteurOuvert]);

  return null;
}
