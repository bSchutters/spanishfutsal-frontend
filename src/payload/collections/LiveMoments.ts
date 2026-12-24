import type { CollectionConfig } from 'payload'
import { GENRES_MOMENT, LIBELLES_MOMENT } from '@/hub/direct/moments'
import { isAdmin } from '../access'

/**
 * Les moments d'un match filme : buts, mi-temps, reprise, fin.
 *
 * Notes d'un geste depuis le Hub, module Direct, pour lire l'audience en face
 * de ce qui se passait sur le terrain. La federation ne donne aucune minute.
 */
export const LiveMoments: CollectionConfig = {
  slug: 'live-moments',
  labels: { singular: 'Moment', plural: 'Moments des directs' },
  admin: {
    useAsTitle: 'genre',
    defaultColumns: ['match', 'genre', 'instant'],
    hidden: ({ user }) => user?.role !== 'admin',
    description: 'Se notent depuis le Hub, module Direct.',
  },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true, label: 'Rencontre' },
    {
      name: 'genre',
      type: 'select',
      required: true,
      options: GENRES_MOMENT.map((value) => ({ value, label: LIBELLES_MOMENT[value] })),
      label: 'Moment',
    },
    { name: 'instant', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime' } }, label: 'Heure' },
  ],
}
