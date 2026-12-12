"use client";

import useBreakpoint from "@/hooks/useBreakpoints";
import { cn } from "@/lib/utils";
import { ArrowRight, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "../ui/button";
import LiveBanner from "../live/live-banner";

const Nav = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { isMobile } = useBreakpoint();
  const boutonMenu = useRef<HTMLButtonElement>(null);

  // Echap referme le menu mobile et rend le focus au bouton qui l'a ouvert,
  // comme le fait une fenetre : sans cela, le clavier restait dans un panneau
  // plein ecran sans autre sortie que de retrouver le bouton.
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key !== "Escape") return;
      setIsMobileMenuOpen(false);
      boutonMenu.current?.focus();
    };

    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [isMobileMenuOpen]);

  // Menu ouvert, la page ne defile plus derriere lui.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const racine = document.documentElement;
    const avant = racine.style.overflow;
    racine.style.overflow = "hidden";
    return () => {
      racine.style.overflow = avant;
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    // Sur mobile, le menu reste toujours visible
    if (isMobile) return;
    // Au doigt aussi, quelle que soit la largeur : un telephone en paysage
    // depasse 768 px et perdait sa barre en descendant, sans souris pour la
    // faire revenir d'un petit geste.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    // Sur desktop, le menu disparaît au scroll vers le bas
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      setIsVisible(true);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isMobile]);

  const links = [
    { href: "/", label: "ACCUEIL" },
    { href: "/a-propos", label: "À PROPOS" },
    { href: "/equipe", label: "ÉQUIPE" },
    { href: "/classement", label: "CLASSEMENT" },
    { href: "/matchs", label: "MATCHS" },
    // {href: "/galerie", label: "GALERIE"},
    // {href: "/actualites", label: "ACTUALITÉS"},
    { href: "/sponsors", label: "SPONSORS" },
    { href: "/contact", label: "CONTACT" },
  ];

  return (
    <header
      className={cn(
        "bg-spanish-bg-dark  z-50 font-bold fixed top-0 left-0 w-full transition-transform duration-700 ease-in-out",
        isVisible ? "translate-y-0" : "-translate-y-[150%]"
      )}
    >
      <div className="bords-surs flex items-center justify-between py-4 [--bord:2rem]">
        {/* Logo + Nom */}
        <Link href="/" className="flex items-center gap-3 relative">
          <div className="md:h-20 md:w-20 w-16 h-16 absolute md:-bottom-10 -bottom-6 z-20  outline-spanish-bg-dark md:outline-4 outline-2 rounded-full">
            <Image
              src="/assets/images/svg/logo-asturiana.svg"
              alt="Logo UD Asturiana"
              fill
              className="h-full w-full object-contain"
            />
          </div>
          <div className="md:ml-24 ml-20 flex flex-col text-spanish-accent-2">
            <p className="font-black">UD ASTURIANA</p>
            <p className="tracking-[0.2em] -mt-2 font-semibold">FUTSAL</p>
          </div>
        </Link>

        {/* Navigation Mobile : un simple conteneur, le landmark `nav` est porte
            par le panneau deroulant. Deux landmarks de navigation portant le
            meme nom sont signales comme une violation. */}
        <div className="flex lg:hidden">
          <Button
            ref={boutonMenu}
            variant="ghostSpanish"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            size="icon"
            aria-label={isMobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="menu-mobile"
          >
            {isMobileMenuOpen ? (
              <X strokeWidth={3} />
            ) : (
              <Menu strokeWidth={3} />
            )}
          </Button>

          <nav
            // Libelle distinct de celui du menu bureau : deux landmarks de
            // navigation portant le meme nom sont signales comme une violation,
            // meme lorsqu'un seul est expose a la fois.
            id="menu-mobile"
            aria-label="Menu mobile"
            // `inert` plutot que `aria-hidden` : il retire aussi les liens de
            // l'ordre de tabulation, la ou `aria-hidden` les y laisserait.
            inert={!isMobileMenuOpen}
            // `translate` et non `transform` : Tailwind v4 pose les
            // deplacements sur la propriete CSS `translate`. Une transition sur
            // `transform` ne les anime donc pas, le panneau apparaissait d un
            // coup. `height` fait le deroule de la barre vers le plein ecran.
            className={cn(
              "absolute top-16 right-0 bg-spanish-bg-dark w-full flex flex-col items-start p-8 transition-[opacity,translate,height] duration-700",
              // Ouvert, le panneau prend l'ecran moins la barre et defile
              // lui-meme : en paysage, Sponsors et Contact restaient hors
              // d'atteinte sous le bord de l'ecran.
              isMobileMenuOpen
                ? "opacity-100 translate-y-0 h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain pointer-events-auto"
                : "opacity-0 -translate-y-4 h-full pointer-events-none"
            )}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                // La page en cours est dite, pas seulement coloree.
                aria-current={pathname === link.href ? "page" : undefined}
                className={cn(
                  "hover:text-spanish-accent-2 transition-colors flex items-center justify-between w-full border-b border-spanish-bg py-4 last:border-b-0",
                  pathname === link.href ? "text-spanish-accent-2" : ""
                )}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.label}
                <ArrowRight className="w-5" />
              </Link>
            ))}
          </nav>
        </div>

        {/* Navigation Desktop*/}
        <nav
          aria-label="Menu principal"
          className="hidden items-center gap-8 text-sm text-white lg:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "hover:text-spanish-accent-2 transition-colors",
                pathname === link.href ? "text-spanish-accent-2" : ""
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <LiveBanner />
    </header>
  );
};

export default Nav;
