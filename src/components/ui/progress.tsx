"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import * as ProgressPrimitive from "@radix-ui/react-progress"

// Adapte du registre : la barre avance par `transform` (pas de recalcul de
// mise en page), en 300 ms sur la courbe du depot, et `max` est pris en
// compte. Sa couleur peut changer, par exemple une fois un seuil atteint.
function Progress({
  className,
  value,
  max = 100,
  indicatorClassName,
  indicatorStyle,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  indicatorClassName?: string
  indicatorStyle?: React.CSSProperties
}) {
  const part = Math.min(Math.max((value ?? 0) / max, 0), 1)
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
        className
      )}
      value={value}
      max={max}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn(
          "h-full w-full flex-1 rounded-full bg-primary transition-transform duration-300 ease-[var(--ease-out-strong)]",
          indicatorClassName
        )}
        style={{ ...indicatorStyle, transform: `translateX(-${100 - part * 100}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
