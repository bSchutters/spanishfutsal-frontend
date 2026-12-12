import "./hub.css";

import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import ToasterHub from "@/components/hub/toaster";
import { NOM_DU_HUB } from "@/hub/club";
import { cn } from "@/lib/utils";

/**
 * Le gabarit racine du Hub : son propre <html>, sans le menu, le pied de
 * page ni le bandeau du direct du site public. Le Hub est un outil, pas une
 * vitrine : une seule police de travail, servie par next/font, qui remplit la
 * variable --font-geist-sans que le theme du site declare deja.
 *
 * Pas de fournisseur de theme ici : le Hub est sombre, point. La classe est
 * posee en dur sur <html>, sans script d'initialisation.
 */
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: NOM_DU_HUB, template: `%s · ${NOM_DU_HUB}` },
  applicationName: NOM_DU_HUB,
  // Espace prive : aucun moteur n'a rien a y faire, en plus de robots.txt et
  // de l'en-tete X-Robots-Tag poses dans next.config.ts.
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: { title: NOM_DU_HUB, statusBarStyle: "black-translucent" },
  // Le manifeste propre au Hub : « Sur l'ecran d'accueil » installe le Hub, pas le site.
  manifest: "/hub/manifest.webmanifest",
  icons: { apple: "/hub/icone/180?fond=1" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d1c2e",
};

export default function HubLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Comme le site : une extension du navigateur peut poser un style sur <html> avant React
    // (vu le 07/10/2026 : transition-property et margin-right). L'avertissement ne vaut que pour cette balise.
    <html lang="fr" className={cn("hub dark h-full", geist.variable)} suppressHydrationWarning>
      <body className="min-h-full bg-background font-sans text-sm text-foreground antialiased">
        {children}
        <ToasterHub />
      </body>
    </html>
  );
}
