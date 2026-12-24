import { NextRequest, NextResponse } from 'next/server'

import { COOKIE_REPONSE, COOKIE_VISITEUR, DUREE_COOKIE_S, NUMERO_VALIDE } from '@/lib/cookiesDeMesure'

export const dynamic = 'force-dynamic'

/**
 * Garde le numero du visiteur et sa reponse au bandeau dans des cookies poses
 * par le serveur, que Safari n'efface pas au bout d'une semaine (voir
 * cookiesDeMesure.ts). Rien n'est ecrit en base. Un « non » retire le numero.
 */
export async function POST(request: NextRequest) {
  const corps = await request.json().catch(() => null)
  const reponse = corps?.reponse ?? null
  const numero = String(corps?.numero ?? '')

  if (reponse !== null && reponse !== 'oui' && reponse !== 'non') {
    return NextResponse.json({ error: 'Requete invalide' }, { status: 400 })
  }
  if (reponse !== 'non' && !NUMERO_VALIDE.test(numero)) {
    return NextResponse.json({ error: 'Requete invalide' }, { status: 400 })
  }

  const reglages = {
    path: '/',
    maxAge: DUREE_COOKIE_S,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  }

  const retour = NextResponse.json({ ok: true })
  if (reponse) retour.cookies.set(COOKIE_REPONSE, reponse, reglages)
  if (reponse !== 'non') retour.cookies.set(COOKIE_VISITEUR, numero, reglages)
  else retour.cookies.delete(COOKIE_VISITEUR)

  return retour
}
