import { NextRequest, NextResponse } from 'next/server'

import { enregistrerBattement, enregistrerDepart } from '@/lib/audience'
import { essaiDuDirect, matchDEssaiActif } from '@/lib/essaiDuDirect'
import { dansLaFenetre } from '@/lib/fenetreDuMatch'
import { getMatchs } from '@/lib/getMatchs'
import { adresseIp, verifierLimite, type Limite } from '@/hub/limiteur'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

/**
 * Le signe de vie d'un spectateur.
 *
 * Publique par nature : elle est appelee par le lecteur de chaque visiteur,
 * toutes les quarante-cinq secondes, sans compte ni cookie. Elle n'accepte donc
 * qu'un identifiant de rencontre qui existe et dont la fenetre est ouverte,
 * faute de quoi elle deviendrait un moyen d'ecrire dans la base a volonte, tous
 * les jours de l'annee.
 */

/** Un identifiant tire au hasard par le navigateur, et rien d'autre. */
const VISITEUR_VALIDE = /^[a-z0-9]{8,64}$/

const PROVENANCES = ['direct', 'facebook', 'instagram', 'recherche', 'autre', 'interne']

/**
 * Nouvelles presences admises par heure depuis une meme adresse IP.
 *
 * L'identifiant de visiteur ne se verifie pas : sans cette borne, un script
 * en invente autant qu'il veut et le compteur de spectateurs ne veut plus rien
 * dire. Seule l'ouverture d'une presence est comptee, pas les battements qui
 * la prolongent. Soixante laisse large a une salle entiere sur le meme wifi,
 * pauses et retours compris.
 */
const LIMITE_PRESENCES: Limite = { max: 60, fenetreMs: 60 * 60 * 1000 }

/** Plafond des coupures declarees : au-dela, c'est une valeur fantaisiste. */
const COUPURES_MAX = 500

export async function POST(request: NextRequest) {
  try {
    const corps = await request.json()

    const matchId = Number(corps?.match)
    const visiteur = String(corps?.visiteur ?? '')

    // Tout le reste est facultatif et borne : cette route est publique, elle ne
    // fait confiance a rien de ce qu'on lui envoie.
    const largeur = Number(corps?.largeur)
    const coupures = Number(corps?.coupures)
    const source = String(corps?.source ?? 'direct')

    // Un depart n'a rien d'autre a dire que son existence : il ne mesure rien,
    // il annonce que la place est libre.
    if (corps?.depart) {
      await enregistrerDepart(matchId, visiteur)
      return NextResponse.json({ ok: true })
    }

    const durable = String(corps?.durable ?? '')

    const mesures = {
      // Le meme format que l'identifiant de session : tire au hasard, et rien
      // d'autre. Absent tant que le bandeau de mesure n'a pas ete ferme.
      durable: VISITEUR_VALIDE.test(durable) ? durable : null,
      mobile: Boolean(corps?.mobile),
      son: Boolean(corps?.son),
      pleinEcran: Boolean(corps?.pleinEcran),
      largeur: Number.isFinite(largeur) && largeur > 0 && largeur < 10_000 ? Math.round(largeur) : null,
      source: PROVENANCES.includes(source) ? source : 'direct',
      coupures: Number.isFinite(coupures) ? Math.min(Math.max(0, Math.round(coupures)), COUPURES_MAX) : 0,
    }

    if (!Number.isInteger(matchId) || !VISITEUR_VALIDE.test(visiteur)) {
      return NextResponse.json({ error: 'Requete invalide' }, { status: 400 })
    }

    // Le match d'essai n'est pas dans la liste publique : pendant un essai, et
    // seulement alors, il est accepte par ici.
    const match =
      (await getMatchs()).find((m) => m.id === matchId) ??
      ((await matchDEssaiActif())?.id === matchId ? await matchDEssaiActif() : undefined)
    if (!match) {
      return NextResponse.json({ error: 'Rencontre inconnue' }, { status: 404 })
    }

    if (!dansLaFenetre(match, Date.now()) && !(await horsFenetreAutorise())) {
      return NextResponse.json({ error: 'Hors fenetre' }, { status: 409 })
    }

    const ip = await adresseIp()
    await enregistrerBattement(matchId, visiteur, mesures, async () => {
      // Le plafond par adresse freine un abus, il ne doit jamais couter un
      // vrai spectateur : si son compteur est illisible ou refuse l'ecriture
      // (deux onglets qui s'ouvrent au meme instant), la presence est comptee.
      try {
        const payload = await getPayloadClient()
        return (await verifierLimite(payload, `site:audience:${ip}`, LIMITE_PRESENCES)).ok
      } catch (error) {
        console.error('Plafond des presences illisible :', error)
        return true
      }
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    // Un battement perdu ne vaut pas une erreur visible : le spectateur regarde
    // son match, le compteur se rattrapera au suivant.
    console.error('Battement non enregistre :', error)
    return NextResponse.json({ ok: false }, { status: 200 })
  }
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
