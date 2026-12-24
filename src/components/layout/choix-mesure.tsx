"use client";

import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { fermerLeBandeau, refusDonne, refuserLeSuivi, souscrireALaReponse } from "@/lib/identiteDurable";

/**
 * Le retrait, en un clic. Un mail n'y suffirait pas : le numero ne designe
 * personne, le club ne saurait pas lequel effacer.
 */
export default function ChoixMesure() {
  const refuse = useSyncExternalStore(souscrireALaReponse, refusDonne, () => false);

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-spanish-bg-dark p-4 sm:flex-row sm:items-center sm:justify-between">
      <p aria-live="polite" className="text-base">
        {refuse
          ? "Vos visites ne sont plus reliées entre elles sur cet appareil."
          : "Vous préférez que vos visites ne soient pas reliées entre elles ?"}
      </p>
      <Button
        type="button"
        variant="spanishGold"
        size="sm"
        onClick={refuse ? fermerLeBandeau : refuserLeSuivi}
        className="shrink-0"
      >
        {refuse ? "Annuler" : "Désactiver"}
      </Button>
    </div>
  );
}
