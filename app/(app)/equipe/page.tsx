import JsonLd from "@/components/json-ld";
import Player from "@/components/player";
import { Separator } from "@/components/ui/separator";
import { getPlayersForDisplay } from "@/lib/getPlayers";
import { equipeMetadata } from "./metadata";
import { rangPoste, surLaFeuille } from "@/lib/postes";

export const metadata = equipeMetadata;

/**
 * Composant serveur : la page n'a aucune interactivite, l'effectif part donc
 * avec le HTML. Le squelette de chargement n'a plus lieu d'etre.
 */
export default async function Equipe() {
  const players = await getPlayersForDisplay();

  const teamSchema = {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    name: "Union Deportiva Asturiana",
    sport: "Futsal",
    memberOf: {
      "@type": "SportsOrganization",
      name: "LFFS",
    },
    athlete: players
      .filter((p) => p.actif && (p.poste === "Joueur" || p.poste === "Gardien"))
      .map((player) => ({
        "@type": "Person",
        name: `${player.prenom} ${player.nom}`,
        jobTitle: player.poste,
      })),
  };

  return (
    <>
      <JsonLd data={teamSchema} />
      <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
        <h1 className="text-4xl font-marjorie italic font-bold">Nos joueurs</h1>
        {/* Sans joueur actif, le titre n'est pas suivi de rien. */}
        {players.some((player) => player.actif === true && surLaFeuille(player.poste)) ? null : (
          <p className="text-white/70">L&apos;effectif sera présenté ici.</p>
        )}
        <div className="grid 2xl:grid-cols-5 xl:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-4 ">
          {players
            .filter((player) => player.actif === true && surLaFeuille(player.poste))
            .sort((a, b) => {
              // Gardiens en premier, puis joueurs triés par numéro
              if (a.poste === "Gardien" && b.poste !== "Gardien") return -1;
              if (b.poste === "Gardien" && a.poste !== "Gardien") return 1;
              return (a.numero || 0) - (b.numero || 0);
            })
            .map((player, index) => (
              <Player
                key={player.id}
                firstname={player.prenom}
                lastname={player.nom}
                photo={player.photo}
                number={player.numero}
                stats={player.stats}
                active={player.actif}
                poste={player.poste}
                // Les quatre premieres cartes sont dans le premier ecran a
                // toutes les largeurs : chargees en differe, la premiere photo
                // portait le LCP de la page a plus de quatre secondes.
                priority={index < 4}
                fetchPriority={index === 0 ? "high" : undefined}
              />
            ))}
        </div>

        {/* Les anciens du terrain seulement : un ancien membre du staff reste
            dans le bloc Staff, il n'apparait pas deux fois. */}
        {players.some((player) => player.actif === false && surLaFeuille(player.poste)) && (
          <>
            <Separator className="bg-spanish-bg-dark w-full" />
            <h2 className="text-4xl font-marjorie italic font-bold">
              Nos anciens joueurs
            </h2>
            <div className="grid 2xl:grid-cols-5 xl:grid-cols-4 md:grid-cols-3 min-[480px]:grid-cols-2 grid-cols-1 gap-4 ">
              {players
                .filter((player) => player.actif === false && surLaFeuille(player.poste))
                .sort((a, b) => {
                  // Gardiens en premier, puis joueurs triés par numéro
                  if (a.poste === "Gardien" && b.poste !== "Gardien") return -1;
                  if (b.poste === "Gardien" && a.poste !== "Gardien") return 1;
                  return (a.numero || 0) - (b.numero || 0);
                })
                .map((player) => (
                  <Player
                    key={player.id}
                    firstname={player.prenom}
                    lastname={player.nom}
                    photo={player.photo}
                    number={player.numero}
                    stats={player.stats}
                    poste={player.poste}
                    active={player.actif}
                  />
                ))}
            </div>
          </>
        )}
        {players.some(
          (player) => player.poste !== "Joueur" && player.poste !== "Gardien"
        ) && (
          <>
            <Separator className="bg-spanish-bg-dark w-full" />
            <h2 className="text-4xl font-marjorie italic font-bold">
              Notre staff
            </h2>
            <div className="grid 2xl:grid-cols-5 xl:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-4 ">
              {players
                .filter(
                  (player) =>
                    player.poste !== "Gardien" && player.poste !== "Joueur"
                )
                // Dans l'ordre du club : coach, adjoint, delegue, kine, staff.
                .sort((a, b) => rangPoste(a.poste) - rangPoste(b.poste))
                .map((player) => (
                  <Player
                    key={player.id}
                    firstname={player.prenom}
                    lastname={player.nom}
                    photo={player.photo}
                    number={player.numero}
                    stats={player.stats}
                    active={player.actif}
                    poste={player.poste}
                  />
                ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
