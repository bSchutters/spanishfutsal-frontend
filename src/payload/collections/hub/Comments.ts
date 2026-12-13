import { Forbidden, type Access, type CollectionConfig } from 'payload'

import { estAdmin, lectureModule, peutLire } from '@/hub/droits'
import { adminHub } from './partage'

/** L'auteur retouche ou retire son commentaire, l'administrateur retire n'importe lequel. */
const auteurOuAdmin: Access = ({ req: { user } }) => {
  if (estAdmin(user)) return true
  // Un membre qui a perdu le calendrier ne touche plus a ses anciens commentaires.
  if (!user || !peutLire(user, 'calendar')) return false
  return { author: { equals: user.id } }
}

/**
 * Un commentaire se pose sur un evenement ou sur une idee. L'auteur est fixe
 * a la creation depuis la session, jamais depuis les donnees envoyees.
 */
export const Comments: CollectionConfig = {
  slug: 'comments',
  labels: { singular: 'Commentaire', plural: 'Commentaires' },
  admin: {
    ...adminHub,
    useAsTitle: 'content',
    defaultColumns: ['content', 'author', 'target', 'createdAt'],
  },
  access: {
    read: lectureModule('calendar'),
    create: lectureModule('calendar'),
    update: auteurOuAdmin,
    delete: auteurOuAdmin,
  },
  hooks: {
    beforeValidate: [
      // On ne commente que ce qu'on a le droit de lire. Le Hub le verifiait
      // dans son action ; l'API de Payload, elle, acceptait n'importe quelle cible.
      async ({ data, req, operation }) => {
        if (operation !== 'create' || !req.user || estAdmin(req.user)) return data
        const cible = data?.target as { relationTo?: 'events' | 'ideas'; value?: unknown } | undefined
        const id = typeof cible?.value === 'object' && cible.value !== null ? (cible.value as { id?: unknown }).id : cible?.value
        if (!cible?.relationTo || (typeof id !== 'number' && typeof id !== 'string')) throw new Forbidden()
        const lisible = await req.payload
          .findByID({ collection: cible.relationTo, id, depth: 0, overrideAccess: false, user: req.user, req, disableErrors: true })
          .catch(() => null)
        if (!lisible) throw new Forbidden()
        return data
      },
    ],
    beforeChange: [
      ({ data, req, operation }) => {
        if (operation === 'create' && req.user) {
          data.author = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'target',
      type: 'relationship',
      relationTo: ['events', 'ideas'],
      required: true,
      index: true,
      label: 'Cible',
      // Un commentaire ne change pas de cible apres coup.
      access: { update: () => false },
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      label: 'Auteur',
      access: { update: () => false },
      admin: { readOnly: true },
    },
    { name: 'content', type: 'textarea', required: true, label: 'Contenu', maxLength: 2000 },
  ],
}
