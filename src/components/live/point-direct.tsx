import { cn } from "@/lib/utils";

/**
 * Le point qui bat a cote de « en direct » : un rond fixe et son echo qui
 * s'eteint en grandissant. Blanc par defaut, `className` change sa couleur.
 * Purement decoratif, le texte voisin dit deja qu'on est en direct.
 */
export function PointDirect({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className="relative flex size-2 items-center justify-center"
    >
      <span className={cn("absolute size-2 rounded-full bg-white", className)} />
      <span
        className={cn(
          "absolute size-2 animate-ping rounded-full bg-white",
          className,
        )}
      />
    </span>
  );
}
