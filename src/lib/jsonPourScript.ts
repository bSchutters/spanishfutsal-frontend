/**
 * Du JSON a ecrire dans une balise <script>. JSON.stringify laisse passer
 * `<` : une valeur qui contient `</script>` fermait la balise et en ouvrait
 * une autre, executee par le navigateur. Les caracteres qui comptent pour le
 * HTML sortent donc en echappement Unicode, que JSON lit pareil.
 */
export function jsonPourScript(donnees: unknown): string {
  return JSON.stringify(donnees)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
