import { unstable_cache } from "next/cache";
import { VERSION_CACHE_MEDIAS } from "./versionCache";
import { getCompetitionName } from "./getCompetitionName";
import { getTeamsIndex } from "./getTeamsIndex";
import { adressesDesSalles, type VenueAddress } from "./getVenues";
import { getPayloadClient } from "./payload";
import { resolveTeam } from "./teams";

export type Match = {
  id: number;
  date: string;
  time: string;
  homeTeam: string;
  homeTeamLogo: string;
  homeIsClub: boolean;
  awayTeam: string;
  awayTeamLogo: string;
  awayIsClub: boolean;
  homeScore: number;
  awayScore: number;
  /** Gagne par forfait : c'est l'adversaire qui ne s'est pas presente. */
  forfait: boolean;
  venueId: number;
  venueName: string;
  /** `null` quand la salle n'est pas en base ou n'a pas d'adresse. */
  venueAddress: VenueAddress | null;
  serieReference: string;
  competitionName: string;
  liveLink: string;
  replayLink: string;
};

/**
 * Ce que le navigateur recoit d'un match. Le lien du direct designe la salle de
 * diffusion : seul le serveur en a besoin (voir la route du direct). Les pages
 * n'en gardent qu'un oui ou non, pour qu'il ne parte pas dans le HTML.
 */
export type MatchPublic = Omit<Match, "liveLink"> & { hasLiveLink: boolean };

export function matchsPublics(matchs: Match[]): MatchPublic[] {
  return matchs.map(({ liveLink, ...reste }) => ({
    ...reste,
    hasLiveLink: Boolean(liveLink),
  }));
}

/**
 * Source unique des matchs, partagee par la page et par la route publique. La
 * page la lit directement, ce qui met le calendrier dans le HTML des la
 * premiere frame ; la route ne sert plus qu'au changement de saison.
 */
async function fetchMatchs(seasonId?: number | null): Promise<Match[]> {
  const payload = await getPayloadClient();

  const season = seasonId
    ? await payload.findByID({ collection: "seasons", id: seasonId })
    : (
        await payload.find({
          collection: "seasons",
          where: { active: { equals: true } },
          limit: 1,
        })
      ).docs[0];

  const teams = await getTeamsIndex(payload);

  const result = await payload.find({
    collection: "matches",
    limit: 1000,
    sort: "date",
    depth: 1,
    ...(season && { where: { season: { equals: season.id } } }),
  });

  const adresses = await adressesDesSalles(
    payload,
    result.docs.map((m) => m.venue_id),
  );

  // Le match d'essai (voir essaiDuDirect.ts) ne sort jamais d'ici : ni page,
  // ni API, ni sitemap. Filtre ici et non dans la requete : la colonne est
  // vide pour tous les matchs anterieurs a sa creation, et une clause
  // `not_equals` en base les exclurait avec lui.
  return result.docs.filter((m) => !m.essai).map((m) => {
    const home = resolveTeam(teams, m.home_team);
    const away = resolveTeam(teams, m.away_team);

    return {
      id: m.id as number,
      date: m.date ? m.date.split("T")[0] : "",
      time: m.time ? m.time.slice(0, 5) : "",
      homeTeam: home.name,
      homeTeamLogo: home.logo,
      homeIsClub: home.isClub,
      awayTeam: away.name,
      awayTeamLogo: away.logo,
      awayIsClub: away.isClub,
      homeScore: m.score_home,
      awayScore: m.score_away,
      forfait: Boolean(m.forfait),
      venueId: m.venue_id,
      venueName: m.venue_name,
      venueAddress: adresses.get(m.venue_id as number) ?? null,
      serieReference: m.serie_reference,
      competitionName:
        getCompetitionName(m.serie_reference, season) || m.serie_reference,
      liveLink: m.live_link,
      replayLink: m.replay_link,
    };
  });
}

// La saison demandee s'ajoute d'elle-meme a la cle : une entree par saison,
// partagee par la page et par la route publique.
export const getMatchs = unstable_cache(fetchMatchs, ["matches-page", VERSION_CACHE_MEDIAS], {
  tags: ["matches", "teams", "venues"],
});
