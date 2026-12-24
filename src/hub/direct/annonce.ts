import { lireLAnnonce } from "@/lib/annonceDeRetard";
import type { AnnonceDeRetard } from "@/lib/attenteDuDirect";
import { coupDEnvoi, FENETRE_APRES_MS } from "@/lib/fenetreDuMatch";
import { getMatchs } from "@/lib/getMatchs";

/**
 * L'annonce de retard, vue du Hub : la rencontre qu'elle peut concerner et ce
 * qui est affiche en ce moment.
 *
 * Module serveur (il lit les matchs et les parametres) : le composant du
 * panneau n'en importe que les types.
 */

export type RencontreAAnnoncer = {
  id: number;
  affiche: string;
  /** L'instant du coup d'envoi, en ISO. */
  debut: string;
  /** L'heure telle que la fiche la porte, « 22:00 ». */
  heure: string;
};

/**
 * La rencontre en cours, sinon la prochaine : la seule qu'on puisse annoncer
 * en retard. Une rencontre compte jusqu'a la fermeture de sa fenetre, la meme
 * que celle du direct, sauf si l'appelant la prolonge.
 */
export async function rencontreAAnnoncer(
  maintenant = Date.now(),
  apres = FENETRE_APRES_MS,
): Promise<RencontreAAnnoncer | null> {
  const matchs = await getMatchs();

  const suivante = matchs
    .filter((match) => match.date && match.time)
    .map((match) => ({ match, debut: coupDEnvoi(match.date, match.time) }))
    .filter(({ debut }) => !Number.isNaN(debut) && debut + apres > maintenant)
    .sort((a, b) => a.debut - b.debut)[0];

  if (!suivante) return null;

  return {
    id: suivante.match.id,
    affiche: `${suivante.match.homeTeam} - ${suivante.match.awayTeam}`,
    debut: new Date(suivante.debut).toISOString(),
    heure: suivante.match.time,
  };
}

/** L'annonce en place pour cette rencontre, ou null. Celle d'un match passe ne compte plus. */
export async function annonceEnPlace(rencontre: RencontreAAnnoncer | null): Promise<AnnonceDeRetard | null> {
  if (!rencontre) return null;
  const annonce = await lireLAnnonce();
  return annonce?.matchId === rencontre.id ? annonce : null;
}
