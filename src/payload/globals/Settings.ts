import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Parametres',
  access: {
    read: isAdmin,
    update: isAdmin,
  },
  fields: [
    {
      name: 'imports',
      type: 'checkbox',
      defaultValue: true,
      label: 'Auto-import actif',
    },
    {
      name: 'xbotgo_room',
      type: 'text',
      label: 'Salle de diffusion XbotGo',
      admin: {
        description:
          "Le lien de la salle du club, tel qu'il apparait dans leur application : https://cloud.xbotgo.net/live?userId=... Il ne change jamais, il se colle ici une seule fois et sert a toutes les rencontres. Le champ Lien Live d'un match reste prioritaire, pour la rencontre exceptionnelle diffusee ailleurs.",
      },
    },
    {
      name: 'force_live_check',
      type: 'checkbox',
      defaultValue: false,
      label: 'Verifier le direct XbotGo maintenant',
      admin: {
        description:
          "Le site ne cherche une diffusion qu'autour du coup d'envoi. Cochez cette case pour qu'il interroge tout de suite la salle XbotGo du prochain match, le temps d'un essai en arrivant. Sans effet sur YouTube, dont la recherche reste limitee a sa fenetre pour ne pas gaspiller le quota. Pensez a decocher ensuite.",
      },
    },
    // L'annonce du direct. Elle se regle depuis le Hub, page Retard du module
    // Direct : ces quatre champs ne sont que l'endroit ou elle est gardee.
    {
      name: 'live_delay_match',
      type: 'number',
      label: 'Annonce de retard : rencontre',
      admin: {
        description:
          "L'identifiant de la rencontre dont le direct est annonce en retard. Se regle depuis le Hub, page Direct. Vide : aucune annonce.",
      },
    },
    {
      name: 'live_delay_time',
      type: 'text',
      label: 'Annonce de retard : nouvelle heure',
    },
    {
      name: 'live_delay_message',
      type: 'text',
      label: 'Annonce de retard : message',
    },
    {
      name: 'live_delay_kind',
      type: 'text',
      label: 'Annonce de retard : genre',
      admin: {
        description: 'arrive, incertain ou annule. Se regle depuis le Hub.',
      },
    },
    {
      name: 'replays_auto',
      type: 'checkbox',
      defaultValue: false,
      label: 'Rattrapage automatique des replays',
      admin: {
        description:
          "Une fois par jour, cherche sur la chaine YouTube du club la video de chaque rencontre jouee dont le champ Lien Replay est encore vide, et le remplit. La reconnaissance se fait sur le nom de l'adversaire, et sur la date quand elle est ecrite dans le titre. Laisse decoche, rien n'est ecrit dans les fiches de match.",
      },
    },
    {
      name: 'lffs_token',
      type: 'text',
      label: 'Token LFFS (manuel)',
      admin: {
        description: 'Laisser vide pour utiliser le scraping automatique du token.',
      },
    },
    {
      name: 'cached_lffs_token',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'cached_lffs_token_at',
      type: 'text',
      admin: { hidden: true },
    },
  ],
}
