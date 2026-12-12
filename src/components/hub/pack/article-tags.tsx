"use client";

import { Check, ChevronDown, Plus } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * Les tags d'un article, en liste a choix multiple : tous ceux du catalogue,
 * coches s'ils sont sur l'article, et une recherche qui en cree un nouveau a
 * la volee quand le mot tape n'existe pas encore.
 */
export function ChampTags({ tags, onChange, connus }: { tags: string[]; onChange: (tags: string[]) => void; connus: string[] }) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const present = (tag: string) => tags.some((t) => t.toLowerCase() === tag.toLowerCase());
  // Ceux du catalogue, puis ceux crees ici et pas encore enregistres.
  const tous = [...connus, ...tags.filter((t) => !connus.some((k) => k.toLowerCase() === t.toLowerCase()))];
  const mot = recherche.trim().replace(/\s+/g, " ").slice(0, 30);
  const filtres = tous.filter((t) => t.toLowerCase().includes(mot.toLowerCase()));
  const nouveau = mot && !tous.some((t) => t.toLowerCase() === mot.toLowerCase()) ? mot : null;

  const basculer = (tag: string) => {
    if (present(tag)) onChange(tags.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    else if (tags.length < 10) onChange([...tags, tag]);
  };
  const creer = (tag: string) => {
    basculer(tag);
    setRecherche("");
  };

  return (
    <Popover
      open={ouvert}
      onOpenChange={(o) => {
        setOuvert(o);
        if (!o) setRecherche("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id="article-tags"
          className="flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-md border-2 border-spanish-bg-lighter bg-spanish-bg-light px-2 py-1.5 text-start transition-colors outline-none hover:bg-spanish-bg-lighter focus-visible:ring-[3px] focus-visible:ring-spanish-accent/50"
        >
          {tags.length > 0 ? (
            tags.map((t) => (
              <Badge key={t} variant="doux">
                {t}
              </Badge>
            ))
          ) : (
            <span className="px-1 text-sm text-muted-foreground">Choisir ou créer des tags…</span>
          )}
          <ChevronDown className="ms-auto size-4 shrink-0 opacity-50" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        <div className="border-b border-border p-2">
          <input
            autoFocus
            aria-label="Chercher ou créer un tag"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Entree cree le mot tape, ou coche le seul tag qui lui correspond, sans envoyer la fiche.
              e.preventDefault();
              if (nouveau) creer(nouveau);
              else if (filtres.length === 1) creer(filtres[0]);
            }}
            placeholder="Chercher ou créer un tag"
            // 16 px au doigt : en dessous, iOS zoome la page au focus, et ce champ le prend a l'ouverture.
            className="h-8 w-full bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground md:pointer-fine:text-sm"
            enterKeyHint="done"
            autoCapitalize="none"
          />
        </div>
        <ul role="listbox" aria-label="Tags" aria-multiselectable="true" className="max-h-60 overflow-y-auto p-1">
          {filtres.map((t) => (
            <li key={t}>
              <button
                type="button"
                role="option"
                aria-selected={present(t)}
                onClick={() => basculer(t)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start text-sm transition-colors hover:bg-spanish-bg-lighter focus-visible:bg-spanish-bg-lighter focus-visible:outline-none"
              >
                <Check className={cn("size-4 shrink-0 text-primary", present(t) ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                {t}
              </button>
            </li>
          ))}
          {nouveau ? (
            <li>
              <button
                type="button"
                onClick={() => creer(nouveau)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start text-sm text-primary transition-colors hover:bg-spanish-bg-lighter focus-visible:bg-spanish-bg-lighter focus-visible:outline-none"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                Créer « {nouveau} »
              </button>
            </li>
          ) : null}
          {filtres.length === 0 && !nouveau ? (
            <li className="px-2 py-1.5 text-sm text-muted-foreground">Aucun tag pour l&apos;instant : tapez-en un.</li>
          ) : null}
        </ul>
        {tags.length >= 10 ? <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">Dix tags au plus par article.</p> : null}
      </PopoverContent>
    </Popover>
  );
}
