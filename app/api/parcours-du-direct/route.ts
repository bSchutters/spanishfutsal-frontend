import { NextRequest, NextResponse } from 'next/server'

import { adresseIp, verifierLimite, type Limite } from '@/hub/limiteur'
import { navigateurDe, systemeDe } from '@/lib/appareil'
import { lireLeParcours } from '@/lib/parcoursRecu'
import { getPayloadClient } from '@/lib/payload'
import { refusDeMesure } from '@/lib/rencontreMesurable'

export const dynamic = 'force-dynamic'

/** Nouvelles fiches admises par heure depuis une meme adresse, comme pour les presences. */
const LIMITE_PARCOURS: Limite = { max: 60, fenetreMs: 60 * 60 * 1000 }

/** Une table qui ne grossit plus au-dela, quoi qu'on nous envoie. */
const PLAFOND = 5000

/** La ville que Vercel deduit de la connexion. L'adresse elle-meme n'est pas gardee. */
function villeDe(request: NextRequest): string | null {
  try {
    return decodeURIComponent(request.headers.get('x-vercel-ip-city') ?? '').slice(0, 80) || null
  } catch {
    return null
  }
}

/**
 * Le chemin d'une visite jusqu'au direct, voir la collection live-parcours.
 *
 * Le navigateur envoie a chaque fois l'etat complet de son onglet, et la fiche
 * est remplacee : un envoi perdu se rattrape au suivant, un envoi double ne
 * change rien.
 *
 * L'adresse differe du nom de la collection : la meme masquerait celle de
 * Payload, et l'admin ne pourrait plus supprimer de fiches.
 */
export async function POST(request: NextRequest) {
  try {
    const parcours = lireLeParcours(await request.json().catch(() => null), Date.now())
    if (!parcours) return NextResponse.json({ error: 'Requete invalide' }, { status: 400 })

    const refus = await refusDeMesure(parcours.matchId)
    if (refus) return NextResponse.json({ error: refus.erreur }, { status: refus.statut })

    const payload = await getPayloadClient()
    const agent = request.headers.get('user-agent') ?? ''

    const donnees = {
      vu_le: parcours.vuLe,
      ouvertures: parcours.ouvertures,
      attente: parcours.attente,
      pannes: parcours.pannes,
      retard: parcours.retard,
      // Seul ce numero relie deux visites : il est absent apres un refus. Le
      // reste ne decrit qu'un onglet, par grandes familles, et vaut pour tous.
      durable: parcours.durable,
      systeme: systemeDe(agent),
      navigateur: navigateurDe(agent),
      connexion: parcours.connexion,
      ville: villeDe(request),
      lien: parcours.lien,
    }

    const { docs } = await payload.find({
      collection: 'live-parcours',
      where: { and: [{ match: { equals: parcours.matchId } }, { visiteur: { equals: parcours.visiteur } }] },
      limit: 1,
      depth: 0,
    })

    if (docs[0]) {
      await payload.update({ collection: 'live-parcours', id: docs[0].id, data: donnees })
      return NextResponse.json({ ok: true })
    }

    const { totalDocs } = await payload.count({
      collection: 'live-parcours',
      where: { match: { equals: parcours.matchId } },
    })
    if (totalDocs >= PLAFOND) return NextResponse.json({ ok: false })

    const { ok } = await verifierLimite(payload, `site:parcours:${await adresseIp()}`, LIMITE_PARCOURS).catch(() => ({
      ok: true,
    }))
    if (!ok) return NextResponse.json({ ok: false })

    await payload.create({
      collection: 'live-parcours',
      data: { match: parcours.matchId, visiteur: parcours.visiteur, ...donnees },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    // Une mesure perdue ne vaut pas une erreur visible.
    console.error('Parcours non enregistre :', error)
    return NextResponse.json({ ok: false })
  }
}
