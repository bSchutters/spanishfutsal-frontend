"use client";

import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import {
  accordDonne,
  donnerLAccord,
  refuserLAccord,
  reponseDonnee,
  souscrireALAccord,
} from "@/lib/identiteDurable";

/**
 * Le choix fait dans le bandeau, visible et modifiable a tout moment : une
 * question posee une seule fois doit pouvoir etre reprise. Affiche sur la page
 * /confidentialite.
 */
export default function ChoixMesure() {
  // Le serveur ne connait pas la reponse : il rend « pas encore de choix », et
  // le navigateur corrige des qu'il a lu son stockage.
  const etat = useSyncExternalStore(
    souscrireALAccord,
    () => (accordDonne() ? "oui" : reponseDonnee() ? "non" : "aucun"),
    () => "aucun",
  );

  const phrase =
    etat === "oui"
      ? "Vous avez accepté."
      : etat === "non"
        ? "Vous avez refusé."
        : "Vous n'avez pas encore choisi.";

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-spanish-bg-dark p-4 sm:flex-row sm:items-center sm:justify-between">
      <p aria-live="polite" className="text-base">
        {phrase}
      </p>
      <div className="flex shrink-0 gap-2">
        <Button
          type="button"
          variant="spanishGold"
          size="sm"
          onClick={refuserLAccord}
          disabled={etat === "non"}
        >
          Refuser
        </Button>
        <Button
          type="button"
          variant="spanishGold"
          size="sm"
          onClick={donnerLAccord}
          disabled={etat === "oui"}
        >
          Accepter
        </Button>
      </div>
    </div>
  );
}
