"use client";

import { ArrowLeft, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Etiquette, Panneau, PastilleStatut, Vide } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { enregistrerFeuilleStats } from "@/hub/actions/joueurs";
import { SIGLE_DU_CLUB } from "@/hub/club";
import { formaterDateCourte, formaterHeure } from "@/hub/dates";
import type { FeuilleStats, JoueurFeuille } from "@/hub/joueurs/donnees";
import {
  butsSaisis,
  COULEURS_ETAT_SAISIE,
  ecartAvecLeScore,
  LIBELLES_ETAT_SAISIE,
  type LigneStats,
  type SansAuteur,
} from "@/hub/joueurs/schema";
import { cn } from "@/lib/utils";

const LIGNE_VIDE = { buts: 0, assists: 0, jaunes: 0, rouges: 0, cleanSheet: false } as const;

/** Un compteur a deux boutons : assez gros pour un pouce, la valeur en cyan des qu'elle compte. */
function Compteur({
  libelle,
  valeur,
  max,
  disabled,
  onChange,
}: {
  libelle: string;
  valeur: number;
  max: number;
  disabled?: boolean;
  onChange: (valeur: number) => void;
}) {
  const bouton =
    "flex size-9 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{libelle}</span>
      <div className="flex w-full items-center overflow-hidden rounded-md border border-border bg-background">
        <button
          type="button"
          className={cn(bouton, "rounded-l-md")}
          aria-label={`Retirer, ${libelle}`}
          disabled={disabled || valeur <= 0}
          onClick={() => onChange(valeur - 1)}
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <span
          className={cn("min-w-4 flex-1 text-center text-sm font-semibold tabular-nums", valeur > 0 && "text-primary")}
          aria-live="polite"
          aria-label={`${libelle} : ${valeur}`}
        >
          {valeur}
        </span>
        <button
          type="button"
          className={cn(bouton, "rounded-r-md")}
          aria-label={`Ajouter, ${libelle}`}
          disabled={disabled || valeur >= max}
          onClick={() => onChange(valeur + 1)}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Le numero du joueur, celui du site et de la feuille officielle qu'on recopie. */
function Numero({ joueur }: { joueur: JoueurFeuille }) {
  return <span className="w-7 shrink-0 text-center font-mono text-sm tabular-nums text-muted-foreground">{joueur.numero ?? "·"}</span>;
}

function NomJoueur({ joueur }: { joueur: JoueurFeuille }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      {/* « NOM Prenom », comme dans l'Effectif : c'est le nom de famille
          qui distingue deux joueurs, il n'est plus coupe. */}
      <span className="min-w-0 text-sm leading-tight break-words">
        <span className="font-medium">{joueur.nom.toUpperCase()}</span> {joueur.prenom}
      </span>
      {joueur.capitaine ? <Etiquette>C</Etiquette> : null}
    </span>
  );
}

/** Ce qu'une ligne dit, en une phrase : « 2 buts, 1 assist, 1 jaune ». */
function resumeLigne(ligne: LigneStats): string {
  const parts = [
    ligne.buts > 0 ? `${ligne.buts} but${ligne.buts > 1 ? "s" : ""}` : null,
    ligne.assists > 0 ? `${ligne.assists} assist${ligne.assists > 1 ? "s" : ""}` : null,
    ligne.jaunes > 0 ? `${ligne.jaunes} jaune${ligne.jaunes > 1 ? "s" : ""}` : null,
    ligne.rouges > 0 ? "1 rouge" : null,
    ligne.cleanSheet ? "clean sheet" : null,
  ].filter((p): p is string => p !== null);
  return parts.length > 0 ? parts.join(", ") : "a joué";
}

type Commun = {
  lignes: ReadonlyMap<number, LigneStats>;
  enCours: boolean;
  onBasculer: (joueur: JoueurFeuille, present: boolean) => void;
  onChanger: (joueurId: number, champs: Partial<LigneStats>) => void;
};

