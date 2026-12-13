import { NextResponse } from 'next/server'
import { getMatchs, matchsPublics } from '@/lib/getMatchs'

export const dynamic = 'force-static'
export const revalidate = false

// Le navigateur et le CDN gardent la reponse : revenir sur une saison deja
// consultee devient instantane. Cinq minutes cote navigateur, dix cote CDN,
// pour des donnees que le cron LFFS ne met a jour qu'une fois par jour.
const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
}

/**
 * Les matchs de la saison active, pour le retour du selecteur de saison sur
 * elle. Meme source et meme forme que la page : `getMatchs`, mise en cache
 * et invalidee par ses etiquettes. Cette route recopiait la requete.
 */
export async function GET() {
  try {
    const data = matchsPublics(await getMatchs())
    return NextResponse.json({ data }, { headers: CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching matches:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
