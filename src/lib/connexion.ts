/**
 * La connexion du spectateur suit-elle le direct ?
 *
 * Un morceau du match qui met plus longtemps a arriver qu'a etre regarde, c'est
 * une image qui va s'arreter, et le debit de la personne en est la cause. Une
 * panne de la salle ne ressemble pas a cela : les morceaux manquent, mais ceux
 * qui existent arrivent vite.
 *
 * Fonction pure, sans navigateur : la regle se verifie a sec.
 */

/** Nombre de morceaux regardes ensemble : un seul retard ne prouve rien. */
const MORCEAUX = 3;

// Deux seuils, pour que la phrase ne clignote pas quand le debit est limite.
const LENTE_AU_DELA = 1;
const RETABLIE_SOUS = 0.7;

/** A ce point, un seul morceau suffit : en attendre trois prendrait une minute. */
const TRES_LENT = 2.5;

export function suivreLaConnexion() {
  let derniers: number[] = [];
  let lente = false;

  return {
    /** Un morceau est arrive. Rend vrai tant que la connexion est trop lente. */
    recu(telechargementMs: number, dureeMs: number): boolean {
      if (!(dureeMs > 0) || !(telechargementMs >= 0)) return lente;

      const rapport = telechargementMs / dureeMs;
      derniers = [...derniers, rapport].slice(-MORCEAUX);
      if (rapport > TRES_LENT) lente = true;
      if (derniers.length < MORCEAUX) return lente;

      const moyenne = derniers.reduce((a, b) => a + b, 0) / MORCEAUX;
      if (moyenne > LENTE_AU_DELA) lente = true;
      else if (moyenne < RETABLIE_SOUS) lente = false;

      return lente;
    },
  };
}
