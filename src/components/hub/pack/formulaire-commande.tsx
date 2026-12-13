"use client";

import ImageOuRepli from "@/components/hub/image-ou-repli";
import { Shirt, ShoppingBag, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { envoyerCommande, type CommandeEnvoyee } from "@/hub/actions/pack-joueurs";
import { construireLignes, filtrerParTag, formaterPrix, tagsDuCatalogue, totalDes } from "@/hub/pack/calculs";
import { type Article, type Paiement, type PersonnePack, type PrixFlocage } from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import { CommandeGroupee, Confirmation } from "./commande-confirmation";
import { type LignePanier, photosDe, Prix, Quantite, QUANTITE_MAX } from "./commande-elements";
import { CarteProduit, FicheProduit } from "./commande-produit";
import { tanker } from "./police-tanker";

/**
 * La page de commande des joueurs, en trois etapes : qui commande, les
 * articles, puis la commande et l'envoi. Rien n'est paye ici : la commande
 * arrive dans le Hub, et le club recontacte la personne pour le virement.
 */
export default function FormulaireCommande({
  jeton,
  articles,
  personnes,
  flocage,
  paiement,
  montantGroupe,
}: {
  jeton: string;
  articles: Article[];
  /** La liste « Qui commande ? » reglee dans le Hub : les noms ajoutes, puis l'effectif. */
  personnes: PersonnePack[];
  flocage: PrixFlocage;
  /** Le compte ou virer le montant, montre apres l'envoi. */
  paiement: Paiement;
  /** Le montant des commandes recues, qui attendent la commande groupee chez Joma. */
  montantGroupe: number;
}) {
  const [personne, setPersonne] = useState("");
  // Les commandes envoyees depuis cette page s'ajoutent au montant charge avec elle.
  const [montantEnvoye, setMontantEnvoye] = useState(0);
  const [remarque, setRemarque] = useState("");
  const [panier, setPanier] = useState<LignePanier[]>([]);
  // L'article ouvert reste affiche pendant que sa fenetre se ferme ; la cle remet sa fiche a zero.
  const [fiche, setFiche] = useState<{ ouvert: boolean; article: Article | null; cle: number }>({ ouvert: false, article: null, cle: 0 });
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoyee, setEnvoyee] = useState<CommandeEnvoyee | null>(null);
  const [panierVisible, setPanierVisible] = useState(false);
  // Le tag choisi pour filtrer les articles, ou aucun : tous.
  const [filtre, setFiltre] = useState<string | null>(null);
  const zonePanier = useRef<HTMLElement>(null);

  const apercu = useMemo(() => construireLignes(panier, articles, flocage, { inactifsAdmis: false }), [panier, articles, flocage]);
  const pieces = panier.reduce((n, l) => n + l.quantite, 0);
  const tags = useMemo(() => tagsDuCatalogue(articles), [articles]);
  const visibles = filtrerParTag(articles, filtre);

  // Sur telephone, la barre du bas mene a la commande tant qu'elle n'est pas a l'ecran.
  useEffect(() => {
    const zone = zonePanier.current;
    if (!zone) return;
    const observateur = new IntersectionObserver(([entree]) => setPanierVisible(entree.isIntersecting), { threshold: 0.1 });
    observateur.observe(zone);
    return () => observateur.disconnect();
  }, [envoyee]);

  const ouvrir = (article: Article) => setFiche((f) => ({ ouvert: true, article, cle: f.cle + 1 }));
  const fermer = () => setFiche((f) => ({ ...f, ouvert: false }));

  const ajouter = (ligne: LignePanier) => {
    // La meme piece, meme couleur, meme taille et meme flocage, s'ajoute a sa ligne, vingt pieces au plus.
    const meme = panier.find(
      (l) => l.articleId === ligne.articleId && l.varianteId === ligne.varianteId && l.taille === ligne.taille && l.numero === ligne.numero && l.nom === ligne.nom,
    );
    const ajoutees = meme ? Math.min(QUANTITE_MAX, meme.quantite + ligne.quantite) - meme.quantite : ligne.quantite;
    const article = articles.find((a) => a.id === ligne.articleId);
    if (ajoutees <= 0) {
      toast.error(`${QUANTITE_MAX} pièces identiques au plus par ligne. Celle-ci est complète.`);
      return;
    }
    setPanier((liste) => (meme ? liste.map((l) => (l.cle === meme.cle ? { ...l, quantite: l.quantite + ajoutees } : l)) : [...liste, ligne]));
    if (ajoutees < ligne.quantite) {
      const pluriel = ajoutees > 1 ? "s" : "";
      toast.warning(`${ajoutees} pièce${pluriel} ajoutée${pluriel} sur ${ligne.quantite}, la ligne atteint ${QUANTITE_MAX}.`);
    } else {
      toast.success(`Ajouté à votre commande : ${article?.nom ?? "l'article"}.`);
    }
    setErreur(null);
    fermer();
  };

  const changerQuantite = (cle: string, quantite: number) =>
    setPanier((liste) => liste.map((l) => (l.cle === cle ? { ...l, quantite: Math.min(QUANTITE_MAX, Math.max(1, quantite)) } : l)));

  const allerAuPanier = () => zonePanier.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);
    if (!personne) {
      setErreur("Choisissez d'abord votre nom dans la liste.");
      const champ = document.getElementById("pack-qui");
      champ?.scrollIntoView({ behavior: "smooth", block: "center" });
      champ?.focus({ preventScroll: true });
      return;
    }
    setEnCours(true);
    const r = await envoyerCommande(jeton, {
      joueurId: null,
      personne,
      autreNom: "",
      telephone: "",
      email: "",
      remarque,
      lignes: panier.map((l) => ({ id: l.id, articleId: l.articleId, varianteId: l.varianteId, taille: l.taille, quantite: l.quantite, numero: l.numero, nom: l.nom })),
    }).catch(() => ({ ok: false as const, erreur: "La commande n'est pas partie. Vérifiez votre connexion et réessayez." }));
    setEnCours(false);
    if (!r.ok || !r.donnees) {
      setErreur(r.ok ? "Votre commande est peut-être partie. Demandez au club avant d'en renvoyer une." : r.erreur);
      return;
    }
    const commande = r.donnees;
    setEnvoyee(commande);
    setMontantEnvoye((m) => m + commande.total);
    window.scrollTo({ top: 0 });
  };

  if (envoyee) {
    return (
      <Confirmation
        commande={envoyee}
        paiement={paiement}
        onNouvelle={() => {
          setEnvoyee(null);
          setPanier([]);
          setRemarque("");
        }}
      />
    );
  }

  return (
    <>
      <div
        className={cn(
          "grid gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_26rem]",
          // De la place sous la page pour la barre du bas, sur telephone.
          panier.length > 0 && "max-lg:pb-20",
        )}
      >
        <section className="flex min-w-0 flex-col gap-5" aria-labelledby="pack-articles">
          <div>
            <h2 id="pack-articles" className="text-lg leading-tight font-semibold">
              Les articles
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Ouvrez un article pour le commander.</p>
          </div>
          {tags.length > 0 ? (
            // Une rangee qui defile au doigt sur telephone, et passe a la ligne sur grand ecran.
            <div
              role="group"
              aria-label="Filtrer les articles"
              className="defile-sans-barre -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
            >
              {[null, ...tags].map((tag) => {
                const actif = (tag ?? "") === (filtre ?? "");
                const nombre = filtrerParTag(articles, tag).length;
                return (
                  <button
                    key={tag ?? "tout"}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setFiltre(tag)}
                    className={cn(
                      "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border-2 px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                      actif
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-spanish-bg-lighter bg-spanish-bg-light text-foreground hover:border-primary/60",
                    )}
                  >
                    {tag ?? "Tout"}
                    <span className={cn("text-xs tabular-nums", actif ? "text-primary-foreground/70" : "text-muted-foreground")}>{nombre}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
          {articles.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">Aucun article pour le moment.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-4">
              {visibles.map((a) => (
                <CarteProduit
                  key={a.id}
                  article={a}
                  dansPanier={panier.filter((l) => l.articleId === a.id).reduce((n, l) => n + l.quantite, 0)}
                  onOuvrir={() => ouvrir(a)}
                />
              ))}
            </ul>
          )}
        </section>

        {/* La colonne de droite reste en place : la commande groupee, puis ma commande, qui retrecit et fait defiler ses lignes si la place manque. */}
        <aside
          ref={zonePanier}
          id="ma-commande"
          aria-labelledby="pack-commande"
          className="flex scroll-mt-4 flex-col gap-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]"
        >
          <div className="shrink-0">
            <CommandeGroupee montant={montantGroupe + montantEnvoye} panier={apercu.ok ? apercu.total : 0} />
          </div>
          <form onSubmit={envoyer} className="flex flex-col rounded-xl border border-border bg-card lg:min-h-0">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <ShoppingBag className="size-5 text-spanish-accent-2" aria-hidden="true" />
              <h2 id="pack-commande" className="text-lg font-semibold">
                Ma commande
              </h2>
              {pieces > 0 ? (
                <span className="ms-auto text-sm text-muted-foreground tabular-nums">
                  {pieces} {pieces > 1 ? "pièces" : "pièce"}
                </span>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col gap-2 border-b border-border px-5 py-4">
              <Label htmlFor="pack-qui" className="text-sm">
                Qui commande ?
              </Label>
              <Select
                value={personne}
                onValueChange={(v) => {
                  setPersonne(v);
                  setErreur(null);
                }}
              >
                <SelectTrigger id="pack-qui" className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder="Choisissez votre nom…" />
                </SelectTrigger>
                <SelectContent>
                  {[
                    { libelle: "Hors effectif", liste: personnes.filter((p) => p.origine === "ajout") },
                    { libelle: "L'effectif", liste: personnes.filter((p) => p.origine === "effectif") },
                  ]
                    .filter((groupe) => groupe.liste.length > 0)
                    .map((groupe, rang, groupes) => (
                      <SelectGroup key={groupe.libelle}>
                        {/* Les titres n'apparaissent que s'il y a deux groupes. */}
                        {groupes.length > 1 ? <SelectLabel>{groupe.libelle}</SelectLabel> : null}
                        {groupe.liste.map((p) => (
                          <SelectItem key={p.cle} value={p.cle}>
                            {p.nom}
                          </SelectItem>
                        ))}
                        {rang < groupes.length - 1 ? <SelectSeparator /> : null}
                      </SelectGroup>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Pour un proche, choisissez votre propre nom.</p>
            </div>

            {panier.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted-foreground">Votre commande est vide.</p>
            ) : (
              <ul className="divide-y divide-border px-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto [scrollbar-color:var(--spanish-bg-lighter)_transparent] [scrollbar-width:thin]">
                {panier.map((l, i) => {
                  const ligne = apercu.ok ? apercu.lignes[i] : null;
                  const article = articles.find((a) => a.id === l.articleId);
                  const photo = article ? photosDe(article, l.varianteId ?? "").photos[0] : undefined;
                  return (
                    <li key={l.cle} className="flex gap-3 py-4">
                      <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
                        {photo ? (
                          <ImageOuRepli src={photo.url} className="size-full object-contain" repli={<Shirt className="size-6 text-slate-400" aria-hidden="true" />} />
                        ) : (
                          <Shirt className="size-6 text-slate-400" aria-hidden="true" />
                        )}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm leading-snug font-medium">{ligne?.article ?? article?.nom ?? "Article indisponible"}</p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Retirer ${ligne?.article ?? "cette ligne"}`}
                            onClick={() => setPanier((liste) => liste.filter((x) => x.cle !== l.cle))}
                            className="-me-1 -mt-0.5 size-7 text-muted-foreground hover:text-foreground"
                          >
                            <X className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">{[ligne?.couleur, l.taille ? `Taille ${l.taille}` : ""].filter(Boolean).join(" · ")}</p>
                        {l.numero || l.nom ? (
                          <p className="text-xs">
                            <span className="text-muted-foreground">Flocage </span>
                            <span className={cn(tanker.className, "tracking-wide text-spanish-accent-2")}>{[l.numero, l.nom].filter(Boolean).join(" ")}</span>
                          </p>
                        ) : null}
                        <div className="mt-1.5 flex items-center justify-between gap-3">
                          <Quantite valeur={l.quantite} onChange={(n) => changerQuantite(l.cle, n)} libelle={`Quantité, ${ligne?.article ?? "article"}`} petit />
                          <span className="text-sm font-semibold tabular-nums">
                            {ligne ? formaterPrix(totalDes([{ prixUnitaire: ligne.prixUnitaire, quantite: l.quantite }])) : "?"}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {panier.length > 0 ? (
              <div className="flex shrink-0 flex-col gap-4 border-t border-border px-5 py-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium">Total</span>
                  {apercu.ok ? <Prix euros={apercu.total} className="text-3xl text-spanish-accent-2" /> : <span className="text-sm text-destructive">{apercu.erreur}</span>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pack-remarque" className="text-sm">
                    Remarque <span className="font-normal text-muted-foreground">(facultatif)</span>
                  </Label>
                  <Textarea
                    id="pack-remarque"
                    value={remarque}
                    onChange={(e) => setRemarque(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Une précision pour le club"
                  />
                </div>
                {erreur ? (
                  <p role="alert" className="rounded-md bg-destructive/15 px-3 py-2 text-sm text-destructive">
                    {erreur}
                  </p>
                ) : null}
                <div className="flex flex-col gap-2">
                  <Button type="submit" variant="hub" className="h-12 text-base" disabled={enCours || !apercu.ok}>
                    {enCours ? "Envoi…" : "Envoyer ma commande"}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {paiement.iban ? "Paiement par virement, les coordonnées s'affichent après l'envoi." : "Paiement par virement, le club vous contactera."}
                  </p>
                </div>
              </div>
            ) : null}
          </form>
        </aside>
      </div>

      {/* Sur telephone, la commande en cours reste a portee de pouce. */}
      {panier.length > 0 && !panierVisible ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] motion-safe:animate-in motion-safe:slide-in-from-bottom-4 lg:hidden">
          <Button type="button" variant="hub" onClick={allerAuPanier} className="h-12 w-full justify-between gap-3 rounded-lg px-4">
            <span className="flex min-w-0 items-center gap-2">
              <ShoppingBag className="size-5 shrink-0" aria-hidden="true" />
              {/* Libelle court sur telephone : avec 25 pieces ou un total a
                  quatre chiffres, la barre debordait. */}
              <span className="truncate">
                <span className="max-sm:hidden">Ma commande · </span>
                {pieces} {pieces > 1 ? "pièces" : "pièce"}
              </span>
            </span>
            {apercu.ok ? <Prix euros={apercu.total} className="text-xl" /> : null}
          </Button>
        </div>
      ) : null}

      <Dialog open={fiche.ouvert} onOpenChange={(o) => !o && fermer()}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="flex h-[calc(100dvh-1rem)] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:h-[min(42rem,calc(100dvh-4rem))] sm:max-w-[min(68rem,calc(100%-3rem))]"
        >
          {fiche.article ? (
            <FicheProduit key={fiche.cle} article={fiche.article} flocage={flocage} onAjouter={ajouter} onFermer={fermer} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
