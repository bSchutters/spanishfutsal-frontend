import About from "@/components/home/about";
import Banner from "@/components/home/banner";
import JoinUs from "@/components/home/joinUs";
import NextMatch from "@/components/home/next-match";
import Players from "@/components/home/players";
import ResultAndStanding from "@/components/home/resultAndStanding";
import { getMatchs, matchsPublics } from "@/lib/getMatchs";
import { getPlayersForDisplay } from "@/lib/getPlayers";
import { getRankings } from "@/lib/getRankings";
import type { Metadata } from "next";

import { SITE_URL } from "@/lib/site";
// Le titre et la description viennent du layout ; seule la canonique manquait,
// et elle ne peut pas etre heritee sans s'appliquer a tort aux autres pages.
export const metadata: Metadata = {
  alternates: {
    canonical: SITE_URL,
  },
};

/**
 * Composant serveur : les trois blocs alimentes par des donnees les recevaient
 * chacun de son cote, apres l'hydratation. Ils sont desormais servis d'un seul
 * chargement, en parallele, et arrivent avec le HTML.
 */
export default async function Home() {
  const [matchs, rankings, players] = await Promise.all([
    getMatchs().then(matchsPublics),
    getRankings(),
    getPlayersForDisplay(),
  ]);

  // Les blocs qui dependent de l'heure partent de cet instant, puis prennent
  // l'heure du visiteur une fois la page montee (voir useMaintenant).
  // Composant serveur, rendu une seule fois par generation : l'instant lu ici
  // est le meme dans le HTML et dans ce que le navigateur reprend.
  // eslint-disable-next-line react-hooks/purity
  const genereLe = Date.now();

  return (
    <div className="flex flex-col items-center">
      <Banner />

      <NextMatch matchs={matchs} genereLe={genereLe} />

      <ResultAndStanding matchs={matchs} rankings={rankings} genereLe={genereLe} />

      <About />

      <Players players={players} />

      <JoinUs />
    </div>
  );
}
