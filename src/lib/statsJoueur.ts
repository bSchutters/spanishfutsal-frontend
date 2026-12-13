/**
 * Les statistiques d'un joueur sur une saison, a partir des feuilles de match.
 *
 * Fonction pure, sans base : c'est ici que se decide ce qu'affiche la page
 * /equipe, et c'est ce que couvrent les tests.
 */

/** Une ligne de feuille de match, telle que la base la rend. */
export type LigneDeFeuille = {
  /** Le joueur : son identifiant, ou sa fiche quand la relation est peuplee. */
  joueur?: number | string | { id: number | string } | null;
  goals?: number | null;
  assists?: number | null;
  yellow_cards?: number | null;
  red_cards?: number | null;
  clean_sheet?: boolean | null;
};

/** Ce que le calcul lit d'une rencontre. */
export type FeuilleDeMatch = {
  field_players_stats?: LigneDeFeuille[] | null;
  goalkeeper_stats?: LigneDeFeuille[] | null;
};

export type StatsDeSaison = {
  matchesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
  isGoalkeeper: boolean;
};

function ligneDuJoueur(
  lignes: LigneDeFeuille[] | null | undefined,
  joueurId: number | string,
): LigneDeFeuille | undefined {
  return lignes?.find((ligne) => {
    const id =
      typeof ligne.joueur === "object" && ligne.joueur !== null
        ? ligne.joueur.id
        : ligne.joueur;
    return id === joueurId;
  });
}

export function statsDuJoueur(
  joueur: { id: number | string; poste?: string | null },
  matchs: FeuilleDeMatch[],
): StatsDeSaison {
  const stats: StatsDeSaison = {
    matchesPlayed: 0,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    cleanSheets: 0,
    isGoalkeeper: joueur.poste === "Gardien",
  };

  for (const match of matchs) {
    const champ = ligneDuJoueur(match.field_players_stats, joueur.id);
    const gardien = ligneDuJoueur(match.goalkeeper_stats, joueur.id);

    for (const ligne of [champ, gardien]) {
      if (!ligne) continue;
      stats.goals += ligne.goals || 0;
      stats.assists += ligne.assists || 0;
      stats.yellowCards += ligne.yellow_cards || 0;
      stats.redCards += ligne.red_cards || 0;
    }

    if (gardien) {
      stats.isGoalkeeper = true;
      if (gardien.clean_sheet) stats.cleanSheets++;
    }

    // Un joueur inscrit a la fois comme joueur de champ et comme gardien de la
    // meme rencontre (une mi-temps a chaque poste) a joue un match, pas deux :
    // ses buts et cartons s'additionnent, le match ne compte qu'une fois.
    if (champ || gardien) stats.matchesPlayed++;
  }

  return stats;
}
