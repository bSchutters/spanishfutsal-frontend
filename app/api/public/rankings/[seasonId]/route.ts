import { NextResponse } from 'next/server'
import { getRankings } from '@/lib/getRankings'
import { lireSaisonPublique } from '@/lib/saisonPublique'

// Le navigateur et le CDN gardent la reponse : revenir sur une saison deja
// consultee devient instantane. Cinq minutes cote navigateur, dix cote CDN,
// pour des donnees que le cron LFFS ne met a jour qu'une fois par jour.
const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
}

/**
 * Le classement d'une saison, pour le selecteur de saison. Meme source et meme
 * forme que la page : `getRankings`, mise en cache par saison.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ seasonId: string }> },
) {
  try {
    const { seasonId } = await params
    const id = await lireSaisonPublique(seasonId)
    if (id === null) {
      return NextResponse.json({ error: 'Saison inconnue' }, { status: 404 })
    }

    const data = await getRankings(id)
    return NextResponse.json({ data }, { headers: CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching rankings by season:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
