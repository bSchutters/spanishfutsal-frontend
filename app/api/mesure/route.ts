import { NextRequest, NextResponse } from 'next/server'

import { COOKIE_REPONSE, COOKIE_VISITEUR, DUREE_COOKIE_S, NUMERO_VALIDE } from '@/lib/cookiesDeMesure'

export const dynamic = 'force-dynamic'

/**
 * Retient la reponse au bandeau de mesure, dans un cookie pose par le serveur.
 *
 * Voir cookiesDeMesure.ts pour la raison. Rien n'est ecrit en base : la route
 * rend au navigateur ce qu'il vient d'envoyer, sous une forme que Safari
 * n'efface pas au bout d'une semaine. Le numero n'est garde qu'avec un « oui »,
 * et un « non » le retire.
 */
export async function POST(request: NextRequest) {
  const corps = await request.json().catch(() => null)
  const reponse = corps?.reponse
  const numero = String(corps?.numero ?? '')

  if (reponse !== 'oui' && reponse !== 'non') {
    return NextResponse.json({ error: 'Requete invalide' }, { status: 400 })
  }
  if (reponse === 'oui' && !NUMERO_VALIDE.test(numero)) {
    return NextResponse.json({ error: 'Requete invalide' }, { status: 400 })
  }

  const reglages = {
    path: '/',
    maxAge: DUREE_COOKIE_S,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  }

  const retour = NextResponse.json({ ok: true })
  retour.cookies.set(COOKIE_REPONSE, reponse, reglages)
  if (reponse === 'oui') retour.cookies.set(COOKIE_VISITEUR, numero, reglages)
  else retour.cookies.delete(COOKIE_VISITEUR)

  return retour
}
