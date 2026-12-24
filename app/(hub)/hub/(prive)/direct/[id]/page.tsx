import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import CourbeAudience from "@/components/hub/direct/courbe-audience";
import MomentsDuMatch from "@/components/hub/direct/moments-du-match";
import { EnTetePage, Panneau, Vide } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { formaterDate, formaterHeure } from "@/hub/dates";
import { bilanDeLaMiTemps, resumerLeParcours } from "@/hub/direct/analyses";
import {
  evolution,
  lireLaSoiree,
  listerLesDiffusions,
  precedente,
  type Diffusion,
} from "@/hub/direct/donnees";
import type { GenreMoment } from "@/hub/direct/moments";
import { peutEditer } from "@/hub/droits";
import { exigerModule } from "@/hub/session";

export const metadata: Metadata = { title: "Diffusion" };

const LIBELLES: Record<string, string> = {
  direct: "lien direct",
  facebook: "Facebook",
  instagram: "Instagram",
  recherche: "recherche",
  autre: "autre site",
  interne: "navigation interne",
  telephone: "téléphone",
  tablette: "tablette",
  ordinateur: "ordinateur",
};

/** Assez court pour tenir au-dessus de la courbe, sur un telephone. */
const REPERES: Record<GenreMoment, string> = {
  but_pour: "But",
  but_contre: "Encaissé",
  mi_temps: "MT",
  reprise: "Reprise",
  fin: "Fin",
};

const CONNEXIONS: Record<string, string> = { wifi: "Wifi", cellular: "Réseau mobile" };

const nombre = (valeur: number) => valeur.toLocaleString("fr-BE");

/** Un chiffre mis en avant, avec sa comparaison quand elle existe. */
function Chiffre({
  valeur,
  libelle,
  precision,
  ecart,
}: {
  valeur: string;
  libelle: string;
  precision?: string;
  ecart?: number | null;
}) {
  return (
    <div className="px-4 py-3">
      <p className="text-2xl font-semibold tabular-nums">{valeur}</p>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {libelle}
      </p>
      {precision ? (
        <p className="mt-1 text-xs text-muted-foreground">{precision}</p>
      ) : null}
      {typeof ecart === "number" ? (
        <p
          className={
            ecart >= 0
              ? "mt-1 text-xs font-medium text-[color:var(--hub-positif)]"
              : "mt-1 text-xs font-medium text-destructive"
          }
        >
          {ecart >= 0 ? "+" : ""}
          {ecart} % par rapport à la diffusion précédente
        </p>
      ) : null}
    </div>
  );
}

