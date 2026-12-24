"use client";

import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { donnerLAccord, refuserLAccord, reponseDonnee, souscrireALAccord } from "@/lib/identiteDurable";

/**
 * La question du bandeau de mesure, reposee sous le lecteur.
 *
 * Le bandeau est derriere la surimpression, qui rend toute la page inerte :
 * quelqu'un qui cliquait sur « Regarder » sans y repondre ne pouvait plus le
 * faire de tout le match, et n'etait pas reconnu la fois suivante.
 */
export default function QuestionMesure() {
  const repondu = useSyncExternalStore(souscrireALAccord, reponseDonnee, () => true);
  if (repondu) return null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-white/10 px-4 py-3">
      <p className="min-w-[14rem] flex-1 text-xs leading-snug">
        On peut se souvenir de cet appareil pour nos statistiques ?
      </p>
      <div className="flex shrink-0 gap-2">
        <Button type="button" variant="spanishGold" size="sm" onClick={refuserLAccord} className="text-[0.7rem]">
          Non
        </Button>
        <Button type="button" variant="spanishGold" size="sm" onClick={donnerLAccord} className="text-[0.7rem]">
          Oui
        </Button>
      </div>
    </div>
  );
}
