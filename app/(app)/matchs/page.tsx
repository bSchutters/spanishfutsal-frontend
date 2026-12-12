import MatchsClient from "@/components/matchs/matchs-client";
import { getMatchs, matchsPublics } from "@/lib/getMatchs";
import { getSeasons } from "@/lib/getSeasons";
import { matchsMetadata } from "./metadata";

// Export natif de Next, desormais possible : `MetadataHead` etait un
// contournement rendu necessaire par une page cliente.
export const metadata = matchsMetadata;

/**
 * Composant serveur : le calendrier part avec le HTML. La partie interactive,
 * selecteur de saison et defilement vers le prochain match compris, reste
 * cliente et prend ces donnees en point de depart.
 */
export default async function Matchs() {
  const [tous, saisons] = await Promise.all([getMatchs(), getSeasons()]);
  const matchs = matchsPublics(tous);

  // Point de depart de l'horloge de la page (voir useMaintenant). Composant
  // serveur, rendu une seule fois par generation : l'instant lu ici est le meme
  // dans le HTML et dans ce que le navigateur reprend.
  // eslint-disable-next-line react-hooks/purity
  const genereLe = Date.now();

  return <MatchsClient initialMatchs={matchs} saisons={saisons} genereLe={genereLe} />;
}
