/**
 * Telecharge un morceau du site en insistant.
 *
 * Le lecteur du direct n'est demande qu'au clic sur « Regarder ». Si la connexion
 * saute a cet instant, un import ordinaire echoue pour de bon et la page entiere
 * tombe en erreur. Ici, on reessaie avant de renoncer.
 */
const DELAIS_MS = [1_000, 2_000, 4_000, 8_000, 8_000];

export async function avecReprise<T>(
  telecharger: () => Promise<T>,
  delais: readonly number[] = DELAIS_MS,
): Promise<T> {
  for (const delai of delais) {
    try {
      return await telecharger();
    } catch {
      await new Promise((suite) => setTimeout(suite, delai));
    }
  }

  return telecharger();
}
