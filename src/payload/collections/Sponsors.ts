import type { CollectionConfig } from 'payload'
import { canWrite, canDelete, isAuthenticated, isHidden, withFieldPermissions } from '../access'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidateCache'

export const Sponsors: CollectionConfig = {
  slug: 'sponsors',
  labels: { singular: 'Sponsor', plural: 'Sponsors' },
  // Ajoute une poignee de glisser-deposer dans la liste : l'ordre defini a la souris
  // est celui de la page /sponsors. Marque experimental par Payload en 3.79.
  orderable: true,
  hooks: {
    afterChange: [revalidateAfterChange(['sponsors'])],
    afterDelete: [revalidateAfterDelete(['sponsors'])],
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'type', 'sector', 'active'],
    description:
      "Glissez les lignes pour changer l'ordre d'affichage sur la page sponsors, cliquez sur un sponsor pour le modifier.",
    components: {
      beforeListTable: ['@/payload/components/SponsorStatusTabs'],
    },
    // Sans vue explicite dans l'URL, la liste s'ouvre sur les sponsors actifs,
    // qui est l'onglet par defaut.
    // Des qu'un onglet passe son propre `where`, ce filtre par defaut s'efface
    // pour ne pas se cumuler avec lui.
    baseFilter: ({ req }) => {
      const keys = Array.from(req.searchParams.keys())
      const hasExplicitView = keys.some((key) => key.startsWith('where'))

      return hasExplicitView ? null : { active: { equals: true }, type: { equals: 'sponsor' } }
    },
    hidden: isHidden('sponsors'),
  },
  access: {
    read: isAuthenticated,
    create: canWrite('sponsors'),
    update: canWrite('sponsors'),
    delete: canDelete('sponsors'),
  },
  fields: withFieldPermissions('sponsors', [
    {
      name: 'name',
      type: 'text',
      required: true,
      // Garde-fou contre un texte colle par erreur, large pour tout vrai nom.
      maxLength: 120,
      label: 'Nom du sponsor',
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'sponsor',
      label: 'Type',
      options: [
        { label: 'Sponsor', value: 'sponsor' },
        { label: 'Partenaire', value: 'partner' },
      ],
      admin: {
        description: 'Determine la section dans laquelle il apparait sur la page.',
      },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Logo',
    },
    {
      name: 'logo_on_light',
      type: 'checkbox',
      defaultValue: false,
      label: 'Logo sur fond clair',
      admin: {
        description:
          'A cocher si le logo est fonce et devient illisible sur le fond sombre du site. Une plaque blanche est alors placee derriere.',
      },
    },
    {
      name: 'sector',
      type: 'text',
      maxLength: 80,
      label: "Secteur d'activite",
      admin: {
        description: 'Affiche comme etiquette sur la fiche. Par exemple : restauration, batiment, assurance.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      maxLength: 1000,
      label: 'Description',
      admin: {
        description: 'Quelques lignes de presentation, affichees sous le logo.',
      },
    },
    {
      name: 'links',
      type: 'group',
      label: 'Liens',
      admin: {
        description: "Seuls les liens remplis apparaissent sur la page. Laissez vide ce que le sponsor n'a pas.",
      },
      fields: [
        { name: 'website', type: 'text', label: 'Site web' },
        { name: 'facebook', type: 'text', label: 'Facebook' },
        { name: 'instagram', type: 'text', label: 'Instagram' },
        { name: 'linkedin', type: 'text', label: 'LinkedIn' },
        { name: 'tiktok', type: 'text', label: 'TikTok' },
        { name: 'youtube', type: 'text', label: 'YouTube' },
        { name: 'x', type: 'text', label: 'X (Twitter)' },
        {
          name: 'email',
          type: 'email',
          label: 'Adresse e-mail',
          admin: {
            description: "Affichee comme un lien d'ecriture directe, en dernier dans la liste.",
          },
        },
      ],
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      label: 'Actif',
    },
    {
      name: 'url',
      type: 'text',
      label: 'Lien vers le site (ancien champ)',
      admin: {
        hidden: true,
        disableListColumn: true,
        disableListFilter: true,
        description: 'Remplace par Liens > Site web. Conserve pour ne pas perdre les valeurs existantes.',
      },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      label: "Ordre d'affichage",
      admin: {
        hidden: true,
        disableListColumn: true,
        disableListFilter: true,
        description: 'Remplace par le glisser-deposer. Conserve pour ne pas perdre les valeurs existantes.',
      },
    },
  ]),
}
