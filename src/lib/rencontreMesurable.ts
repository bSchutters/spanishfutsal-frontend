import { essaiDuDirect, matchDEssaiActif } from './essaiDuDirect'
import { dansLaFenetre } from './fenetreDuMatch'
import { getMatchs } from './getMatchs'
import { getPayloadClient } from './payload'

/**
 * La rencontre accepte-t-elle des mesures en ce moment ?
 *
 * Partage par les deux routes publiques qui ecrivent des traces : elles
 * n'acceptent qu'une rencontre qui existe et dont la fenetre est ouverte.
 */
export async function refusDeMesure(matchId: number): Promise<{ erreur: string; statut: number } | null> {
  // Le match d'essai n'est pas dans la liste publique : pendant un essai, et
  // seulement alors, il est accepte par ici.
  let match = (await getMatchs()).find((m) => m.id === matchId)
  if (!match) {
    const essai = await matchDEssaiActif()
    if (essai?.id === matchId) match = essai
  }
  if (!match) return { erreur: 'Rencontre inconnue', statut: 404 }

  if (!dansLaFenetre(match, Date.now()) && !(await horsFenetreAutorise())) {
    return { erreur: 'Hors fenetre', statut: 409 }
  }

  return null
}

/**
 * La case des parametres, lue seulement hors fenetre.
 *
 * Elle sert aux essais sur place, ou le comptage doit marcher comme un soir de
 * match. En fenetre, la question ne se pose pas : c'est ce qui evite une lecture
 * des parametres a chaque battement de chaque spectateur.
 */
async function horsFenetreAutorise(): Promise<boolean> {
  // Le meme essai du direct que la route du direct, salle ou flux public, en
  // developpement seulement : sans lui, le compteur resterait a zero pendant
  // qu'on eprouve le lecteur.
  if (await essaiDuDirect()) return true

  return verificationForcee()
}

async function verificationForcee(): Promise<boolean> {
  try {
    const payload = await getPayloadClient()
    const parametres = await payload.findGlobal({ slug: 'settings' })
    return Boolean(parametres?.force_live_check)
  } catch {
    return false
  }
}
