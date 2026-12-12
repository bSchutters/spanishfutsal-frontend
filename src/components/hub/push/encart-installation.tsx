"use client";

import { Download } from "lucide-react";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { proposerInstallation, type EtatPush } from "./etat-push";
import { EtapesInstallation, systemeDe } from "./tuto-installation";

/**
 * L'encart d'installation sur l'ecran d'accueil : la marche a suivre du
 * systeme de l'appareil, iPhone ou Android, et le bouton natif quand le
 * navigateur en propose un. Rien une fois installe.
 */
export default function EncartInstallation({ etat }: { etat: EtatPush }) {
  const [enCours, lancer] = useTransition();
  // Sur un ordinateur, l'installation n'a pas d'interet : rien a proposer.
  const systeme = systemeDe(etat);
  if (!etat.pret || etat.installe || !systeme) return null;

  return (
    <div className="flex flex-col gap-2 px-4 py-3 text-sm">
      <p className="font-medium">Installer le Hub sur l&apos;écran d&apos;accueil</p>
      {/* Avec le bouton natif, un toucher suffit : la marche a suivre ne sert qu'aux autres. */}
      {etat.installable ? (
        <p className="text-muted-foreground">Le Hub s&apos;ouvrira comme une application, avec ses notifications.</p>
      ) : (
        <EtapesInstallation systeme={systeme} />
      )}
      <p className="text-xs text-muted-foreground">
        Les notifications ne fonctionnent qu&apos;une fois le Hub installé et ouvert depuis l&apos;écran d&apos;accueil.
      </p>
      {etat.installable ? (
        <Button type="button" variant="hub" size="sm" className="self-start" disabled={enCours} onClick={() => lancer(() => proposerInstallation())}>
          <Download aria-hidden="true" />
          Installer
        </Button>
      ) : null}
    </div>
  );
}
