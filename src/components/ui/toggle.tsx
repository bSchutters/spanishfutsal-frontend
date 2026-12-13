"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import * as TogglePrimitive from "@radix-ui/react-toggle"

const toggleVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,box-shadow] outline-none hover:bg-muted hover:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent shadow-xs hover:bg-accent hover:text-accent-foreground",
        // Les variantes du Hub reprennent chacune un dessin deja en place.
        // Un segment d'un commutateur, dans un fond secondaire : le segment
        // choisi se detache en clair (Face / Dos du catalogue).
        segment:
          "rounded bg-transparent text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm",
        // Un choix sans bordure, plein en cyan une fois fait (niveaux d'acces).
        choix:
          "rounded bg-transparent font-normal text-muted-foreground hover:bg-accent hover:text-accent-foreground data-[state=on]:bg-primary data-[state=on]:font-medium data-[state=on]:text-primary-foreground",
        // Borde, teinte de cyan pale une fois choisi (jours de la semaine).
        teinte:
          "border border-border bg-transparent text-muted-foreground hover:bg-accent data-[state=on]:border-primary data-[state=on]:bg-primary/15 data-[state=on]:text-foreground",
        // Une pastille arrondie sur fond gris, pleine en cyan une fois
        // choisie (couleurs d'un article).
        puce:
          "rounded-full bg-secondary text-xs text-muted-foreground hover:bg-secondary hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
      },
      size: {
        default: "h-9 min-w-9 px-2",
        sm: "h-8 min-w-8 px-1.5",
        lg: "h-10 min-w-10 px-2.5",
        // Hub : a la hauteur du texte, pour des choix serres.
        xs: "h-auto min-w-0 px-2 py-1 text-xs",
        compact: "h-auto min-w-0 px-2.5 py-1",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
