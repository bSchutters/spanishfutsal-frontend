import { useSyncExternalStore } from "react";

/**
 * L'instant present, rafraichi tout seul.
 *
 * Les pages publiques sont generees a l'avance : ce qui depend de l'heure
 * (prochain match, statut d'une rencontre) y etait fige a l'instant de la
 * generation, et le restait jusqu'a la suivante. Ce hook donne au premier rendu
 * l'instant de generation recu du serveur, pour que le navigateur reprenne le
 * HTML tel quel, puis l'heure reelle des que la page est montee, et la remet a
 * jour ensuite.
 *
 * L'instant est arrondi au pas : `useSyncExternalStore` exige une valeur stable
 * entre deux lectures rapprochees.
 */
export function useMaintenant(genereLe: number, pasMs = 30_000): number {
  return useSyncExternalStore(
    (prevenir) => {
      const id = setInterval(prevenir, pasMs);
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / pasMs) * pasMs,
    () => genereLe,
  );
}
