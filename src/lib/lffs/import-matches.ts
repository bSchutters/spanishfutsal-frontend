import type { Payload } from 'payload'
import { lffsGet } from './proxy'
import { upsertLffsUpdate } from './upsert-update'
import { ensureTeams } from './ensure-teams'

interface LffsGame {
  id: number
  home_team_name: string
  away_team_name: string
  home_score: number | null
  away_score: number | null
  venue_id: number | null
  venue_name: string | null
  serie_reference: string
  date: string | null
  time: string | null
}

export async function importMatches(payload: Payload) {
  try {
    await upsertLffsUpdate(payload, 'matches', { status: 'in_progress' })

    const seasonsResult = await payload.find({
      collection: 'seasons',
      where: { active: { equals: true } },
      limit: 1,
    })
    const season = seasonsResult.docs[0]

    if (!season) {
      await upsertLffsUpdate(payload, 'matches', {
        status: 'error',
        error_message: 'Aucune saison active trouvee',
      })
      return { success: false, error: 'No active season' }
    }

    const data = await lffsGet<{ elements?: LffsGame[] }>('game/byMyLeague', {
      season_id: String(season.season_id),
      club_id: '5075',
    })
    const matchs: LffsGame[] = Array.isArray(data.elements) ? data.elements : []

    if (matchs.length === 0) {
      await upsertLffsUpdate(payload, 'matches', { status: 'success', items_processed: 0 })
      return { success: true, created: 0, updated: 0 }
    }

    await ensureTeams(
      payload,
      matchs.flatMap((game) => [game.home_team_name, game.away_team_name])
    )

    // Batch-fetch existing matches for this season (#7 fix)
    const existingResult = await payload.find({
      collection: 'matches',
      where: { season: { equals: season.id } },
      limit: 1000,
    })
    // L identifiant LFFS est la seule cle stable : le nom des equipes change quand un
    // adversaire de coupe est designe, et la date n est fixee qu ensuite. La cle par
    // equipes ne sert qu a rattraper les matchs importes avant l ajout de ce champ.
    const existants = new Map<number, Record<string, unknown>>()
    const byLffsId = new Map<number, number>()
    const byTeams = new Map<string, number>()
    for (const doc of existingResult.docs) {
      const id = doc.id as number
      existants.set(id, doc as unknown as Record<string, unknown>)
      if (typeof doc.lffs_id === 'number') byLffsId.set(doc.lffs_id, id)
      else byTeams.set(`${doc.home_team}|${doc.away_team}`, id)
    }

    let created = 0
    let updated = 0
    let unchanged = 0

    for (const game of matchs) {
      const normalizedRef = normalizeSerie(game.serie_reference, season.serie_name)
      const teamsKey = `${game.home_team_name}|${game.away_team_name}`
      let existingId = byLffsId.get(game.id)
      if (existingId === undefined) {
        existingId = byTeams.get(teamsKey)
        if (existingId !== undefined) byTeams.delete(teamsKey)
      }

      const matchData: Record<string, unknown> = {
        lffs_id: game.id,
        home_team: game.home_team_name,
        away_team: game.away_team_name,
        score_home: game.home_score,
        score_away: game.away_score,
        venue_id: game.venue_id,
        venue_name: game.venue_name,
        serie_reference: normalizedRef,
        season: season.id,
      }
      if (game.date) matchData.date = game.date
      if (game.time) matchData.time = game.time

      if (existingId) {
        // L import tourne chaque jour et la plupart des matchs n ont pas bouge.
        // Chaque ecriture vide le cache des pages : on n ecrit que ce qui change.
        if (!aChange(existants.get(existingId), matchData)) {
          unchanged++
          continue
        }
        await payload.update({ collection: 'matches', id: existingId, data: matchData })
        updated++
      } else {
        await payload.create({ collection: 'matches', data: matchData })
        created++
      }
    }

    await upsertLffsUpdate(payload, 'matches', { status: 'success', items_processed: created + updated })
    console.log(`Matches imported: created=${created}, updated=${updated}, unchanged=${unchanged}`)
    return { success: true, created, updated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('Error importing matches:', msg)
    await upsertLffsUpdate(payload, 'matches', { status: 'error', error_message: msg })
    return { success: false, error: msg }
  }
}

/**
 * La fiche en base differe-t-elle de ce que la LFFS envoie ? La date et l heure
 * sont comparees sur leur partie utile : la base les rend sous une forme plus
 * longue (date ISO complete, heure avec secondes) que celle recue.
 */
export function aChange(
  existant: Record<string, unknown> | undefined,
  recu: Record<string, unknown>,
): boolean {
  if (!existant) return true

  return Object.entries(recu).some(([champ, valeur]) => {
    const actuelle = existant[champ]
    if (champ === 'date') return String(actuelle ?? '').slice(0, 10) !== String(valeur ?? '').slice(0, 10)
    if (champ === 'time') return String(actuelle ?? '').slice(0, 5) !== String(valeur ?? '').slice(0, 5)
    if (champ === 'season') {
      const id = actuelle && typeof actuelle === 'object' ? (actuelle as { id?: unknown }).id : actuelle
      return id !== valeur
    }
    return (actuelle ?? null) !== (valeur ?? null)
  })
}

function normalizeSerie(raw: string, leagueName?: string | null): string {
  const coupeCodes = ['BTCPRES', 'BTCPPRM']
  return coupeCodes.includes(raw) ? 'COUPE' : leagueName || raw
}