/** Un joueur de la feuille : l'interrupteur « a joue », puis ses compteurs une fois coche. */
function LigneJoueur({ joueur, lignes, enCours, onBasculer, onChanger }: Commun & { joueur: JoueurFeuille }) {
  const ligne = lignes.get(joueur.id);
  const present = ligne !== undefined;
  return (
    <li className={cn("px-4 py-3 transition-colors", present && "bg-primary/[0.04]")}>
      <label className="flex cursor-pointer items-center gap-3">
        <Switch
          checked={present}
          onCheckedChange={(coche) => onBasculer(joueur, coche)}
          disabled={enCours}
          aria-label={`${joueur.prenom} ${joueur.nom} a joué`}
        />
        <Numero joueur={joueur} />
        <NomJoueur joueur={joueur} />
      </label>
      {ligne ? (
        <div className="mt-3 flex flex-col gap-2 sm:pl-11">
          {/* Deux compteurs par ligne sur telephone : quatre ne tiennent pas avec des boutons de la taille d'un pouce. */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2 sm:flex sm:flex-wrap sm:gap-4">
            <Compteur libelle="Buts" valeur={ligne.buts} max={30} disabled={enCours} onChange={(v) => onChanger(joueur.id, { buts: v })} />
            <Compteur libelle="Assists" valeur={ligne.assists} max={30} disabled={enCours} onChange={(v) => onChanger(joueur.id, { assists: v })} />
            <Compteur libelle="Jaunes" valeur={ligne.jaunes} max={2} disabled={enCours} onChange={(v) => onChanger(joueur.id, { jaunes: v })} />
            <Compteur libelle="Rouge" valeur={ligne.rouges} max={1} disabled={enCours} onChange={(v) => onChanger(joueur.id, { rouges: v })} />
          </div>
          {joueur.gardien ? (
            <label className="flex w-fit cursor-pointer items-center gap-2 py-1 text-sm">
              <Checkbox
                checked={ligne.cleanSheet}
                onCheckedChange={(coche) => onChanger(joueur.id, { cleanSheet: coche === true })}
                disabled={enCours}
              />
              Clean sheet
            </label>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/** Gardiens ou joueurs de champ, avec le compte de ceux qui ont joue. */
function Groupe({ titre, liste, ...commun }: Commun & { titre: string; liste: JoueurFeuille[] }) {
  if (liste.length === 0) return null;
  const combien = liste.filter((j) => commun.lignes.has(j.id)).length;
  return (
    <Panneau
      titre={titre}
      actions={
        <span className="text-xs text-muted-foreground">
          {combien} sur {liste.length}
        </span>
      }
    >
      <ul className="divide-y divide-border">
        {liste.map((j) => (
          <LigneJoueur key={j.id} joueur={j} {...commun} />
        ))}
      </ul>
    </Panneau>
  );
}

const cle = (lignes: ReadonlyMap<number, LigneStats>, sansAuteur: SansAuteur) =>
  JSON.stringify([[...lignes.values()].sort((a, b) => a.joueurId - b.joueurId), sansAuteur]);

const parJoueur = (lignes: readonly LigneStats[]) => new Map(lignes.map((l) => [l.joueurId, l]));

/**
 * La feuille de stats d'un match. On coche qui a joue, puis on ajuste buts,
 * assists et cartons au bouton ; le gardien a sa clean sheet. Le total des
 * buts est compare au score du club, sans bloquer. Tout s'enregistre d'un
 * coup, la barre du bas reste sous le pouce.
 */
export default function FeuilleStatsMatch({ feuille: initiale, peutEditer }: { feuille: FeuilleStats; peutEditer: boolean }) {
  const router = useRouter();
  const [feuille, setFeuille] = useState(initiale);
  const [lignes, setLignes] = useState<Map<number, LigneStats>>(() => parJoueur(initiale.lignes));
  // Les buts du score qui n'ont pas d'auteur chez nous : ceux que l'adversaire
  // a marques contre son camp, ou tous quand le match est gagne par forfait.
  const [sansAuteur, setSansAuteur] = useState<SansAuteur>({ csc: initiale.match.csc, forfait: initiale.match.forfait });
  const [enregistre, setEnregistre] = useState(() =>
    cle(parJoueur(initiale.lignes), { csc: initiale.match.csc, forfait: initiale.match.forfait }),
  );
  const [enCours, lancer] = useTransition();

  const { match, joueurs } = feuille;
  const modifie = cle(lignes, sansAuteur) !== enregistre;
  const presentes = useMemo(() => [...lignes.values()], [lignes]);
  const ecart = ecartAvecLeScore(presentes, match.butsClub, sansAuteur);

  // Le brouillon : la saisie en cours, gardee dans le navigateur a chaque
  // geste. Une feuille se remplit au bord du terrain, sur un telephone dont
  // l'onglet peut etre ferme ou recharge a tout moment : a la reouverture, la
  // saisie est la. Il ne vaut que pour la version de la feuille sur laquelle
  // il a ete ecrit, et part des qu'elle est enregistree.
  const cleBrouillon = `hub:feuille-stats:${initiale.match.id}`;

  useEffect(() => {
    try {
      const brut = window.localStorage.getItem(cleBrouillon);
      if (!brut) return;
      const brouillon = JSON.parse(brut) as { empreinte?: string; lignes?: LigneStats[]; sansAuteur?: SansAuteur };
      if (brouillon.empreinte !== initiale.empreinte || !Array.isArray(brouillon.lignes) || !brouillon.sansAuteur) {
        window.localStorage.removeItem(cleBrouillon);
        return;
      }
      // Lu apres le premier rendu : le serveur ne connait pas ce brouillon,
      // et le rendre d'emblee ferait diverger les deux rendus.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLignes(parJoueur(brouillon.lignes));
      setSansAuteur(brouillon.sansAuteur);
      toast("Brouillon repris : votre saisie non enregistrée est de retour.", {
        id: "brouillon-feuille",
        duration: 10000,
        action: {
          label: "Abandonner",
          onClick: () => {
            setLignes(parJoueur(initiale.lignes));
            setSansAuteur({ csc: initiale.match.csc, forfait: initiale.match.forfait });
          },
        },
      });
    } catch {
      // Un brouillon illisible ou un stockage refuse : la feuille s'ouvre telle qu'enregistree.
    }
    // Une seule fois, a l'ouverture de la feuille.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      if (!modifie) return void window.localStorage.removeItem(cleBrouillon);
      window.localStorage.setItem(
        cleBrouillon,
        JSON.stringify({ empreinte: feuille.empreinte, lignes: presentes, sansAuteur }),
      );
    } catch {
      // Stockage plein ou refuse : la saisie continue sans brouillon.
    }
  }, [cleBrouillon, modifie, presentes, sansAuteur, feuille.empreinte]);

  // Une feuille modifiee ne se perd pas sur un rechargement par megarde.
  useEffect(() => {
    if (!modifie) return;
    const garde = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", garde);
    return () => window.removeEventListener("beforeunload", garde);
  }, [modifie]);

  const gardiens = joueurs.filter((j) => j.gardien);
  const champ = joueurs.filter((j) => !j.gardien);

  const basculer = (joueur: JoueurFeuille, present: boolean) => {
    setLignes((avant) => {
      const apres = new Map(avant);
      if (present) apres.set(joueur.id, { joueurId: joueur.id, ...LIGNE_VIDE });
      else apres.delete(joueur.id);
      return apres;
    });
  };

  const changer = (joueurId: number, champs: Partial<LigneStats>) => {
    setLignes((avant) => {
      const ligne = avant.get(joueurId);
      if (!ligne) return avant;
      const apres = new Map(avant);
      apres.set(joueurId, { ...ligne, ...champs });
      return apres;
    });
  };

  const toutLEffectif = () => {
    setLignes((avant) => {
      const apres = new Map(avant);
      for (const j of joueurs) if (!apres.has(j.id)) apres.set(j.id, { joueurId: j.id, ...LIGNE_VIDE });
      return apres;
    });
  };

  // Vider efface vingt lignes d'un geste : la notification garde de quoi
  // les remettre.
  const vider = () => {
    const avant = lignes;
    setLignes(new Map());
    toast("Feuille vidée.", { duration: 8000, action: { label: "Annuler", onClick: () => setLignes(avant) } });
  };

  const commun = { lignes, enCours, onBasculer: basculer, onChanger: changer };

  const enregistrer = () => {
    lancer(async () => {
      const r = await enregistrerFeuilleStats({
        matchId: match.id,
        lignes: presentes,
        ...sansAuteur,
        empreinte: feuille.empreinte,
      });
      if (!r.ok || !r.donnees) {
        const message = r.ok ? "Enregistré, mais impossible à relire." : r.erreur;
        // Quelqu'un d'autre a enregistre entre-temps : rien n'est ecrit, et la
        // seule suite utile est de relire sa version.
        return void toast.error(
          message,
          message.includes("Rechargez")
            ? { duration: 15000, action: { label: "Recharger", onClick: () => window.location.reload() } }
            : undefined,
        );
      }
      setFeuille(r.donnees);
      const relues = parJoueur(r.donnees.lignes);
      const relu = { csc: r.donnees.match.csc, forfait: r.donnees.match.forfait };
      setLignes(relues);
      setSansAuteur(relu);
      setEnregistre(cle(relues, relu));
      toast.success("Feuille enregistrée.");
      router.refresh();
    });
  };

  const enTete = (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <Link href="/hub/joueurs/stats" className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Tous les matchs
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">
          {match.domicile ? SIGLE_DU_CLUB : match.adversaire} vs {match.domicile ? match.adversaire : SIGLE_DU_CLUB}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {match.debut ? `${formaterDateCourte(match.debut)}${match.sansHeure ? "" : ` à ${formaterHeure(match.debut)}`}` : "Date à venir"}
          {match.competition ? ` · ${match.competition}` : ""}
          {` · ${match.domicile ? "Domicile" : "Extérieur"}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        {match.score ? <span className="text-2xl font-semibold tabular-nums">{match.score}</span> : null}
        <Etiquette>
          <PastilleStatut couleur={COULEURS_ETAT_SAISIE[match.etat]} libelle={LIBELLES_ETAT_SAISIE[match.etat]} />
        </Etiquette>
      </div>
    </div>
  );

  if (!peutEditer) {
    const fiches = new Map(joueurs.map((j) => [j.id, j]));
    return (
      <>
        {enTete}
        {match.forfait ? <p className="text-sm text-muted-foreground">Match gagné par forfait.</p> : null}
        {!match.forfait && match.csc > 0 ? (
          <p className="text-sm text-muted-foreground">
            {match.csc} but{match.csc > 1 ? "s" : ""} contre son camp de l&apos;adversaire.
          </p>
        ) : null}
        {presentes.length === 0 ? (
          <Vide>Aucune statistique saisie pour ce match.</Vide>
        ) : (
          <Panneau>
            <ul className="divide-y divide-border">
              {presentes.map((ligne) => {
                const joueur = fiches.get(ligne.joueurId);
                if (!joueur) return null;
                return (
                  <li key={ligne.joueurId} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-4 py-3">
                    <Numero joueur={joueur} />
                    <NomJoueur joueur={joueur} />
                    <span className="text-xs text-muted-foreground max-sm:w-full max-sm:ps-10 sm:shrink-0">{resumeLigne(ligne)}</span>
                  </li>
                );
              })}
            </ul>
          </Panneau>
        )}
      </>
    );
  }

  return (
    <>
      {enTete}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Cochez qui a joué, puis comptez les buts, assists et cartons.</p>
        <div className="flex gap-2">
          <Button type="button" variant="hubSecondary" size="sm" onClick={toutLEffectif} disabled={enCours || lignes.size === joueurs.length}>
            Tout l&apos;effectif a joué
          </Button>
          <Button type="button" variant="hubSecondary" size="sm" onClick={vider} disabled={enCours || lignes.size === 0}>
            Vider
          </Button>
        </div>
      </div>

      {joueurs.length === 0 ? <Vide>Aucun joueur actif dans l&apos;effectif : ajoutez-les dans Effectif.</Vide> : null}
      <Groupe titre="Gardiens" liste={gardiens} {...commun} />
      <Groupe titre="Joueurs de champ" liste={champ} {...commun} />

      <Panneau titre="Buts sans auteur">
        <div className="flex flex-col gap-3 px-4 py-3">
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={sansAuteur.forfait}
              onCheckedChange={(coche) => setSansAuteur((avant) => ({ ...avant, forfait: coche === true }))}
              disabled={enCours}
            />
            Match gagné par forfait
          </label>
          {sansAuteur.forfait ? (
            <p className="text-xs text-muted-foreground">Les buts du score ne sont attribués à personne.</p>
          ) : (
            <div className="w-32">
              <Compteur
                libelle="Contre son camp"
                valeur={sansAuteur.csc}
                max={30}
                disabled={enCours}
                onChange={(v) => setSansAuteur((avant) => ({ ...avant, csc: v }))}
              />
            </div>
          )}
        </div>
      </Panneau>

      {/*
        Collee au bas de la zone qui defile. Un element sticky se cale sur la
        boite de contenu du conteneur, marge interieure exclue : le decalage
        vers le bas vaut donc la marge basse de <main>, 1 rem au-dessus de la
        barre d'onglets du telephone, 1,5 rem sur grand ecran, sinon les
        lignes defilent dans une bande sous la barre.
      */}
      <div className="sticky -bottom-4 -mx-4 mt-auto border-t border-border bg-background px-4 py-3 sm:-mx-6 sm:px-6 md:-bottom-6 md:-mx-8 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <span className="font-medium">
              {lignes.size} joueur{lignes.size > 1 ? "s" : ""} · {butsSaisis(presentes)} but{butsSaisis(presentes) > 1 ? "s" : ""}
            </span>
            {ecart ? <span className="block text-xs text-[color:var(--hub-attention)]">{ecart}</span> : null}
            {modifie && !ecart ? <span className="block text-xs text-muted-foreground">Modifications non enregistrées.</span> : null}
          </div>
          <Button type="button" variant="hub" onClick={enregistrer} disabled={enCours || !modifie}>
            {enCours ? "Enregistrement…" : "Enregistrer la feuille"}
          </Button>
        </div>
      </div>
    </>
  );
}
