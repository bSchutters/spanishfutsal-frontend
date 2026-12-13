import { Forbidden, type Access, type CollectionConfig } from 'payload'

import { accesHub, champAdmin, estAdmin } from '@/hub/droits'
import { estAdressePush } from '@/hub/rappels/adresse-push'
import { adminHub } from './partage'

/** Chacun ne voit et ne gere que ses propres appareils. */
const sienOuAdmin: Access = ({ req: { user } }) => {
  if (estAdmin(user)) return true
  if (!user) return false
  return { user: { equals: user.id } }
}

/**
 * Un abonnement par appareil et par personne : l'adresse a laquelle le
 * service push du navigateur accepte nos notifications, avec ses cles.
 */
export const PushSubscriptions: CollectionConfig = {
  slug: 'push-subscriptions',
  labels: { singular: 'Abonnement push', plural: 'Abonnements push' },
  admin: {
    ...adminHub,
    useAsTitle: 'endpoint',
    defaultColumns: ['user', 'user_agent', 'last_success', 'createdAt'],
    description: 'Les appareils abonnes aux notifications du Hub. Rien ne se saisit ici a la main.',
  },
  access: {
    read: sienOuAdmin,
    create: accesHub,
    update: sienOuAdmin,
    delete: sienOuAdmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation === 'create' && req.user && !estAdmin(req.user)) {
          data.user = req.user.id
          // Le meme plafond que dans le Hub, pour qui passerait par l'API.
          const { totalDocs } = await req.payload.count({ collection: 'push-subscriptions', where: { user: { equals: req.user.id } }, req })
          if (totalDocs >= 20) throw new Forbidden()
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      label: 'Utilisateur',
      // Fixe a la creation : un membre ne passe pas son appareil au compte
      // d'un autre pour recevoir ses notifications.
      access: { update: champAdmin },
    },
    {
      name: 'endpoint',
      type: 'text',
      required: true,
      unique: true,
      label: 'Adresse',
      maxLength: 2000,
      validate: (valeur: unknown) => estAdressePush(valeur) || "Cette adresse n'est pas celle d'un service de notifications.",
    },
    {
      name: 'keys',
      type: 'group',
      label: 'Cles',
      fields: [
        { name: 'p256dh', type: 'text', required: true, label: 'p256dh', maxLength: 200 },
        { name: 'auth', type: 'text', required: true, label: 'auth', maxLength: 100 },
      ],
    },
    { name: 'user_agent', type: 'text', label: 'Navigateur' },
    {
      name: 'last_success',
      type: 'date',
      label: 'Dernier envoi reussi',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
