import { Cake, CalendarDays, ChevronRight, ClipboardList, Euro, Lightbulb, MapPin, Megaphone, PenLine, ShoppingBag, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Etiquette, LIGNE_LIEN, Vide } from "@/components/hub/mise-en-page";
import { chargerAccueil } from "@/hub/accueil/donnees";
import { bilanSaison, dansCombien, phraseDAccueil } from "@/hub/accueil/resume";
import { formaterDateSansAnnee, formaterHeure } from "@/hub/dates";
import { peutEditer } from "@/hub/droits";
import { listerMatchsSaison } from "@/hub/joueurs/donnees";
import { exigerAccesHub, nomAffiche } from "@/hub/session";
import { getPlayersForDisplay } from "@/lib/getPlayers";
import { accorder } from "@/lib/pluriel";
import { surLaFeuille } from "@/lib/postes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Accueil (test)" };

const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

const CARTE = "rounded-lg border border-border bg-card";
const SURTITRE = "text-xs font-medium text-muted-foreground";

/** Une ligne de la liste « A faire » : une icone, ce qui attend, et le chemin. */
function Tache({ href, icone, alerte = false, children }: { href: string; icone: ReactNode; alerte?: boolean; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className={LIGNE_LIEN}>
        <span className={cn("shrink-0 [&_svg]:size-4", alerte ? "text-destructive" : "text-primary")} aria-hidden="true">
          {icone}
        </span>
        <span className={cn("min-w-0 flex-1 text-sm", alerte && "font-medium text-destructive")}>{children}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  );
}

/** Un raccourci sous le prochain match. */
function Raccourci({ href, icone, externe = false, children }: { href: string; icone: ReactNode; externe?: boolean; children: ReactNode }) {
  const classes =
    "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md bg-secondary px-2 text-sm font-medium transition-colors hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-primary [&_svg]:size-4 [&_svg]:shrink-0";
  return externe ? (
    <a href={href} target="_blank" rel="noreferrer" className={classes}>
      {icone}
      {children}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {icone}
      {children}
    </Link>
  );
}

/** Un chiffre de la saison, qui ouvre sa page. */
function Chiffre({ href, libelle, valeur, detail }: { href: string; libelle: string; valeur: ReactNode; detail?: string }) {
  return (
    <Link
      href={href}
      className="flex min-w-0 flex-col rounded-lg border border-border bg-card px-3 py-2.5 transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className={SURTITRE}>{libelle}</span>
      <span className="text-xl font-semibold tabular-nums">{valeur}</span>
      {detail ? <span className="truncate text-xs text-muted-foreground">{detail}</span> : null}
    </Link>
  );
}

/**
 * L'accueil du Hub, version a l'essai (12/12/2026) : le prochain match en
 * tete, une seule liste de ce qui attend, la saison en trois chiffres. Meme
 * source et memes droits que l'accueil en place, qui n'est pas touche.
 */
