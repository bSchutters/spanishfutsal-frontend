"use client";

import { Toaster as Sonner, ToasterProps } from "sonner";

// L'habillage des notifications du site, pose une fois ici plutot qu'a chaque
// appel : fond sombre, bouton d'action cyan. Le Hub a son propre Toaster.
const CLASSES_TOAST: NonNullable<ToasterProps["toastOptions"]>["classNames"] = {
  toast: "!bg-spanish-bg-dark !text-white !border-spanish-bg-light",
  title: "title",
  description: "description",
  actionButton:
    "!bg-spanish-accent  !text-spanish-bg !font-bold hover:!bg-spanish-accent-dark !transition-colors",
  cancelButton: "cancel-button",
  closeButton: "close-button",
  icon: "!mr-2",
};

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // Le site n'a qu'un theme, sombre. Il suivait celui du systeme, et un
      // visiteur en mode clair recevait des notifications a moitie claires.
      theme="dark"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      toastOptions={{ classNames: CLASSES_TOAST }}
      {...props}
    />
  );
};

export { Toaster };
