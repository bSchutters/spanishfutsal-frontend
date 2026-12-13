"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import {
  donnerLAccord,
  refuserLAccord,
  reponseDonnee,
  souscrireALAccord,
} from "@/lib/identiteDurable";

/**
 * Le bandeau qui demande si le site peut reconnaitre cet appareil d'un direct
 * a l'autre.
 *
 * Il n'y a ni regie, ni revente, ni profil : la seule chose en jeu est un
 * numero tire au hasard, garde dans le navigateur, qui sert a compter les
 * spectateurs qui reviennent (voir `identiteDurable.ts`). Un numero qui survit
 * a la session est tout de meme un suivi, donc il se demande : le texte reste
 * court, a la demande du club, le detail est sur /confidentialite, et
 * « Refuser » pese autant que « Accepter ».
 *
 * Ce qui compte est l'ordre : tant que la personne n'a pas accepte, rien de
 * persistant n'est ecrit et le comptage reste anonyme, le temps d'un onglet.
 * Un refus ne retient que lui-meme, pour ne pas reposer la question a chaque
 * page. Le choix se change sur la page /confidentialite.
 */
export default function BandeauMesure() {
  // La reponse est dans le navigateur, donc dans une source exterieure a React.
  // Le rendu du serveur repond « pas encore repondu » : le bandeau est dans le
  // HTML et s'affiche des le premier rendu, sans attendre le JavaScript. Chez
  // ceux qui ont deja repondu, un script du gabarit, execute avant le premier
  // rendu, pose la classe `mesure-lue` sur <html> et le bandeau reste masque
  // (voir globals.css) jusqu'a ce que React le retire ici. Le rendu inverse
  // (rien dans le HTML, bandeau monte apres l'hydratation) faisait de ce
  // bandeau l'element le plus grand a apparaitre en dernier : c'etait lui qui
  // portait le LCP de la plupart des pages, a trois ou quatre secondes.
  const repondu = useSyncExternalStore(
    souscrireALAccord,
    reponseDonnee,
    () => false,
  );

  if (repondu) return null;

  return (
    <div
      data-bandeau-mesure
      role="region"
      aria-label="Mesure d'audience"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-spanish-accent-2 bords-surs bg-spanish-bg-dark/95 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-sm [--bord:1rem] sm:[--bord:1.5rem]"
    >
      {/* Pleine largeur, sans colonne centrale : le texte se cale contre le
          bord gauche et les boutons contre le bord droit. Sur telephone, les
          boutons passent sous le texte plutot que de l'ecraser. */}
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2">
        <p className="min-w-[15rem] flex-1 text-xs leading-snug text-white/90">
          Ce site utilise des cookies pour son bon fonctionnement.{" "}
          <Link href="/confidentialite" className="underline underline-offset-2">
            En savoir plus
          </Link>
        </p>

        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant="spanishGold"
            size="sm"
            onClick={refuserLAccord}
            className="text-[0.7rem]"
          >
            Refuser
          </Button>
          <Button
            type="button"
            variant="spanishGold"
            size="sm"
            onClick={donnerLAccord}
            className="text-[0.7rem]"
          >
            Accepter
          </Button>
        </div>
      </div>
    </div>
  );
}
