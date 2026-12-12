import { Cake, CalendarDays, ChevronRight, CircleCheck, ClipboardList, Euro, Lightbulb, MapPin, Megaphone, PenLine, ShoppingBag, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import Itineraire from "@/components/hub/itineraire";
import { Avis, Etiquette, LIGNE_LIEN, Pastille, Vide } from "@/components/hub/mise-en-page";
import { chargerAccueil } from "@/hub/accueil/donnees";
import {
  bilanSaison,
  dansCombien,
  derniersResultats,
  formeRecente,
  meilleurs,
  phraseDAccueil,
  salutation,
  voisinsDuClassement,
  type Resultat,
} from "@/hub/accueil/resume";
import { formaterDateCourte, formaterDateSansAnnee, formaterHeure } from "@/hub/dates";
import { peutEditer } from "@/hub/droits";
import { listerMatchsSaison } from "@/hub/joueurs/donnees";
import { exigerAccesHub, nomAffiche } from "@/hub/session";
import { getPlayersForDisplay } from "@/lib/getPlayers";
import { getRankings } from "@/lib/getRankings";
import { accorder } from "@/lib/pluriel";
import { surLaFeuille } from "@/lib/postes";
import { cn } from "@/lib/utils";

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

const RACCOURCI =
  "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md bg-secondary px-2 text-sm font-medium transition-colors hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-primary [&_svg]:size-4 [&_svg]:shrink-0";

/** Un raccourci sous le prochain match. */
function Raccourci({ href, icone, children }: { href: string; icone: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className={RACCOURCI}>
      {icone}
      {children}
    </Link>
  );
}

const FORME: Record<Resultat, { nom: string; classes: string }> = {
  V: { nom: "victoire", classes: "bg-[#7bd389] text-[#0d2a14]" },
  N: { nom: "nul", classes: "bg-secondary text-foreground" },
  D: { nom: "défaite", classes: "bg-destructive/80 text-white" },
};

/** La lettre d'un resultat, sur sa couleur. */
function Lettre({ resultat }: { resultat: Resultat }) {
  return (
    <span
      className={cn("flex size-4.5 shrink-0 items-center justify-center rounded-sm text-[0.65rem] leading-none font-semibold", FORME[resultat].classes)}
      aria-hidden="true"
    >
      {resultat}
    </span>
  );
}

/** Les derniers resultats, du plus ancien au plus recent. */
function Forme({ resultats }: { resultats: Resultat[] }) {
  return (
    <span className="mt-1 flex gap-1" role="img" aria-label={`Derniers matchs : ${resultats.map((r) => FORME[r].nom).join(", ")}`}>
      {resultats.map((r, rang) => (
        <Lettre key={rang} resultat={r} />
      ))}
    </span>
  );
}

const LIGNE = "flex items-center gap-3 border-t border-border px-4 py-2 text-sm";
const LIEN_LIGNE = "transition-colors hover:bg-accent/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

/** L'en-tete d'une carte : son titre, et a droite ou aller pour tout voir. */
function Entete({ titre, href, lien }: { titre: ReactNode; href?: string; lien?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-4 pt-3 pb-2">
      <h2 className={SURTITRE}>{titre}</h2>
      {/* Un lien ordinaire : le site public a son propre <html>, et celui-ci sert aussi aux pages du Hub. */}
      {href && lien ? (
        <a href={href} className="shrink-0 rounded-sm text-xs text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
          {lien}
        </a>
      ) : null}
    </div>
  );
}

/** Un podium de la saison : trois noms et leur compteur. */
function Podium({ titre, lignes }: { titre: string; lignes: Array<{ id: number; nom: string; valeur: number }> }) {
  return (
    <div className="min-w-0">
      <h3 className="text-xs text-muted-foreground">{titre}</h3>
      {lignes.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">Personne encore.</p>
      ) : (
        <ol className="mt-1 flex flex-col gap-1">
          {lignes.map((ligne) => (
            <li key={ligne.id} className="flex items-baseline justify-between gap-2 text-sm">
              <span className="min-w-0 truncate">{ligne.nom}</span>
              <span className="shrink-0 font-semibold tabular-nums">{ligne.valeur}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Un chiffre de la saison, qui ouvre sa page. */
function Chiffre({ href, libelle, valeur, detail, children }: { href: string; libelle: string; valeur: ReactNode; detail?: string; children?: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-w-0 flex-col rounded-md bg-secondary/50 px-3 py-2.5 transition-colors last:odd:col-span-2 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className={SURTITRE}>{libelle}</span>
      <span className="text-xl font-semibold tabular-nums">{valeur}</span>
      {detail ? <span className="truncate text-xs text-muted-foreground">{detail}</span> : null}
      {children}
    </Link>
  );
}

/**
 * L'accueil du Hub : le prochain match en tete, une seule liste de ce qui
 * attend la personne, puis la saison en quelques chiffres. Une ligne ou un
 * chiffre n'apparait que s'il a quelque chose a dire, et que si la personne
 * a le droit sur son module. Refait le 12/12/2026 : sept blocs de meme poids,
 * dont la moitie disaient « rien », laissaient le match au second plan.
 */
export default async function AccueilHub({ searchParams }: { searchParams: Promise<{ refus?: string }> }) {
  const { user } = await exigerAccesHub();
  const { refus } = await searchParams;
  const maintenant = new Date();
  const accueil = await chargerAccueil(user, maintenant);
  const { blocs, prochainMatch: match } = accueil;
  const [saison, joueurs, classement] = blocs.joueurs
    ? await Promise.all([listerMatchsSaison(), getPlayersForDisplay(), getRankings()])
    : [null, [], []];

  const bilan = saison?.saisonActive ? bilanSaison(saison.matchs) : null;
  const joues = bilan ? bilan.victoires + bilan.nuls + bilan.defaites : 0;
  const forme = saison?.saisonActive ? formeRecente(saison.matchs) : [];
  const rang = classement.find((ligne) => ligne.isClub);
  const voisins = voisinsDuClassement(classement);
  const resultats = saison?.saisonActive ? derniersResultats(saison.matchs) : [];
  const surFeuille = joueurs.filter((j) => j.actif && surLaFeuille(j.poste));
  const podium = (valeur: (j: (typeof surFeuille)[number]) => number) =>
    meilleurs(surFeuille, valeur).map((j) => ({ id: j.id, nom: `${j.prenom.charAt(0)}. ${j.nom}`, valeur: valeur(j) }));
  const buteurs = podium((j) => j.stats.goals);
  const passeurs = podium((j) => j.stats.assists);
  const aVenir = blocs.calendrier ? accueil.aVenir : [];
  const direct = blocs.direct ? accueil.dernierDirect : null;

  const feuilles = blocs.saisieStats ? accueil.feuillesARemplir : [];
  // Les posts de la personne, un par ligne ; ceux en retard sont deja dans l'alerte.
  const posts = blocs.calendrier ? accueil.mesPosts.filter((p) => !p.enRetard) : [];
  const aFaire =
    (blocs.calendrier ? accueil.postsEnRetard + posts.length + accueil.ideesAVoter : 0) +
    feuilles.length +
    (blocs.pack ? accueil.commandesRecues + accueil.commandesAPayer : 0);

  const aucunBloc = !Object.values(blocs).some(Boolean);
  const chiffres = Boolean((bilan && joues > 0) || direct);

  return (
    <>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {salutation(maintenant)} {nomAffiche(user)}
        </h1>
        {aucunBloc ? null : <p className="mt-0.5 text-sm text-muted-foreground">{phraseDAccueil(aFaire)}</p>}
      </div>

      {refus === "admin" ? (
        <Avis>Cette page est réservée aux administrateurs.</Avis>
      ) : refus ? (
        <Avis>Vous n&apos;avez pas le droit nécessaire sur ce module. Demandez à un administrateur.</Avis>
      ) : null}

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
                {match.adresse || match.lieu ? (
                  <Itineraire destination={match.adresse || match.lieu || ""} className={RACCOURCI}>
                    <MapPin aria-hidden="true" />
                    Itinéraire
                  </Itineraire>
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
                <p className="flex items-center gap-2.5 border-t border-border px-4 py-3 text-sm text-muted-foreground">
                  <CircleCheck className="size-4 shrink-0 text-[#7bd389]" aria-hidden="true" />
                  Tout est à jour.
                </p>
              ) : (
                <ul className="divide-y divide-border border-t border-border">
                  {blocs.calendrier && accueil.postsEnRetard > 0 ? (
                    <Tache href="/hub/calendrier/a-faire" icone={<TriangleAlert />} alerte>
                      {accueil.postsEnRetard} {accorder(accueil.postsEnRetard, "post en retard", "posts en retard")}
                    </Tache>
                  ) : null}
                  {posts.map((p) => (
                    <Tache key={p.id} href={`/hub/calendrier/evenements/${p.id}`} icone={<PenLine />}>
                      <span className="block break-words">{p.titre}</span>
                      <span className="block text-xs text-muted-foreground">
                        À publier le {formaterDateCourte(p.debut)} à {formaterHeure(p.debut)}
                      </span>
                    </Tache>
                  ))}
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

          {aVenir.length > 0 ? (
            <section className={CARTE}>
              <Entete titre="Cette semaine" href="/hub/calendrier" lien="Calendrier" />
              <ul>
                {aVenir.map((e) => (
                  <li key={`${e.cle}-${e.debut}`}>
                    <Link href={`/hub/calendrier/evenements/${e.id}`} className={cn(LIGNE, LIEN_LIGNE)}>
                      <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">
                        <span className="block capitalize">{formaterDateCourte(e.debut)}</span>
                        {e.journeeEntiere ? null : <span className="block">{formaterHeure(e.debut)}</span>}
                      </span>
                      <Pastille couleur={e.couleur ?? e.couleurType} />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words">{e.titre}</span>
                        {e.lieuNom ? <span className="block truncate text-xs text-muted-foreground">{e.lieuNom}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {chiffres ? (
            // Une carte comme les autres, titre dedans : son bord haut s'aligne sur
            // celui du prochain match. Deux cases par ligne, jamais trois et une.
            <section className={CARTE}>
              <h2 className={cn(SURTITRE, "px-4 pt-3 pb-2")}>La saison</h2>
              <div className="grid grid-cols-2 gap-2 px-3 pb-3">
                {bilan && joues > 0 ? (
                  <Chiffre
                    href="/hub/joueurs/saison"
                    libelle="Bilan"
                    valeur={`${bilan.victoires}-${bilan.nuls}-${bilan.defaites}`}
                    detail="V-N-D"
                  >
                    {forme.length > 0 ? <Forme resultats={forme} /> : null}
                  </Chiffre>
                ) : null}
                {direct ? (
                  <Chiffre href={`/hub/direct/${direct.id}`} libelle="Dernier direct" valeur={direct.uniques.toLocaleString("fr-BE")} detail={accorder(direct.uniques, "spectateur", "spectateurs")} />
                ) : null}
              </div>
            </section>
          ) : null}

          {rang && voisins.length > 0 ? (
            <section className={CARTE}>
              <Entete
                titre={
                  <>
                    Classement · {rang.position}
                    {rang.position === 1 ? "er" : "e"} sur {classement.length}
                  </>
                }
                href="/classement"
                lien="Tout le classement"
              />
              <ol>
                {voisins.map((ligne) => (
                  <li key={ligne.id} className={cn(LIGNE, ligne.isClub && "bg-secondary/50 font-semibold")}>
                    <span className="w-5 shrink-0 text-end text-muted-foreground tabular-nums">{ligne.position}</span>
                    <span className="min-w-0 flex-1 truncate">{ligne.teamName}</span>
                    {/* L'ecart avec le club ; sur sa ligne, rien a comparer. */}
                    <span className="w-8 shrink-0 text-end text-xs font-normal text-muted-foreground tabular-nums">
                      {ligne.isClub ? "" : ligne.ecart > 0 ? `+${ligne.ecart}` : ligne.ecart}
                    </span>
                    <span className="w-12 shrink-0 text-end tabular-nums">{ligne.points} pts</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {resultats.length > 0 ? (
            <section className={CARTE}>
              <Entete titre="Derniers résultats" href="/hub/joueurs/stats" lien="Tous les matchs" />
              <ul>
                {resultats.map(({ match: m, resultat }) => (
                  <li key={m.id}>
                    <Link href={`/hub/joueurs/stats/${m.id}`} className={cn(LIGNE, LIEN_LIGNE)}>
                      <Lettre resultat={resultat} />
                      <span className="sr-only">{FORME[resultat].nom}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{m.adversaire}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formaterDateCourte(m.debut)} · {m.domicile ? "Domicile" : "Extérieur"}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{m.score}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {buteurs.length > 0 || passeurs.length > 0 ? (
            <section className={CARTE}>
              <Entete titre="Meilleurs joueurs" href="/hub/joueurs/saison" lien="Toute la saison" />
              <div className="grid grid-cols-2 gap-4 border-t border-border px-4 py-3">
                <Podium titre="Buteurs" lignes={buteurs} />
                <Podium titre="Passeurs" lignes={passeurs} />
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
