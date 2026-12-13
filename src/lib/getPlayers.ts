import { unstable_cache } from 'next/cache'
import { VERSION_CACHE_MEDIAS } from './versionCache'
import { getPayloadClient } from './payload'
import type { Poste } from './postes'
import { statsDuJoueur, type FeuilleDeMatch, type StatsDeSaison } from './statsJoueur'

/**
 * Ce que le site lit d'une fiche joueur. Payload rend ses documents sans type
 * precis : ils sont ramenes a cette forme une fois, a la sortie de la base, et
 * tout ce qui suit est verifie par le compilateur.
 */
type FicheJoueur = {
  id: number
  prenom: string
  nom: string
  numero: number
  poste: Poste | null
  photo: { url: string | null } | null
  actif: boolean
  capitaine: boolean
}

type JoueurEnCache = FicheJoueur & { stats: StatsDeSaison | null }

function ficheJoueur(doc: Record<string, unknown>): FicheJoueur {
  const photo = doc.photo
  const url =
    photo && typeof photo === 'object' ? (photo as { url?: string | null }).url ?? null : null

  return {
    id: doc.id as number,
    prenom: (doc.prenom as string) ?? '',
    nom: (doc.nom as string) ?? '',
    numero: doc.numero as number,
    poste: (doc.poste as Poste | null | undefined) ?? null,
    photo: photo && typeof photo === 'object' ? { url } : null,
    actif: Boolean(doc.actif),
    capitaine: Boolean(doc.capitaine),
  }
}

/**
 * Source unique de l'effectif et de ses statistiques. La page la lit
 * directement, ce qui met les joueurs dans le HTML des la premiere frame.
 */
async function getPlayersWithStats(): Promise<JoueurEnCache[]> {
  const payload = await getPayloadClient()

  const seasonsResult = await payload.find({
    collection: 'seasons',
    where: { active: { equals: true } },
    limit: 1,
  })
  const activeSeason = seasonsResult.docs[0]

  const playersResult = await payload.find({
    collection: 'players',
    limit: 1000,
    where: { actif: { equals: true } },
    depth: 1,
  })

  let matchs: FeuilleDeMatch[] = []
  if (activeSeason) {
    const matchesResult = await payload.find({
      collection: 'matches',
      where: { season: { equals: activeSeason.id } },
      limit: 1000,
      depth: 2,
    })
    matchs = matchesResult.docs as FeuilleDeMatch[]
  }

  const actifs = playersResult.docs.map((doc) => {
    const fiche = ficheJoueur(doc)
    return { ...fiche, stats: statsDuJoueur(fiche, matchs) }
  })

  const inactiveResult = await payload.find({
    collection: 'players',
    limit: 1000,
    where: { actif: { equals: false } },
    depth: 1,
  })

  const anciens = inactiveResult.docs.map((doc) => ({ ...ficheJoueur(doc), stats: null }))

  return [...actifs, ...anciens]
}

export const getPlayers = unstable_cache(getPlayersWithStats, ['players-page', VERSION_CACHE_MEDIAS], {
  tags: ['players', 'matches'],
})

export type PlayerStats = {
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  matchesPlayed: number
  cleanSheets: number
}

export type Player = {
  id: number
  prenom: string
  nom: string
  photo: string
  numero: number
  stats: PlayerStats
  actif: boolean
  capitaine: boolean
  poste: Poste | null
  isGoalkeeper: boolean
}

const NO_STATS: PlayerStats = {
  goals: 0,
  assists: 0,
  yellowCards: 0,
  redCards: 0,
  matchesPlayed: 0,
  cleanSheets: 0,
}

/**
 * Mise en forme pour l'affichage : photo de repli, statistiques toujours
 * presentes, pour que la page /equipe et l'accueil montrent les memes joueurs.
 */
export async function getPlayersForDisplay(): Promise<Player[]> {
  const players = await getPlayers()

  return players.map((p) => ({
    id: p.id,
    nom: p.nom,
    prenom: p.prenom,
    photo: p.photo?.url || '/assets/images/webp/placeholder.webp',
    numero: p.numero,
    poste: p.poste,
    stats: p.stats
      ? {
          goals: p.stats.goals,
          assists: p.stats.assists,
          yellowCards: p.stats.yellowCards,
          redCards: p.stats.redCards,
          matchesPlayed: p.stats.matchesPlayed,
          cleanSheets: p.stats.cleanSheets,
        }
      : NO_STATS,
    actif: p.actif,
    capitaine: p.capitaine,
    isGoalkeeper: p.stats?.isGoalkeeper || p.poste === 'Gardien',
  }))
}
