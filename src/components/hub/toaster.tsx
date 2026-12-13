"use client";

import { Toaster as Sonner } from "sonner";

/**
 * Les toasts du Hub. Sonner en direct, theme sombre fixe : le Hub n'a pas de
 * fournisseur de theme, contrairement au site, et n'en a pas besoin. Sur
 * telephone, ils passent au-dessus de la barre d'onglets au lieu de la
 * couvrir (hauteur dans hub.css, nulle sur grand ecran).
 */
export default function ToasterHub() {
  return (
    <Sonner
      theme="dark"
      position="bottom-center"
      offset={{ bottom: "calc(var(--hauteur-barre-hub, 0px) + 24px)" }}
      mobileOffset={{ bottom: "calc(var(--hauteur-barre-hub, 0px) + 16px)" }}
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
    />
  );
}
