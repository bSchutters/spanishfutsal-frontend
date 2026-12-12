"use client";

import { Download, EllipsisVertical, Globe, Share, Smartphone, SquarePlus, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";

import { Fenetre, FenetreContenu, FenetreDescription, FenetreEntete, FenetreTitre } from "@/components/hub/fenetre";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { abonnerEtatPush, ecouterInstallation, etatPushServeur, lireEtatPush, proposerInstallation, rafraichirEtatPush, type EtatPush } from "./etat-push";
import { abonnerTutoMasque, lireTutoMasque, masquerTuto, reafficherTuto, tutoMasqueServeur } from "./etat-tuto";

export type Systeme = "ios" | "android";

const ETAPES: Record<Systeme, Array<{ icone: ReactNode; texte: string }>> = {
  ios: [
    { icone: <Globe />, texte: "Ouvrez le Hub dans Safari." },
    { icone: <Share />, texte: "Touchez « Partager »." },
    { icone: <SquarePlus />, texte: "Puis « Sur l'écran d'accueil »." },
  ],
  android: [
    { icone: <Globe />, texte: "Ouvrez le Hub dans Chrome." },
    { icone: <EllipsisVertical />, texte: "Touchez le menu, en haut à droite." },
    { icone: <SquarePlus />, texte: "Puis « Ajouter à l'écran d'accueil »." },
  ],
};

/** Le systeme de cet appareil, ou null sur un ordinateur : la, c'est la personne qui choisit. */
export function systemeDe(etat: EtatPush): Systeme | null {
  if (!etat.mobile) return null;
  return etat.ios ? "ios" : "android";
}

/** La marche a suivre, pour un iPhone ou pour un Android. */
export function EtapesInstallation({ systeme, className }: { systeme: Systeme; className?: string }) {
  return (
    <ol className={cn("flex flex-col gap-1.5 text-muted-foreground", className)}>
      {ETAPES[systeme].map((etape, rang) => (
        <li key={rang} className="flex items-start gap-2">
          <span className="mt-0.5 shrink-0 [&_svg]:size-3.5" aria-hidden="true">
            {etape.icone}
          </span>
          <span className="min-w-0">{etape.texte}</span>
        </li>
      ))}
    </ol>
  );
}

/** Interroge le navigateur une fois la page montee, et suit l'invitation native. */
function useEtatInstallation(): EtatPush {
  const etat = useSyncExternalStore(abonnerEtatPush, lireEtatPush, etatPushServeur);
  useEffect(() => {
    const arreter = ecouterInstallation();
    void rafraichirEtatPush();
    return arreter;
  }, []);
  return etat;
}

/**
 * Le tuto d'installation de la barre laterale, juste au-dessus du compte.
 *
 * Sur un telephone ou une tablette, la marche a suivre de son systeme. Sur un
 * ordinateur, ou le Hub ne s'installe pas, celle du telephone, a choisir entre
 * iPhone et Android. Il disparait quand le Hub est ouvert depuis l'ecran
 * d'accueil, quand le compte a deja un telephone abonne aux notifications (ce
 * qui demande de l'avoir installe), ou quand la personne le range ; le profil
 * le fait revenir.
 */
export default function TutoInstallation({ appareilAbonne }: { appareilAbonne: boolean }) {
  const etat = useEtatInstallation();
  const masque = useSyncExternalStore(abonnerTutoMasque, lireTutoMasque, tutoMasqueServeur);
  const [choisi, setChoisi] = useState<Systeme>("ios");
  const [enCours, lancer] = useTransition();

  if (!etat.pret || etat.installe || masque) return null;
  const detecte = systemeDe(etat);
  if (!detecte && appareilAbonne) return null;
  const systeme = detecte ?? choisi;

  return (
    <section aria-label="Installer le Hub sur le téléphone" className="relative mx-2 mb-2 rounded-lg border border-sidebar-border bg-primary/5 p-3 text-xs">
      <button
        type="button"
        onClick={masquerTuto}
        aria-label="Ne plus afficher le tuto d'installation"
        title="Ne plus afficher"
        className="absolute end-1 top-1 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
      <p className="flex items-center gap-1.5 pe-6 text-sm font-medium">
        <Smartphone className="size-4 shrink-0 text-primary" aria-hidden="true" />
        Le Hub sur votre téléphone
      </p>
      {detecte ? null : (
        <div role="group" aria-label="Votre téléphone" className="mt-2 grid grid-cols-2 gap-1 rounded-md bg-secondary/60 p-0.5">
          {(["ios", "android"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === choisi}
              onClick={() => setChoisi(s)}
              className={cn(
                "rounded-sm px-2 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                s === choisi ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s === "ios" ? "iPhone" : "Android"}
            </button>
          ))}
        </div>
      )}
      <EtapesInstallation systeme={systeme} className="mt-2" />
      {etat.installable ? (
        <Button type="button" variant="hub" size="sm" className="mt-2 w-full" disabled={enCours} onClick={() => lancer(() => proposerInstallation())}>
          <Download aria-hidden="true" />
          Installer
        </Button>
      ) : null}
    </section>
  );
}

/**
 * Le meme tuto sur telephone, ou la barre laterale n'existe pas : une barre
 * fine posee juste au-dessus des onglets, sur toutes les pages, sous le pouce.
 * Elle ne prend qu'une ligne ; la marche a suivre s'ouvre dans une fenetre.
 */
export function BarreInstallation() {
  const etat = useEtatInstallation();
  const masque = useSyncExternalStore(abonnerTutoMasque, lireTutoMasque, tutoMasqueServeur);
  const [ouvert, setOuvert] = useState(false);
  const [enCours, lancer] = useTransition();

  const systeme = systemeDe(etat);
  if (!etat.pret || etat.installe || masque || !systeme) return null;

  return (
    <div className="order-last flex shrink-0 items-center gap-1 border-t border-sidebar-border bg-sidebar ps-4 pe-1 text-sm md:hidden">
      <Smartphone className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="min-w-0 flex-1 truncate ps-1.5 font-medium">Installer le Hub</p>
      {etat.installable ? (
        <Button type="button" variant="hub" size="sm" disabled={enCours} onClick={() => lancer(() => proposerInstallation())}>
          <Download aria-hidden="true" />
          Installer
        </Button>
      ) : (
        <Button type="button" variant="hubSecondary" size="sm" onClick={() => setOuvert(true)}>
          Comment faire
        </Button>
      )}
      <button
        type="button"
        onClick={masquerTuto}
        aria-label="Ne plus afficher le tuto d'installation"
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        <X className="size-4" aria-hidden="true" />
      </button>

      <Fenetre open={ouvert} onOpenChange={setOuvert}>
        <FenetreContenu>
          <FenetreEntete>
            <FenetreTitre>Installer le Hub sur ce téléphone</FenetreTitre>
            <FenetreDescription>Il s&apos;ouvre ensuite comme une application, avec ses notifications.</FenetreDescription>
          </FenetreEntete>
          <div className="flex flex-col gap-4 px-5 py-4 text-sm">
            <EtapesInstallation systeme={systeme} className="gap-3 text-foreground [&_svg]:size-4" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => {
                setOuvert(false);
                masquerTuto();
              }}
            >
              Ne plus afficher
            </Button>
          </div>
        </FenetreContenu>
      </Fenetre>
    </div>
  );
}

/** La ligne du profil qui fait revenir le tuto range sur cet appareil. */
export function ReafficherTuto() {
  const etat = useSyncExternalStore(abonnerEtatPush, lireEtatPush, etatPushServeur);
  const masque = useSyncExternalStore(abonnerTutoMasque, lireTutoMasque, tutoMasqueServeur);
  const installe = etat.pret && etat.installe;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">Tuto d&apos;installation</p>
        <p className="text-xs text-muted-foreground">
          {installe
            ? "Le Hub est installé sur cet appareil."
            : masque
              ? "Rangé sur cet appareil."
              : "Affiché au-dessus de votre compte, ou au-dessus des onglets sur téléphone."}
        </p>
      </div>
      <Button type="button" variant="hubSecondary" size="sm" disabled={installe || !masque} onClick={reafficherTuto}>
        Réafficher
      </Button>
    </div>
  );
}
