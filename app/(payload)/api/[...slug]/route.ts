/* Genere par Payload a l'origine. La connexion par l'API y recoit la meme limite que celle du Hub. */
import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_OPTIONS, REST_PATCH, REST_POST, REST_PUT } from '@payloadcms/next/routes'

import { adresseIp, LIMITE_CONNEXION, limiteAtteinte, verifierLimite } from '@/hub/limiteur'
import { getPayloadClient } from '@/lib/payload'

const post = REST_POST(config)

export const GET = REST_GET(config)
/**
 * Sans cette limite, /api/users/login laissait essayer des mots de passe
 * sans le frein que la page de connexion du Hub pose par adresse.
 */
export const POST: typeof post = async (request, contexte) => {
  if (!new URL(request.url).pathname.endsWith('/users/login')) return post(request, contexte)
  const payload = await getPayloadClient()
  const cle = `hub:connexion:${await adresseIp()}`
  if (await limiteAtteinte(payload, cle, LIMITE_CONNEXION)) {
    return Response.json({ errors: [{ message: 'Trop de tentatives. Reessayez dans un quart d heure.' }] }, { status: 429 })
  }
  const reponse = await post(request, contexte)
  if (reponse.status === 401) await verifierLimite(payload, cle, LIMITE_CONNEXION)
  return reponse
}
export const DELETE = REST_DELETE(config)
export const PATCH = REST_PATCH(config)
export const PUT = REST_PUT(config)
export const OPTIONS = REST_OPTIONS(config)
