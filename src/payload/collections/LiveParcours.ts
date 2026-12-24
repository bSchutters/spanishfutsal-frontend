import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'

/**
 * Le chemin de chaque visite jusqu'au direct, une fiche par onglet et par match.
 *
 * `live-audience` dit qui a regarde. Cette collection dit le reste : qui a vu le
 * bandeau, qui a clique, qui n'a jamais eu l'image, et dans quelles conditions.
 *
 * L'appareil, la ville et le lien suivi restent grossiers et valent pour tous.
 * Seule l'identite durable, qui relie deux visites, attend un accord. L'adresse
 * IP n'est jamais enregistree ici.
 */
export const LiveParcours: CollectionConfig = {
  slug: 'live-parcours',
  labels: { singular: 'Parcours', plural: 'Parcours des directs' },
  admin: {
    useAsTitle: 'visiteur',
    defaultColumns: ['match', 'vu_le', 'systeme', 'ville'],
    hidden: ({ user }) => user?.role !== 'admin',
    description: 'Le chemin de chaque visite jusqu’au direct. Rien ne se saisit ici à la main.',
  },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'match', type: 'relationship', relationTo: 'matches', required: true, index: true, label: 'Rencontre' },
    // Le meme identifiant d'onglet que dans live-audience.
    { name: 'visiteur', type: 'text', required: true, index: true, label: 'Visiteur' },
    { name: 'durable', type: 'text', index: true, label: 'Identité durable' },
    { name: 'vu_le', type: 'date', required: true, label: 'Bandeau vu à' },
    // Une entree par ouverture du lecteur : { clic, image }, en ISO, `image` nul
    // si rien n'est jamais venu.
    { name: 'ouvertures', type: 'json', label: 'Ouvertures du lecteur' },
    { name: 'attente', type: 'number', defaultValue: 0, label: 'Temps passé en coupure (s)' },
    { name: 'pannes', type: 'number', defaultValue: 0, label: 'Coupures de plus de dix secondes' },
    { name: 'retard', type: 'number', label: 'Retard moyen sur le direct (s)' },
    { name: 'systeme', type: 'text', label: 'Système' },
    { name: 'navigateur', type: 'text', label: 'Navigateur' },
    { name: 'connexion', type: 'text', label: 'Connexion' },
    { name: 'ville', type: 'text', label: 'Ville approximative' },
    { name: 'lien', type: 'text', label: 'Lien suivi' },
  ],
}