export default async function AccueilTest() {
  const { user } = await exigerAccesHub();
  const maintenant = new Date();
  const accueil = await chargerAccueil(user, maintenant);
  const { blocs, prochainMatch: match } = accueil;
  const [saison, joueurs] = blocs.joueurs ? await Promise.all([listerMatchsSaison(), getPlayersForDisplay()]) : [null, []];

  const bilan = saison?.saisonActive ? bilanSaison(saison.matchs) : null;
  const joues = bilan ? bilan.victoires + bilan.nuls + bilan.defaites : 0;
  const buteur = joueurs
    .filter((j) => j.actif && surLaFeuille(j.poste) && j.stats.goals > 0)
    .sort((a, b) => b.stats.goals - a.stats.goals || a.stats.matchesPlayed - b.stats.matchesPlayed)[0];
  const direct = blocs.direct ? accueil.dernierDirect : null;

  const feuilles = blocs.saisieStats ? accueil.feuillesARemplir : [];
  const posts = blocs.calendrier ? accueil.mesPosts.filter((p) => !p.enRetard).length : 0;
  const aFaire =
    (blocs.calendrier ? accueil.postsEnRetard + posts + accueil.ideesAVoter : 0) +
    feuilles.length +
    (blocs.pack ? accueil.commandesRecues + accueil.commandesAPayer : 0);

  const aucunBloc = !Object.values(blocs).some(Boolean);
  const chiffres = Boolean((bilan && joues > 0) || buteur || direct);

  return (
    <>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Bonjour {nomAffiche(user)}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{phraseDAccueil(aFaire)}</p>
      </div>

      {aucunBloc ? <Vide>Aucun module ne vous est ouvert. Un administrateur peut les activer depuis votre fiche.</Vide> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {blocs.calendrier && match ? (
            <section className={cn(CARTE, "p-4")}>
              <div className="flex items-center justify-between gap-3">
                <h2 className={SURTITRE}>Prochain match</h2>
                <Etiquette>{dansCombien(match.debut, maintenant)}</Etiquette>
              </div>
              <p className="mt-2 text-lg leading-snug font-semibold break-words">{match.titre}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {majuscule(formaterDateSansAnnee(match.debut))} à {formaterHeure(match.debut)} · {match.domicile ? "Domicile" : "Extérieur"}
              </p>
              {match.lieu || match.competition ? (
                <p className="text-sm break-words text-muted-foreground">{[match.lieu, match.competition].filter(Boolean).join(" · ")}</p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <Raccourci href={`/hub/calendrier/evenements/${match.id}`} icone={<CalendarDays aria-hidden="true" />}>
                  Fiche
                </Raccourci>
                {match.lieu ? (
                  <Raccourci
                    externe
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(match.lieu)}`}
                    icone={<MapPin aria-hidden="true" />}
                  >
                    Itinéraire
                  </Raccourci>
                ) : null}
                {peutEditer(user, "live") ? (
                  <Raccourci href="/hub/retard" icone={<Megaphone aria-hidden="true" />}>
                    Retard
                  </Raccourci>
                ) : null}
              </div>
            </section>
          ) : null}

          {aucunBloc ? null : (
            <section className={CARTE}>
              <h2 className={cn(SURTITRE, "px-4 pt-3 pb-2")}>À faire</h2>
              {aFaire === 0 ? (
                <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Tout est à jour.</p>
              ) : (
                <ul className="divide-y divide-border border-t border-border">
                  {blocs.calendrier && accueil.postsEnRetard > 0 ? (
                    <Tache href="/hub/calendrier/a-faire" icone={<TriangleAlert />} alerte>
                      {accueil.postsEnRetard} {accorder(accueil.postsEnRetard, "post en retard", "posts en retard")}
                    </Tache>
                  ) : null}
                  {posts > 0 ? (
                    <Tache href="/hub/calendrier/a-faire?mes=1" icone={<PenLine />}>
                      {posts} {accorder(posts, "post à préparer", "posts à préparer")}
                    </Tache>
                  ) : null}
                  {feuilles.map((m) => (
                    <Tache key={m.id} href={`/hub/joueurs/stats/${m.id}`} icone={<ClipboardList />}>
                      Feuille de stats : {m.adversaire}
                      {m.score ? <span className="text-muted-foreground tabular-nums"> · {m.score}</span> : null}
                    </Tache>
                  ))}
                  {blocs.calendrier && accueil.ideesAVoter > 0 ? (
                    <Tache href="/hub/idees" icone={<Lightbulb />}>
                      {accueil.ideesAVoter} {accorder(accueil.ideesAVoter, "idée à voter", "idées à voter")}
                    </Tache>
                  ) : null}
                  {blocs.pack && accueil.commandesRecues > 0 ? (
                    <Tache href="/hub/pack/commandes" icone={<ShoppingBag />}>
                      {accueil.commandesRecues} {accorder(accueil.commandesRecues, "commande à passer", "commandes à passer")} chez Joma
                    </Tache>
                  ) : null}
                  {blocs.pack && accueil.commandesAPayer > 0 ? (
                    <Tache href="/hub/pack/commandes?statut=toutes&paiement=a-payer" icone={<Euro />}>
                      {accueil.commandesAPayer} {accorder(accueil.commandesAPayer, "commande à payer", "commandes à payer")}
                    </Tache>
                  ) : null}
                </ul>
              )}
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {chiffres ? (
            <section>
              <h2 className={cn(SURTITRE, "mb-2")}>La saison</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2">
                {bilan && joues > 0 ? (
                  <Chiffre
                    href="/hub/joueurs/saison"
                    libelle="Bilan"
                    valeur={`${bilan.victoires}-${bilan.nuls}-${bilan.defaites}`}
                    detail="V-N-D"
                  />
                ) : null}
                {buteur ? (
                  <Chiffre href="/hub/joueurs/saison" libelle="Buteur" valeur={buteur.stats.goals} detail={`${buteur.prenom.charAt(0)}. ${buteur.nom}`} />
                ) : null}
                {direct ? (
                  <Chiffre href={`/hub/direct/${direct.id}`} libelle="Dernier direct" valeur={direct.uniques.toLocaleString("fr-BE")} detail={accorder(direct.uniques, "spectateur", "spectateurs")} />
                ) : null}
              </div>
            </section>
          ) : null}

          {blocs.joueurs && accueil.anniversaires.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {accueil.anniversaires.map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <Cake className="size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 break-words">
                    <span className={a.dansJours === 0 ? "font-medium text-foreground" : undefined}>
                      {a.prenom} {a.nom}
                    </span>
                    , {a.age} ans{" "}
                    {a.dansJours === 0 ? "aujourd'hui" : a.dansJours === 1 ? "demain" : formaterDateSansAnnee(`${a.jour}T12:00:00Z`)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </>
  );
}
