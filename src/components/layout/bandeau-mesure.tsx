"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { bandeauLu, fermerLeBandeau, souscrireALaReponse } from "@/lib/identiteDurable";

/**
 * Le bandeau qui previent que le site utilise des cookies.
 *
 * Il informe, il ne demande rien : c'est le choix du club. Le texte nomme les
 * statistiques, parce que le numero qui compte les visites qui reviennent (voir
 * `identiteDurable.ts`) ne sert qu'a elles. Le retirer se fait sur
 * /confidentialite.
 */
export default function BandeauMesure() {
  // La reponse est dans le navigateur, donc dans une source exterieure a React.
  // Le rendu du serveur repond « pas encore lu » : le bandeau est dans le
  // HTML et s'affiche des le premier rendu, sans attendre le JavaScript. Chez
  // ceux qui l'ont deja ferme, un script du gabarit, execute avant le premier
  // rendu, pose la classe `mesure-lue` sur <html> et le bandeau reste masque
  // (voir globals.css) jusqu'a ce que React le retire ici. Le rendu inverse
  // (rien dans le HTML, bandeau monte apres l'hydratation) faisait de ce
  // bandeau l'element le plus grand a apparaitre en dernier : c'etait lui qui
  // portait le LCP de la plupart des pages, a trois ou quatre secondes.
  const lu = useSyncExternalStore(
    souscrireALaReponse,
    bandeauLu,
    () => false,
  );

  if (lu) return null;

  return (
    <div
      data-bandeau-mesure
      role="region"
      aria-label="Cookies"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-spanish-accent-2 bords-surs bg-spanish-bg-dark/95 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-sm [--bord:1rem] sm:[--bord:1.5rem]"
    >
      {/* Pleine largeur, sans colonne centrale : le texte se cale contre le
          bord gauche et le bouton contre le bord droit. Sur telephone, il
          passe sous le texte plutot que de l'ecraser. */}
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2">
        <p className="min-w-[15rem] flex-1 text-xs leading-snug text-white/90">
          Ce site utilise des cookies pour son bon fonctionnement et ses
          statistiques.{" "}
          <Link href="/confidentialite" className="underline underline-offset-2">
            En savoir plus
          </Link>
        </p>

        <Button
          type="button"
          variant="spanishGold"
          size="sm"
          onClick={fermerLeBandeau}
          className="shrink-0 text-[0.7rem]"
        >
          C&apos;est noté
        </Button>
      </div>
    </div>
  );
}
