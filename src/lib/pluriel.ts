/**
 * Le mot accorde au nombre qui le precede : « 1 match joué », « 3 cartons
 * jaunes ». En francais, zero et un prennent le singulier.
 */
export function accorder(nombre: number | null | undefined, singulier: string, pluriel: string): string {
  return Math.abs(nombre ?? 0) < 2 ? singulier : pluriel;
}
