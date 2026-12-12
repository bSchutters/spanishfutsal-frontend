/**
 * Le nom du club et celui du Hub, a un seul endroit. Ils etaient ecrits en
 * dur dans une quinzaine de fichiers : l'app installee, les notifications,
 * le bon de commande, les flux du calendrier.
 *
 * Le reglage « club_display_name » du Hub reste la source pour reconnaitre
 * le club dans les matchs de la LFFS : ces constantes sont ce qui s'affiche.
 */
export const NOM_DU_CLUB = "UD Asturiana";

/** Le sigle, la ou le nom entier ne tient pas : « UDA vs ROJHALAT ». */
export const SIGLE_DU_CLUB = "UDA";

export const NOM_DU_HUB = `Hub ${SIGLE_DU_CLUB}`;
