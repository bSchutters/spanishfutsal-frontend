"use client";

import { CalendarDays, ChartColumn, ChevronDown, House, Lightbulb, ListTodo, Megaphone, Radio, Shirt, ShoppingBag, Trophy, UserRound, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { IconeEntree } from "@/hub/modules";
import { cn } from "@/lib/utils";
import { NOM_DU_CLUB, NOM_DU_HUB } from "@/hub/club";
import { abonnerReplis, basculerRepli, lireReplisMemorises, replisServeur } from "./replis";

export type IconeNavigation = IconeEntree | "house" | "user";

export type EntreeNavigation = {
  nom: string;
  route: string;
  icone: IconeNavigation;
  /** Un compte a signaler, par exemple les idees sans son vote. */
  badge?: number;
};

/** Le compte d'une entree, plafonne a « 99+ » pour tenir dans sa pastille. */
function plafonner(nombre: number) {
  return nombre > 99 ? "99+" : nombre;
}

/** Un onglet du telephone : un module, ou l'accueil, et ses pages. */
export type OngletNavigation = EntreeNavigation & {
  /** Plusieurs pages : elles se choisissent en haut de l'ecran. */
  entrees: EntreeNavigation[];
};

export type SectionNavigation = {
  /** Vide pour les entrees sans intitule de section. */
  titre?: string;
  entrees: EntreeNavigation[];
};

const ICONES: Record<IconeNavigation, typeof House> = {
  house: House,
  "calendar-days": CalendarDays,
  "list-todo": ListTodo,
  lightbulb: Lightbulb,
  users: Users,
  "chart-column": ChartColumn,
  radio: Radio,
  "shopping-bag": ShoppingBag,
  shirt: Shirt,
  megaphone: Megaphone,
  trophy: Trophy,
  user: UserRound,
};

function couvre(pathname: string, route: string) {
  return route === "/hub" ? pathname === route : pathname === route || pathname.startsWith(`${route}/`);
}

/**
 * L'entree active est la plus precise qui couvre la page : sur la vue
 * « A faire », seule « A faire » s'allume, pas « Calendrier » au-dessus.
 */
function routeActive(pathname: string, entrees: EntreeNavigation[]): string | undefined {
  return entrees
    .filter((entree) => couvre(pathname, entree.route))
    .sort((a, b) => b.route.length - a.route.length)[0]?.route;
}

/** Une entree est enfant d'une autre de sa section quand sa route la prolonge. */
function estEnfant(entree: EntreeNavigation, section: EntreeNavigation[]) {
  return section.some((autre) => autre !== entree && entree.route.startsWith(`${autre.route}/`));
}

/**
 * La navigation du Hub, construite depuis le registre des modules filtre par
 * les droits. Sur grand ecran, une barre laterale avec ses sections et le
 * bloc de la personne connectee. Sur telephone, une barre d'onglets en bas,
 * un par module, et un en-tete qui nomme la page, mene au profil et, dans un
 * module de plusieurs pages, permet de passer de l'une a l'autre.
 */
export default function Navigation({
  sections,
  onglets,
  horsMenu,
  lettres,
  blocUtilisateur,
  tuto,
  tutoMobile,
}: {
  sections: SectionNavigation[];
  onglets: OngletNavigation[];
  /** Les pages sans entree de menu, que l'en-tete du telephone nomme quand meme. */
  horsMenu: EntreeNavigation[];
  /** Les initiales de la personne connectee, qui menent a son profil. */
  lettres: string;
  blocUtilisateur: ReactNode;
  /** Le tuto d'installation, juste au-dessus du compte. */
  tuto?: ReactNode;
  /** Le meme tuto sur telephone, juste au-dessus des onglets. */
  tutoMobile?: ReactNode;
}) {
  const pathname = usePathname();
  // Les entrees repliees par la personne : leurs sous-entrees se cachent.
  const replies = useSyncExternalStore(abonnerReplis, lireReplisMemorises, replisServeur);
  const toutes = sections.flatMap((section) => section.entrees);
  const active = routeActive(pathname, toutes);
  const ongletActif = onglets.find((onglet) => onglet.entrees.some((entree) => entree.route === active));
  const pages = ongletActif && ongletActif.entrees.length > 1 ? ongletActif.entrees : [];
  const surProfil = couvre(pathname, "/hub/profil");
  // L'en-tete du telephone nomme le module quand ses pages s'affichent
  // dessous, sinon la page elle-meme.
  const courante =
    toutes.find((entree) => entree.route === active) ??
    horsMenu.find((entree) => entree.route === routeActive(pathname, horsMenu));
  const titre = pages.length > 0 ? ongletActif?.nom : courante && courante.route !== "/hub" ? courante.nom : NOM_DU_HUB;

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <Link href="/hub" className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
          <Image src="/assets/images/svg/logo-asturiana.svg" alt="" width={28} height={28} className="size-7" />
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-semibold text-sidebar-foreground">{NOM_DU_HUB}</span>
            <span className="text-[11px] text-muted-foreground">{NOM_DU_CLUB}</span>
          </span>
        </Link>

        <nav aria-label="Menu du Hub" className="flex-1 overflow-y-auto px-2 py-2">
          {sections.map((section, index) => (
            <div key={section.titre ?? index} className={cn(index > 0 && "mt-4")}>
              {section.titre ? (
                <p className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {section.titre}
                </p>
              ) : null}
              <ul className="flex flex-col gap-0.5">
                {section.entrees
                  .filter((entree) => !estEnfant(entree, section.entrees))
                  .map((parent) => {
                    const Icone = ICONES[parent.icone];
                    const enfants = section.entrees.filter((entree) => entree.route.startsWith(`${parent.route}/`));
                    const replie = enfants.length > 0 && replies.has(parent.route);
                    return (
                      <li key={parent.route}>
                        <div
                          className={cn(
                            "flex h-9 items-center rounded-md pr-1 text-sm transition-colors",
                            parent.route === active
                              ? "bg-sidebar-accent font-medium text-sidebar-primary"
                              : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                          )}
                        >
                          <Link
                            href={parent.route}
                            aria-current={parent.route === active ? "page" : undefined}
                            className="flex h-full min-w-0 flex-1 items-center gap-2.5 px-2"
                          >
                            <Icone className="size-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{parent.nom}</span>
                            {parent.badge ? (
                              <Badge variant="compte" className="ml-auto">
                                {plafonner(parent.badge)}
                              </Badge>
                            ) : null}
                          </Link>
                          {enfants.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => basculerRepli(parent.route)}
                              aria-expanded={!replie}
                              aria-label={replie ? `Déplier ${parent.nom}` : `Replier ${parent.nom}`}
                              className="flex size-7 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-border hover:text-sidebar-foreground"
                            >
                              <ChevronDown
                                className={cn("size-4 transition-transform", replie && "-rotate-90")}
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}
                        </div>
                        {enfants.length > 0 && !replie ? (
                          <ul className="mb-1 ml-4 flex flex-col border-l border-sidebar-border pl-3">
                            {enfants.map((enfant) => (
                              <li key={enfant.route}>
                                <Link
                                  href={enfant.route}
                                  aria-current={enfant.route === active ? "page" : undefined}
                                  className={cn(
                                    "flex h-8 items-center rounded-md px-2 text-[13px] transition-colors",
                                    enfant.route === active
                                      ? "font-medium text-sidebar-primary"
                                      : "text-sidebar-foreground/65 hover:text-sidebar-foreground",
                                  )}
                                >
                                  <span className="truncate">{enfant.nom}</span>
                                  {enfant.badge ? (
                                    <Badge variant="compte" className="ml-auto">
                                      {plafonner(enfant.badge)}
                                    </Badge>
                                  ) : null}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </nav>

        {tuto}
        <div className="border-t border-sidebar-border p-2">{blocUtilisateur}</div>
      </aside>

      <header className="zone-sure-haute shrink-0 border-b border-sidebar-border bg-sidebar md:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <Link href="/hub" className="shrink-0" aria-label="Accueil du Hub">
            <Image src="/assets/images/svg/logo-asturiana.svg" alt="" width={28} height={28} className="size-7" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-base font-semibold">{titre}</p>
          <Link
            href="/hub/profil"
            aria-label="Profil"
            aria-current={surProfil ? "page" : undefined}
            className={cn("flex shrink-0 rounded-full", surProfil && "ring-2 ring-primary ring-offset-2 ring-offset-sidebar")}
          >
            <Avatar>
              <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">{lettres}</AvatarFallback>
            </Avatar>
          </Link>
        </div>

        {pages.length > 0 ? (
          <nav aria-label={`Pages du module ${ongletActif?.nom}`} className="px-4 pb-3">
            <ul
              className="grid gap-1 rounded-lg bg-background p-1"
              style={{ gridTemplateColumns: `repeat(${pages.length}, minmax(0, 1fr))` }}
            >
              {pages.map((page) => (
                <li key={page.route} className="min-w-0">
                  <Link
                    href={page.route}
                    aria-current={page.route === active ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium",
                      page.route === active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
                    )}
                  >
                    <span className="truncate">{page.nom}</span>
                    {page.badge ? <Badge variant="compte">{plafonner(page.badge)}</Badge> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </header>

      {/* Dernier etage de la colonne du gabarit (order-last la place apres le
          contenu), et non plus posee par-dessus : elle ne peut ni flotter au
          milieu de l'ecran ni recouvrir la fin d'une page. */}
      {tutoMobile}
      <nav
        aria-label="Menu du Hub"
        className="zone-sure-basse order-last shrink-0 border-t border-sidebar-border bg-sidebar md:hidden"
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${onglets.length}, minmax(0, 1fr))` }}>
          {onglets.map((onglet) => {
            const Icone = ICONES[onglet.icone];
            const estActif = onglet === ongletActif;
            return (
              <li key={onglet.route} className="min-w-0">
                {/* Sans transition : on touche ces onglets des dizaines de fois
                    par jour, l'etat doit changer sur-le-champ. La pastille
                    autour de l'icone et du libelle dit l'onglet actif
                    autrement que par la couleur. */}
                <Link
                  href={onglet.route}
                  aria-current={estActif ? (onglet.route === active ? "page" : "true") : undefined}
                  className={cn(
                    "flex h-14 items-center justify-center px-1.5 text-[11px] font-medium",
                    estActif ? "text-sidebar-primary" : "text-sidebar-foreground/65",
                  )}
                >
                  <span
                    className={cn(
                      "flex w-full min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1",
                      estActif && "bg-sidebar-primary/15",
                    )}
                  >
                    {/* Un point plutot qu'un nombre : la bulle chiffree
                        chevauchait l'icone. Le compte reste sur la page
                        concernee, en haut de l'ecran. */}
                    <span className="relative">
                      <Icone className="size-5" aria-hidden="true" />
                      {onglet.badge ? (
                        <span
                          className="absolute -right-1 -top-0.5 size-2.5 rounded-full bg-primary ring-2 ring-sidebar"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="max-w-full truncate">
                      {onglet.nom}
                      {onglet.badge ? <span className="sr-only">, {onglet.badge} en attente</span> : null}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
