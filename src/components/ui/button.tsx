import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

// Le bouton s'enfonce un peu sous le doigt : 0.97 et 150 ms sur la courbe
// forte, assez discret pour les boutons du Hub qu'on touche des dizaines de
// fois par jour. Les couleurs du survol suivent `ease` sur 200 ms, comme les
// liens du site : sur la courbe forte, elles basculaient d'un coup. Durees et
// courbes vont dans l'ordre des proprietes, `scale` en dernier.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,background-color,border-color,box-shadow,scale] duration-[200ms,200ms,200ms,200ms,150ms] ease-[ease,ease,ease,ease,var(--ease-out-strong)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-spanish-accent text-spanish-bg-dark border-2 border-spanish-accent-dark font-bold uppercase text-xs  hover:bg-spanish-accent-dark hover:cursor-pointer",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        ghostSpanish: "text-white text-3xl font-black",
        // Les boutons du site qui vivent sur un fond a eux. Leur anneau de
        // focus prend une couleur lisible sur ce fond.
        // Le dore du bandeau des cookies, assorti a son liseret.
        spanishGold:
          "bg-spanish-accent-2 text-spanish-bg-dark border-2 border-spanish-accent-2-dark font-bold uppercase text-xs tracking-wide cursor-pointer hover:bg-spanish-accent-2-dark focus-visible:ring-white",
        // Rouge, pour regarder un match en direct depuis la page des matchs.
        direct:
          "bg-red-600 text-white border-2 border-red-800 font-bold uppercase text-xs tracking-wide cursor-pointer hover:bg-red-800 focus-visible:ring-white",
        // Blanc sur la barre rouge du direct.
        barreDirect:
          "bg-white text-red-700 border-2 border-red-200 font-bold uppercase text-xs tracking-wide cursor-pointer hover:bg-red-200 focus-visible:ring-white",
        // Les commandes posees sur le lecteur video, la croix par exemple.
        lecteur:
          "border-2 border-spanish-bg-lighter bg-spanish-bg-lighter/40 text-white cursor-pointer hover:bg-spanish-bg-lighter focus-visible:ring-spanish-accent",
        // Les ronds des reseaux sociaux sur les cartes des sponsors.
        reseau:
          "rounded-full border border-white/10 bg-white/5 text-white/70 hover:border-spanish-accent-2/50 hover:bg-spanish-accent-2/10 hover:text-spanish-accent-2 focus-visible:ring-spanish-accent-2",
        // Les deux boutons du Hub : sobres, sans majuscules, sur les jetons
        // du Hub (primary y vaut le cyan du club).
        hub: "bg-primary text-primary-foreground font-semibold hover:bg-primary/90",
        hubSecondary:
          "border border-border bg-secondary text-secondary-foreground hover:bg-accent",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
