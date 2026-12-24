import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import LiensAPartager from "@/components/hub/direct/liens-a-partager";
import MomentsDuMatch from "@/components/hub/direct/moments-du-match";
import { EnTetePage, LIGNE_LIEN, Panneau, Vide } from "@/components/hub/mise-en-page";
import { formaterDateCourte, formaterHeure } from "@/hub/dates";
import type { Fidelite } from "@/hub/direct/analyses";
import { rencontreAAnnoncer } from "@/hub/direct/annonce";
import { lireLaFidelite, listerLesDiffusions, listerLesMoments, type Diffusion } from "@/hub/direct/donnees";
import { MATCH_APRES_MS } from "@/hub/direct/moments";
import { peutEditer } from "@/hub/droits";
import { exigerModule } from "@/hub/session";
import { FENETRE_AVANT_MS } from "@/lib/fenetreDuMatch";

export const metadata: Metadata = { title: "Direct" };

/**
 * La liste des diffusions, la plus recente en haut.
 *
 * Une ligne par soiree, avec les deux chiffres qui la resument : combien de
 * personnes en tout, et combien au meilleur moment. Le reste est dans le
 * detail, pour qui veut savoir.
 */
function Ligne({ diffusion, habitues }: { diffusion: Diffusion; habitues: number }) {
  return (
    <li>
      <Link
        href={`/hub/direct/${diffusion.id}`}
        className={LIGNE_LIEN}
      >
        <span className="w-24 shrink-0 text-xs text-muted-foreground max-sm:hidden">
          {diffusion.debut ? (
            <>
              <span className="block">
                {formaterDateCourte(diffusion.debut)}
              </span>
              <span className="block">{formaterHeure(diffusion.debut)}</span>
            </>
          ) : (
            <span className="block">Sans date</span>
          )}
        </span>

        <span className="min-w-0 flex-1">
          {/* Sur telephone la date passe au-dessus : a cote, il restait
              83 px pour l'affiche. */}
          <span className="block text-xs text-muted-foreground sm:hidden">
            {diffusion.debut
              ? `${formaterDateCourte(diffusion.debut)} à ${formaterHeure(diffusion.debut)}`
              : "Sans date"}
          </span>
          <span className="block text-sm font-medium break-words sm:truncate">
            {diffusion.affiche}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {diffusion.uniques.toLocaleString("fr-BE")} spectateur{diffusion.uniques > 1 ? "s" : ""}
            {diffusion.dureeMoyenne > 0
              ? ` · ${diffusion.dureeMoyenne.toLocaleString("fr-BE")} min en moyenne`
              : ""}
            {habitues > 0 ? ` · ${habitues} déjà venu${habitues > 1 ? "s" : ""}` : ""}
          </span>
        </span>

        <span className="shrink-0 text-right">
          <span className="block text-sm font-semibold tabular-nums">
            {diffusion.pointe.toLocaleString("fr-BE")}
          </span>
          <span className="block text-[0.65rem] uppercase tracking-wide text-muted-foreground">
            en même temps
          </span>
        </span>

        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

/** Qui revient d'un direct a l'autre, parmi ceux qu'on sait reconnaitre. */
function PanneauFidelite({ fidelite }: { fidelite: Fidelite }) {
  const lignes: [string, number][] = [
    ["Venus une seule fois", fidelite.uneFois],
    ["Venus deux fois", fidelite.deuxFois],
    ["Venus trois fois ou plus", fidelite.troisFoisEtPlus],
    ["Habitués absents des trois derniers directs", fidelite.perdus],
  ];

  return (
    <Panneau
      titre="Fidélité"
      description={`Sur ${fidelite.reconnus.toLocaleString("fr-BE")} personnes reconnues d'un match à l'autre.`}
    >
      <ul className="divide-y divide-border">
        {lignes.map(([libelle, valeur]) => (
          <li key={libelle} className="flex items-center gap-3 px-4 py-2.5">
            <span className="min-w-0 flex-1 text-sm">{libelle}</span>
            <span className="shrink-0 text-sm font-medium tabular-nums">{valeur.toLocaleString("fr-BE")}</span>
          </li>
        ))}
      </ul>
    </Panneau>
  );
}

/** Les diffusions passees et ce qu'elles ont rassemble. */
export default async function PageDirect() {
  const { user } = await exigerModule("live");
  const diffusions = await listerLesDiffusions();
  const fidelite = await lireLaFidelite(diffusions);

  // Le match en cours, pour noter les buts et la mi-temps au moment ou ils
  // arrivent.
  const edition = peutEditer(user, "live");
  const rencontre = edition ? await rencontreAAnnoncer(undefined, MATCH_APRES_MS) : null;
  // eslint-disable-next-line react-hooks/purity -- rendu une fois par requete, sur le serveur
  const commence = rencontre && Date.now() >= Date.parse(rencontre.debut) - FENETRE_AVANT_MS;
  const moments = rencontre && commence ? await listerLesMoments(rencontre.id) : [];

  return (
    <>
      <EnTetePage
        titre="Direct"
        description="Ce que chaque diffusion a rassemblé, soirée par soirée."
      />

      {rencontre && commence ? (
        <MomentsDuMatch
          matchId={rencontre.id}
          affiche={rencontre.affiche}
          moments={moments}
          edition
          enCours
        />
      ) : null}

      <Panneau
        titre="Diffusions"
        description={
          diffusions.length
            ? "La plus récente en haut. Une ligne par soirée."
            : undefined
        }
      >
        {diffusions.length ? (
          <ul className="divide-y divide-border">
            {diffusions.map((diffusion) => (
              <Ligne
                key={diffusion.id}
                diffusion={diffusion}
                habitues={diffusion.matchId === null ? 0 : (fidelite.parDiffusion.get(diffusion.matchId)?.habitues ?? 0)}
              />
            ))}
          </ul>
        ) : (
          <Vide>
            Aucune diffusion pour le moment. Le rapport d&apos;une soirée
            s&apos;écrit tout seul à la fin du direct.
          </Vide>
        )}
      </Panneau>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {fidelite.reconnus ? <PanneauFidelite fidelite={fidelite} /> : null}
        <LiensAPartager />
      </div>
    </>
  );
}