/** Un decompte par categorie, du plus grand au plus petit. */
function Repartition({ compte }: { compte: Record<string, number> }) {
  const lignes = Object.entries(compte).sort((a, b) => b[1] - a[1]);
  if (!lignes.length) return <Vide>Rien à afficher.</Vide>;

  const total = lignes.reduce((somme, [, n]) => somme + n, 0);

  return (
    <ul className="divide-y divide-border">
      {lignes.map(([cle, n]) => (
        <li key={cle} className="flex items-center gap-3 px-4 py-2.5">
          <span className="min-w-0 flex-1 truncate text-sm">
            {LIBELLES[cle] ?? cle}
          </span>
          <span className="shrink-0 text-sm font-medium tabular-nums">{n}</span>
          <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
            {total ? Math.round((n / total) * 100) : 0} %
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Des lignes libelle et valeur. */
function Mesures({ lignes }: { lignes: [string, string][] }) {
  return (
    <ul className="divide-y divide-border">
      {lignes.map(([libelle, valeur]) => (
        <li key={libelle} className="flex items-center gap-3 px-4 py-2.5">
          <span className="min-w-0 flex-1 text-sm">{libelle}</span>
          <span className="shrink-0 text-sm font-medium tabular-nums">{valeur}</span>
        </li>
      ))}
    </ul>
  );
}

const part = (valeur: number, total: number) =>
  total ? `${nombre(valeur)} (${Math.round((valeur / total) * 100)} %)` : nombre(valeur);

function Paliers({ diffusion }: { diffusion: Diffusion }) {
  const r = diffusion.detail.retention ?? {};

  const paliers: [string, number | undefined][] = [
    ["Plus de 5 minutes", r.cinq],
    ["Plus de 15 minutes", r.quinze],
    ["Plus de 30 minutes", r.trente],
    ["Plus de 45 minutes", r.quarantecinq],
    ["Jusqu'au bout", r.jusquauBout],
  ];

  return (
    <ul className="divide-y divide-border">
      {paliers.map(([libelle, valeur]) => (
        <li key={libelle} className="flex items-center gap-3 px-4 py-2.5">
          <span className="min-w-0 flex-1 truncate text-sm">{libelle}</span>
          <span className="shrink-0 text-sm font-medium tabular-nums">
            {valeur ?? 0}
          </span>
          <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
            {diffusion.uniques
              ? Math.round(((valeur ?? 0) / diffusion.uniques) * 100)
              : 0}{" "}
            %
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Le detail d'une diffusion : ses chiffres, sa courbe, et d'où venaient les gens. */
export default async function PageDiffusion({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await exigerModule("live");

  const { id } = await params;
  const diffusions = await listerLesDiffusions();
  const diffusion = diffusions.find((d) => String(d.id) === id);

  if (!diffusion) notFound();

  const avant = precedente(diffusions, diffusion);
  const detail = diffusion.detail;

  const soiree = diffusion.matchId === null ? null : await lireLaSoiree(diffusion.matchId);
  const parcours = soiree ? resumerLeParcours(soiree.parcours) : null;
  const momentDe = (genre: GenreMoment) => soiree?.moments.find((m) => m.genre === genre)?.instant;
  const pause = momentDe("mi_temps");
  const reprise = momentDe("reprise");
  const miTemps =
    soiree && pause && reprise
      ? bilanDeLaMiTemps(soiree.traces, soiree.parcours, Date.parse(pause), Date.parse(reprise))
      : null;

  const reperes = [
    ...(soiree?.coupDEnvoi ? [{ instant: soiree.coupDEnvoi, libelle: "Envoi" }] : []),
    ...(soiree?.moments ?? []).map((m) => ({ instant: m.instant, libelle: REPERES[m.genre] })),
  ];

  const parmi = parcours ? `Parmi les ${nombre(parcours.reconnus)} visiteurs qui ont accepté la mesure.` : undefined;
  const aDesLignes = (compte: Record<string, number>) => Object.keys(compte).length > 0;

  const quand = diffusion.debut
    ? `${formaterDate(diffusion.debut)}, de ${formaterHeure(diffusion.debut)}${
        diffusion.fin ? ` à ${formaterHeure(diffusion.fin)}` : ""
      }`
    : undefined;

  return (
    <>
      <EnTetePage
        titre={diffusion.affiche}
        description={quand}
        actions={
          <Button asChild variant="hubSecondary" size="sm" className="text-xs">
            <Link href="/hub/direct">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Toutes les diffusions
            </Link>
          </Button>
        }
      />

      {/* Sur telephone l'en-tete de page ne montre que ses actions : sans ce
          rappel, rien ne disait de quel match on lisait les chiffres. */}
      <div className="md:hidden">
        <p className="text-base font-semibold break-words">{diffusion.affiche}</p>
        {quand ? <p className="mt-0.5 text-sm text-muted-foreground">{quand}</p> : null}
      </div>

      <Panneau titre="L'essentiel">
        <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
          <Chiffre
            valeur={nombre(diffusion.pointe)}
            libelle="En même temps"
            precision={
              // L'heure et non « la 17e minute » : la minute se comptait depuis
              // le premier spectateur, et se lisait comme celle du match.
              typeof detail.minutePointe === "number" && diffusion.debut
                ? `au plus fort, à ${formaterHeure(new Date(Date.parse(diffusion.debut) + detail.minutePointe * 60_000).toISOString())}`
                : undefined
            }
            ecart={avant ? evolution(avant.pointe, diffusion.pointe) : null}
          />
          <Chiffre
            valeur={nombre(diffusion.uniques)}
            libelle="Spectateurs"
            precision="personnes différentes"
            ecart={avant ? evolution(avant.uniques, diffusion.uniques) : null}
          />
          <Chiffre
            valeur={`${nombre(diffusion.dureeMoyenne)} min`}
            libelle="Temps regardé"
            precision={
              typeof detail.dureeMedianeMinutes === "number"
                ? `${nombre(detail.dureeMedianeMinutes)} min en médiane`
                : undefined
            }
          />
          <Chiffre
            valeur={`${nombre(detail.heuresVisionnees ?? 0)} h`}
            libelle="En tout"
            precision="toutes personnes confondues"
          />
        </div>
      </Panneau>

      <Panneau
        titre="La soirée"
        description="Le plus grand nombre de personnes présentes à chaque minute."
      >
        {diffusion.courbe.length > 1 ? (
          <div className="px-2 py-4 sm:px-4">
            <CourbeAudience courbe={diffusion.courbe} debut={diffusion.debut} reperes={reperes} />
          </div>
        ) : (
          <Vide>La diffusion a été trop courte pour dessiner une courbe.</Vide>
        )}
      </Panneau>

      {soiree && diffusion.matchId !== null ? (
        <MomentsDuMatch
          matchId={diffusion.matchId}
          moments={soiree.moments}
          edition={peutEditer(user, "live")}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {parcours ? (
          <Panneau
            titre="Du bandeau à l'image"
            description="Pendant que le direct était affiché sur le site."
          >
            <Mesures
              lignes={[
                ["Ont vu le bandeau", nombre(parcours.vus)],
                ["Ont cliqué sur Regarder", part(parcours.clics, parcours.vus)],
                ["Ont eu l'image", part(parcours.images, parcours.clics)],
                ["Attente avant l'image", parcours.delai === null ? "inconnue" : `${nombre(Math.round(parcours.delai * 10) / 10)} s`],
              ]}
            />
          </Panneau>
        ) : null}

        <Panneau titre="La mi-temps">
          {miTemps ? (
            <Mesures
              lignes={[
                ["Présents juste avant", nombre(miTemps.avant)],
                ["Restés ou revenus", part(miTemps.restes, miTemps.avant)],
                ["Partis pour de bon", part(miTemps.partis, miTemps.avant)],
                ["Nouveaux en seconde période", nombre(miTemps.nouveaux)],
                ...(parcours
                  ? ([["Ont cliqué sans jamais avoir l'image", nombre(miTemps.bloques)]] as [string, string][])
                  : []),
              ]}
            />
          ) : (
            <Vide>Notez l&apos;heure de la mi-temps et de la reprise pour voir qui est revenu.</Vide>
          )}
        </Panneau>

        <Panneau titre="Combien sont restés">
          <Paliers diffusion={diffusion} />
        </Panneau>

        <Panneau titre="D'où ils venaient">
          <Repartition compte={detail.provenances ?? {}} />
        </Panneau>

        <Panneau titre="Sur quoi ils regardaient">
          <Repartition compte={detail.ecrans ?? {}} />
        </Panneau>

        <Panneau titre="Comment ça s'est passé">
          <ul className="divide-y divide-border">
            <li className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1 text-sm">Son activé</span>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {detail.partSon ?? 0} %
              </span>
            </li>
            <li className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1 text-sm">Plein écran</span>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {detail.partPleinEcran ?? 0} %
              </span>
            </li>
            <li className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1 text-sm">
                Sans aucune coupure
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {detail.partSansCoupure ?? 0} %
              </span>
            </li>
            {parcours ? (
              <>
                <li className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 text-sm">Temps coupé par personne</span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {nombre(Math.round(parcours.attente))} s
                  </span>
                </li>
                <li className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 text-sm">Coupés plus de 10 secondes</span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {part(parcours.avecPanne, parcours.images)}
                  </span>
                </li>
                {parcours.retard !== null ? (
                  <li className="flex items-center gap-3 px-4 py-2.5">
                    <span className="min-w-0 flex-1 text-sm">Retard du lecteur sur le flux</span>
                    <span className="shrink-0 text-sm font-medium tabular-nums">
                      {nombre(Math.round(parcours.retard))} s
                    </span>
                  </li>
                ) : null}
              </>
            ) : null}
            <li className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1 text-sm">
                Coupures par personne
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {nombre(detail.coupuresMoyennes ?? 0)}
              </span>
            </li>
          </ul>
        </Panneau>

        {parcours && aDesLignes(parcours.sansImage) ? (
          <Panneau titre="Ceux qui n'ont jamais eu l'image" description="Leur appareil, quand il est connu.">
            <Repartition compte={parcours.sansImage} />
          </Panneau>
        ) : null}

        {parcours && aDesLignes(parcours.systemes) ? (
          <Panneau titre="Avec quel appareil" description={parmi}>
            <Repartition compte={parcours.systemes} />
          </Panneau>
        ) : null}

        {parcours && aDesLignes(parcours.navigateurs) ? (
          <Panneau titre="Avec quel navigateur" description={parmi}>
            <Repartition compte={parcours.navigateurs} />
          </Panneau>
        ) : null}

        {parcours && aDesLignes(parcours.connexions) ? (
          <Panneau titre="Avec quelle connexion" description="Seuls certains téléphones Android le disent.">
            <Repartition
              compte={Object.fromEntries(
                Object.entries(parcours.connexions).map(([cle, n]) => [CONNEXIONS[cle] ?? cle, n]),
              )}
            />
          </Panneau>
        ) : null}

        {parcours && aDesLignes(parcours.villes) ? (
          <Panneau titre="D'où ils regardaient" description="Ville approximative, souvent fausse sur réseau mobile.">
            <Repartition compte={parcours.villes} />
          </Panneau>
        ) : null}

        {parcours && aDesLignes(parcours.liens) ? (
          <Panneau titre="Par quel lien" description={parmi}>
            <Repartition compte={parcours.liens} />
          </Panneau>
        ) : null}
      </div>
    </>
  );
}
