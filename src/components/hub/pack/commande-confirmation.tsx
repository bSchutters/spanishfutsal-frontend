"use client";

import { Button } from "@/components/ui/button";
import { type CommandeEnvoyee } from "@/hub/actions/pack-joueurs";
import { avancementJoma, formaterPrix, MINIMUM_JOMA } from "@/hub/pack/calculs";
import BoutonCopier from "@/components/hub/bouton-copier";
import { formaterIban, normaliserIban } from "@/hub/pack/iban";
import { type Paiement } from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import { Prix } from "./commande-elements";
import { tanker } from "./police-tanker";

/**
 * La commande groupee chez Joma, qui demande 150 euros au minimum : ce que
 * les autres ont deja commande, en or plein, puis ce que la commande en cours
 * y ajouterait, en or plus clair. Un total, jamais qui a commande quoi.
 */
export function CommandeGroupee({ montant, panier }: { montant: number; panier: number }) {
  const avec = montant + panier;
  const { atteint, reste } = avancementJoma(avec);
  const deja = avancementJoma(montant).part;
  const ensemble = avancementJoma(avec).part;
  return (
    <section aria-labelledby="commande-groupee" className="rounded-xl border border-border bg-card px-4 py-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="commande-groupee" className="text-sm font-semibold">
          Commande groupée chez Joma
        </h2>
        <p className="text-sm tabular-nums">
          <Prix euros={avec} className="text-lg text-spanish-accent-2" />
          <span className="text-muted-foreground"> sur {formaterPrix(MINIMUM_JOMA)}</span>
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Montant de la commande groupée"
        aria-valuemin={0}
        aria-valuemax={MINIMUM_JOMA}
        aria-valuenow={Math.min(avec, MINIMUM_JOMA)}
        aria-valuetext={`${formaterPrix(avec)} sur ${formaterPrix(MINIMUM_JOMA)}`}
        className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="absolute inset-y-0 start-0 rounded-full bg-spanish-accent-2/45 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${ensemble * 100}%` }}
        />
        <div
          className="absolute inset-y-0 start-0 rounded-full bg-spanish-accent-2 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${deja * 100}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {panier > 0 ? `Votre commande y ajoute ${formaterPrix(panier)}. ` : ""}
        {atteint
          ? `Minimum de ${formaterPrix(MINIMUM_JOMA)} atteint, le club peut commander chez Joma.`
          : `Il manque ${formaterPrix(reste)} pour atteindre le minimum de Joma.`}
      </p>
    </section>
  );
}

/** La commande partie : son numero, son recapitulatif, et ce qui se passe ensuite. */
/** Une coordonnee du virement, avec de quoi la copier dans l'application de la banque. */
function LigneVirement({ libelle, valeur, aCopier, chiffres = false }: { libelle: string; valeur: string; aCopier?: string; chiffres?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{libelle}</dt>
        <dd className={cn("font-medium break-words", chiffres && "tabular-nums")}>{valeur}</dd>
      </div>
      {aCopier ? <BoutonCopier valeur={aCopier} libelle="Copier" libelleCopie="Copié" className="h-9 shrink-0" /> : null}
    </div>
  );
}

/**
 * Ou virer le montant, des que la commande est envoyee (Bryan, 15/10/2026) :
 * les coordonnees se reglent dans le Hub. Sans IBAN, le club reprend contact.
 */
function Virement({ total, paiement }: { total: number; paiement: Paiement }) {
  if (!paiement.iban) return <p>Le club vous contactera pour le virement.</p>;
  return (
    <section aria-labelledby="pack-virement" className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-4 text-foreground">
      <h3 id="pack-virement" className="text-sm font-semibold">
        Paiement par virement
      </h3>
      <dl className="flex flex-col gap-3 text-sm">
        <LigneVirement libelle="Montant" valeur={formaterPrix(total)} aCopier={total.toFixed(2).replace(".", ",")} chiffres />
        <LigneVirement libelle="IBAN" valeur={formaterIban(paiement.iban)} aCopier={normaliserIban(paiement.iban)} chiffres />
        {paiement.titulaire ? <LigneVirement libelle="Au nom de" valeur={paiement.titulaire} /> : null}
      </dl>
    </section>
  );
}

export function Confirmation({ commande, paiement, onNouvelle }: { commande: CommandeEnvoyee; paiement: Paiement; onNouvelle: () => void }) {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-7 py-2">
      <div className="flex flex-col gap-2">
        <h2 className={cn(tanker.className, "text-4xl leading-none uppercase sm:text-5xl")}>Commande envoyée</h2>
        <p className="text-muted-foreground">
          Commande n° {commande.numero} enregistrée au nom de {commande.personne}.
        </p>
      </div>
      <div className="rounded-xl border border-border bg-card">
        <ul className="divide-y divide-border">
          {commande.lignes.map((l, i) => (
            <li key={i} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
              <span className="min-w-0">
                <span className="block font-medium">{l.article}</span>
                <span className="block text-xs text-muted-foreground">
                  {[l.couleur, l.taille ? `Taille ${l.taille}` : "", l.numero ? `N° ${l.numero}` : "", l.nom].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="shrink-0 text-end tabular-nums">
                {l.quantite} × {formaterPrix(l.prixUnitaire)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-border px-4 py-3">
          <span className="text-sm font-medium">Total</span>
          <Prix euros={commande.total} className="text-2xl text-spanish-accent-2" />
        </div>
      </div>
      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        <Virement total={commande.total} paiement={paiement} />
        <p>Vous ne pouvez plus modifier cette commande. En cas d&apos;erreur, prévenez le club, qui la corrigera.</p>
      </div>
      <Button type="button" variant="hubSecondary" className="h-11 self-start px-6" onClick={onNouvelle}>
        Passer une autre commande
      </Button>
    </section>
  );
}
