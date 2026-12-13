import Link from "next/link";
import type { Metadata } from "next";

import { Avis, EnTetePage, Panneau, Vide } from "@/components/hub/mise-en-page";
import { listerMatchsSaison } from "@/hub/joueurs/donnees";
import { LIBELLES_TRI, TRIS, lireTri, totauxSaison, trierSaison, type LigneSaison, type Tri } from "@/hub/joueurs/saison";
import { exigerModule } from "@/hub/session";
import { getPlayersForDisplay } from "@/lib/getPlayers";
import { accorder } from "@/lib/pluriel";
import { surLaFeuille } from "@/lib/postes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Saison" };

const COLONNES: Array<{ cle: keyof Pick<LigneSaison, "matchs" | "buts" | "assists" | "jaunes" | "rouges">; court: string; long: string; tri: Tri }> = [
  { cle: "matchs", court: "MJ", long: "Matchs joués", tri: "matchs" },
  { cle: "buts", court: "B", long: "Buts", tri: "buts" },
  { cle: "assists", court: "A", long: "Assists", tri: "assists" },
  { cle: "jaunes", court: "CJ", long: "Cartons jaunes", tri: "cartons" },
  { cle: "rouges", court: "CR", long: "Cartons rouges", tri: "cartons" },
];

const CELLULE = "w-8 px-0.5 py-2.5 text-center tabular-nums sm:w-14 sm:px-2";

/** Les chiffres de la saison active, joueur par joueur, calcules depuis les feuilles de match. */
export default async function PageSaison({ searchParams }: { searchParams: Promise<{ tri?: string }> }) {
  await exigerModule("players");
  const [{ tri: demande }, joueurs, { matchs, saisonActive }] = await Promise.all([
    searchParams,
    getPlayersForDisplay(),
    listerMatchsSaison(),
  ]);
  const tri = lireTri(demande);

  const lignes: LigneSaison[] = joueurs
    .filter((j) => j.actif && surLaFeuille(j.poste))
    .map((j) => ({
      id: j.id,
      prenom: j.prenom,
      nom: j.nom,
      numero: typeof j.numero === "number" ? j.numero : null,
      gardien: j.isGoalkeeper,
      matchs: j.stats.matchesPlayed,
      buts: j.stats.goals,
      assists: j.stats.assists,
      jaunes: j.stats.yellowCards,
      rouges: j.stats.redCards,
      cleanSheets: j.stats.cleanSheets,
    }));
  const classement = trierSaison(lignes, tri);
  const totaux = totauxSaison(lignes);

  const saisies = matchs.filter((m) => m.etat === "saisie").length;
  const enAttente = matchs.filter((m) => m.etat === "a_saisir" || m.etat === "a_completer").length;

  return (
    <>
      <EnTetePage titre="Saison" description="Buteurs, passeurs, matchs joués et cartons, calculés depuis les feuilles de match." />
      {!saisonActive ? (
        <Vide>Aucune saison active. Elle se choisit dans l&apos;admin, collection Saisons.</Vide>
      ) : lignes.length === 0 ? (
        <Vide>Aucun joueur actif dans l&apos;effectif.</Vide>
      ) : (
        <>
          {enAttente > 0 ? (
            <Avis>
              {enAttente} {accorder(enAttente, "match attend encore sa feuille", "matchs attendent encore leur feuille")} : ces chiffres sont incomplets.{" "}
              <Link href="/hub/joueurs/stats" className="font-medium underline underline-offset-2">
                Voir les feuilles
              </Link>
            </Avis>
          ) : null}
          <Panneau
            titre="Classement des joueurs"
            description={`Sur ${saisies} ${accorder(saisies, "feuille saisie", "feuilles saisies")}.`}
            actions={
              <nav aria-label="Trier par" className="flex flex-wrap gap-1">
                {TRIS.map((t) => (
                  <Link
                    key={t}
                    href={t === "buts" ? "/hub/joueurs/saison" : `/hub/joueurs/saison?tri=${t}`}
                    aria-current={t === tri ? "true" : undefined}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                      t === tri ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent/40 hover:text-foreground",
                    )}
                  >
                    {LIBELLES_TRI[t]}
                  </Link>
                ))}
              </nav>
            }
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th scope="col" className="py-2 ps-4 text-start font-medium">
                    Joueur
                  </th>
                  {COLONNES.map((c) => (
                    <th key={c.cle} scope="col" className={cn(CELLULE, "py-2 font-medium", c.tri === tri && "text-foreground")}>
                      <abbr title={c.long} className="no-underline sm:hidden">
                        {c.court}
                      </abbr>
                      <span className="max-sm:hidden">{c.long.replace("Cartons ", "").replace("Matchs joués", "Matchs")}</span>
                    </th>
                  ))}
                  <td className="w-2 sm:w-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {classement.map((l) => (
                  <tr key={l.id} className={l.matchs === 0 ? "text-muted-foreground" : undefined}>
                    <th scope="row" className="py-2.5 ps-4 text-start font-normal">
                      <span className="flex items-baseline gap-2">
                        <span className="w-6 shrink-0 text-end text-xs text-muted-foreground tabular-nums">{l.numero ?? ""}</span>
                        <span className="min-w-0 leading-tight break-words">
                          <span className="font-medium">{l.nom.toUpperCase()}</span> {l.prenom}
                          {l.gardien ? (
                            <span className="block text-xs text-muted-foreground">
                              Gardien · {l.cleanSheets} {accorder(l.cleanSheets, "clean sheet", "clean sheets")}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </th>
                    {COLONNES.map((c) => (
                      <td key={c.cle} className={cn(CELLULE, c.tri === tri && l[c.cle] > 0 && "font-semibold text-foreground")}>
                        {l[c.cle]}
                      </td>
                    ))}
                    <td />
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border text-xs text-muted-foreground">
                  <th scope="row" className="py-2.5 ps-4 text-start font-medium">
                    Total
                  </th>
                  <td className={CELLULE} />
                  <td className={CELLULE}>{totaux.buts}</td>
                  <td className={CELLULE}>{totaux.assists}</td>
                  <td className={CELLULE}>{totaux.jaunes}</td>
                  <td className={CELLULE}>{totaux.rouges}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </Panneau>
        </>
      )}
    </>
  );
}
