"use client";

import { createContext, useContext, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * La cle d'une fiche ouverte par un identifiant. Elle change a chaque
 * ouverture, pour que la fiche reparte de zero, mais pas a la fermeture :
 * une cle `id ?? "aucune"` remontait la fiche a ce moment-la, qui disparaissait
 * d'un coup au lieu de jouer sa sortie.
 */
export function useCleFiche(id: number | null) {
  const [suivi, setSuivi] = useState({ id, cle: 0 });
  if (id !== suivi.id) setSuivi({ id, cle: id === null ? suivi.cle : suivi.cle + 1 });
  return suivi.cle;
}

/**
 * Les fenetres du Hub : au centre de l'ecran, plus de panneau glisse depuis
 * la droite (Bryan, 08/10/2026). Elles prennent la hauteur de leur contenu,
 * jusqu'a celle de l'ecran ; la hauteur maximale, qui tient compte de la
 * barre d'etat de l'app installee, est dans hub.css (.fenetre-hub).
 */
const SaisieCommencee = createContext<() => void>(() => {});

/**
 * Une fenetre ou l'on a commence a ecrire ne se ferme pas par megarde : un
 * toucher a cote, Echap ou la croix demandent d'abord si la saisie est a
 * abandonner. Avant, tout partait sans un mot, et sur telephone un pouce qui
 * deborde de la fenetre suffisait.
 *
 * La fenetre le sait de deux facons : `saisie`, que le formulaire donne quand
 * il connait son etat, et sinon la premiere frappe dans un champ, qu'elle
 * remarque elle-meme. Un bouton « Annuler » ou un enregistrement reussi
 * ferment sans question : ils appellent la fermeture directement.
 */
export function Fenetre({
  saisie = false,
  open,
  onOpenChange,
  children,
  ...props
}: React.ComponentProps<typeof Dialog> & {
  /** Vrai quand le formulaire de la fenetre porte des modifications non enregistrees. */
  saisie?: boolean;
}) {
  const [frappe, setFrappe] = useState(false);
  const [question, setQuestion] = useState(false);

  // Une fenetre qui se ferme, quelle qu'en soit la raison, repart de zero.
  const [etaitOuverte, setEtaitOuverte] = useState(open);
  if (open !== etaitOuverte) {
    setEtaitOuverte(open);
    if (!open) {
      setFrappe(false);
      setQuestion(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(ouvert) => {
        if (!ouvert && (saisie || frappe)) return setQuestion(true);
        onOpenChange?.(ouvert);
      }}
      {...props}
    >
      <SaisieCommencee.Provider value={() => setFrappe(true)}>{children}</SaisieCommencee.Provider>

      <AlertDialog open={question} onOpenChange={setQuestion}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Abandonner la saisie ?</AlertDialogTitle>
            <AlertDialogDescription>Ce que vous avez écrit dans cette fenêtre ne sera pas enregistré.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="hubSecondary">Continuer la saisie</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setQuestion(false);
                onOpenChange?.(false);
              }}
            >
              Abandonner
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

export const FenetreDescription = DialogDescription;

export function FenetreContenu({
  className,
  large = false,
  defileEntiere = false,
  ...props
}: React.ComponentProps<typeof DialogContent> & {
  /** Un formulaire long : un peu plus large. */
  large?: boolean;
  /**
   * Tout defile, en-tete compris, pour une fiche a lire. Sinon l'en-tete et
   * la barre des boutons restent en place et seul le corps defile.
   */
  defileEntiere?: boolean;
}) {
  const saisieCommencee = useContext(SaisieCommencee);
  return (
    <DialogContent
      onInputCapture={saisieCommencee}
      className={cn(
        "fenetre-hub flex flex-col gap-0 p-0",
        defileEntiere ? "overflow-y-auto" : "overflow-hidden",
        large ? "sm:max-w-xl" : "sm:max-w-lg",
        className,
      )}
      {...props}
    />
  );
}

/** L'en-tete : le titre a gauche, la place de la croix de fermeture a droite. */
export function FenetreEntete({ className, ...props }: React.ComponentProps<typeof DialogHeader>) {
  return <DialogHeader className={cn("shrink-0 gap-1.5 border-b border-border px-5 py-4 pe-12 text-start", className)} {...props} />;
}

export function FenetreTitre({ className, ...props }: React.ComponentProps<typeof DialogTitle>) {
  return <DialogTitle className={cn("text-base leading-snug", className)} {...props} />;
}
