"use client";

import type { ReactNode } from "react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/**
 * Les apps de navigation proposees. Ce sont des liens universels : sur
 * telephone ils ouvrent l'app si elle est installee, sinon sa page web.
 */
const APPS = [
  { nom: "Plans (Apple)", lien: (ou: string) => `https://maps.apple.com/?q=${ou}` },
  { nom: "Google Maps", lien: (ou: string) => `https://www.google.com/maps/search/?api=1&query=${ou}` },
  { nom: "Waze", lien: (ou: string) => `https://waze.com/ul?q=${ou}&navigate=yes` },
] as const;

/**
 * Un bouton qui laisse choisir l'app pour aller a une adresse, au lieu
 * d'imposer Google Maps (demande de Bryan, 12/12/2026).
 */
export default function Itineraire({ destination, className, children }: { destination: string; className?: string; children: ReactNode }) {
  const ou = encodeURIComponent(destination);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={className}>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Ouvrir avec</DropdownMenuLabel>
        {APPS.map((app) => (
          <DropdownMenuItem key={app.nom} asChild className="min-h-10">
            <a href={app.lien(ou)} target="_blank" rel="noopener noreferrer">
              {app.nom}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
