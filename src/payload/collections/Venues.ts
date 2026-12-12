import type { CollectionConfig } from 'payload'
import { canWrite, canDelete, isAuthenticated, isHidden, withFieldPermissions } from '../access'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidateCache'

export const Venues: CollectionConfig = {
  slug: 'venues',
  labels: { singular: 'Salle', plural: 'Salles' },
  admin: {
    useAsTitle: 'short_name',
    defaultColumns: ['short_name', 'city', 'street', 'zip'],
    hidden: isHidden('venues'),
  },
  // Les adresses s'affichent sur /matchs : une salle corrigee ici doit y
  // arriver sans attendre.
  hooks: {
    afterChange: [revalidateAfterChange(['venues'])],
    afterDelete: [revalidateAfterDelete(['venues'])],
  },
  access: {
    read: isAuthenticated,
    create: canWrite('venues'),
    update: canWrite('venues'),
    delete: canDelete('venues'),
  },
  fields: withFieldPermissions('venues', [
    {
      name: 'short_name',
      type: 'text',
      required: true,
      label: 'Nom court',
    },
    {
      name: 'reference',
      type: 'text',
      label: 'Reference',
    },
    {
      name: 'street',
      type: 'text',
      label: 'Rue',
    },
    {
      name: 'street2',
      type: 'text',
      label: 'Numero',
    },
    {
      name: 'zip',
      type: 'text',
      label: 'Code postal',
    },
    {
      name: 'city',
      type: 'text',
      label: 'Ville',
    },
    {
      name: 'country',
      type: 'text',
      label: 'Pays',
    },
    {
      name: 'lffs_id',
      type: 'number',
      unique: true,
      label: 'LFFS ID',
    },
  ]),
}
