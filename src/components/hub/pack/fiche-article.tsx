"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Panneau } from "@/components/hub/mise-en-page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { enregistrerArticle, supprimerArticle } from "@/hub/actions/pack";
import { formaterPrix, prixJoueur, referenceComplete, tauxRemise } from "@/hub/pack/calculs";
import {
  DISPOSITION_FLOCAGE_DEFAUT,
  LIBELLES_LOGO,
  LIBELLES_MODE_REMISE,
  lireTailles,
  MODES_REMISE,
  type Article,
  type DispositionFlocage,
  type ModeRemise,
  type VersionLogo,
  VERSIONS_LOGO,
} from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import { ApercuArticle, ReglagesFlocage, ReglagesLogo, type Vue } from "./article-apercu";
import { PhotosCouleur } from "./article-photos";
import { nombreSaisi, nouvelleCle, nouvelleVariante, type VarianteFormulaire } from "./article-saisie";
import { ChampTags } from "./article-tags";

/**
 * Un bloc a interrupteur de la fiche : un titre, une phrase, l'interrupteur
 * dans l'en-tete, puis son contenu. Pas un Panneau : sans contenu, l'en-tete
 * se suffit, sans trait dessous ; l'interrupteur reste en haut quand la phrase
 * passe sur deux lignes ; et le bloc recoit les evenements qui tournent
 * l'apercu vers la face ou le dos.
 */
function Bloc({
  titre,
  description,
  action,
  children,
  className,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & { titre: string; description?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-lg border border-border bg-card", className)} {...props}>
      <div className={cn("flex items-start justify-between gap-4 px-4 py-3", children ? "border-b border-border" : "")}>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{titre}</h3>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0 pt-0.5">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function FicheArticle({
  article,
  remiseGenerale,
  tagsConnus,
  onFermer,
  onEnregistre,
  onSupprime,
}: {
  article: Article | null;
  remiseGenerale: number;
  /** Les tags des articles du catalogue, proposes a un clic. */
  tagsConnus: string[];
  onFermer: () => void;
  onEnregistre: (article: Article) => void;
  onSupprime: (id: number) => void;
}) {
  const [nom, setNom] = useState(article?.nom ?? "");
  const [confirmation, setConfirmation] = useState(false);
  const [reference, setReference] = useState(article?.reference ?? "");
  const [nomJoma, setNomJoma] = useState(article?.nomJoma ?? "");
  const [description, setDescription] = useState(article?.description ?? "");
  const [prixCatalogue, setPrixCatalogue] = useState(article ? String(article.prixCatalogue).replace(".", ",") : "");
  const [modeRemise, setModeRemise] = useState<ModeRemise>(article?.remise.mode ?? "general");
  const [remiseParticuliere, setRemiseParticuliere] = useState(
    article?.remise.taux !== null && article?.remise.taux !== undefined ? String(article.remise.taux).replace(".", ",") : "",
  );
  const remiseSaisie = {
    mode: modeRemise,
    taux: Number.isFinite(nombreSaisi(remiseParticuliere)) ? nombreSaisi(remiseParticuliere) : null,
  };
  const [tailles, setTailles] = useState(article && article.tailles.length > 0 ? article.tailles.join(", ") : "S, M, L, XL, XXL");
  // Un sac, une gourde : rien a choisir pour le joueur.
  const [sansTaille, setSansTaille] = useState(article ? article.tailles.length === 0 : false);
  const [tags, setTags] = useState<string[]>(article?.tags ?? []);
  const [floquable, setFloquable] = useState(article?.floquable ?? false);
  const [disposition, setDisposition] = useState<DispositionFlocage>({ ...DISPOSITION_FLOCAGE_DEFAUT, ...article?.dispositionFlocage });
  const [essaiNumero, setEssaiNumero] = useState("10");
  const [essaiNom, setEssaiNom] = useState("NOM");
  const [actif, setActif] = useState(article?.actif ?? true);
  const [variantes, setVariantes] = useState<VarianteFormulaire[]>(() =>
    article?.variantes.length
      ? article.variantes.map((v) => ({
          cle: nouvelleCle(),
          id: v.id,
          couleur: v.couleur,
          codeCouleur: v.codeCouleur,
          photos: v.photos,
          photoDosId: v.photoDosId,
          couleursFlocage: v.couleursFlocage,
          logo: v.logo,
        }))
      : [nouvelleVariante()],
  );
  const [enCours, setEnCours] = useState(false);
  // L'apercu suit ce qu'on regle : la couleur qu'on touche, la face pour le logo, le dos pour le flocage.
  const [couleurApercu, setCouleurApercu] = useState<string | null>(null);
  const [vue, setVue] = useState<Vue>("face");

  const changerVariante = (cle: string, partiel: Partial<VarianteFormulaire>) =>
    setVariantes((liste) => liste.map((v) => (v.cle === cle ? { ...v, ...partiel } : v)));
  const prix = Number.isFinite(nombreSaisi(prixCatalogue)) ? prixJoueur(nombreSaisi(prixCatalogue), remiseSaisie, remiseGenerale) : null;
  const aUnDos = variantes.some((v) => v.photoDosId !== null && v.photos.some((p) => p.id === v.photoDosId));

  const supprimer = async () => {
    if (!article) return;
    setEnCours(true);
    const r = await supprimerArticle(article.id);
    setEnCours(false);
    setConfirmation(false);
    if (!r.ok) return void toast.error(r.erreur);
    toast.success(`« ${article.nom} » est supprimé du catalogue.`);
    onSupprime(article.id);
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sansTaille && lireTailles(tailles).length === 0) {
      return void toast.error("Indiquez au moins une taille, ou choisissez « Sans taille ».");
    }
    setEnCours(true);
    const r = await enregistrerArticle({
      id: article?.id ?? null,
      nom,
      reference,
      nomJoma,
      description,
      prixCatalogue: nombreSaisi(prixCatalogue),
      modeRemise,
      remiseParticuliere: modeRemise === "custom" ? nombreSaisi(remiseParticuliere) : null,
      tailles: sansTaille ? [] : lireTailles(tailles),
      tags,
      floquable,
      actif,
      dispositionFlocage: disposition,
      variantes: variantes.map((v) => ({
        id: v.id,
        couleur: v.couleur,
        codeCouleur: v.codeCouleur,
        photoIds: v.photos.map((p) => p.id),
        photoDosId: v.photoDosId,
        couleursFlocage: v.couleursFlocage,
        logo: v.logo,
      })),
    });
    setEnCours(false);
    if (!r.ok || !r.donnees) return void toast.error(r.ok ? "Enregistré, mais impossible à relire." : r.erreur);
    toast.success(article ? "Article enregistré." : "Article ajouté au catalogue.");
    onEnregistre(r.donnees);
  };

  return (
    <form onSubmit={enregistrer} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/*
          Sur grand ecran, les reglages a gauche et l'apercu a droite, qui reste en place pendant qu'on fait defiler.
          Sur telephone, tout se suit : l'apercu arrive juste avant les reglages du logo et du flocage.
        */}
        <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)] lg:grid-rows-[auto_auto_auto_auto_1fr] lg:items-start lg:gap-x-8 lg:px-8">
          <Panneau titre="L'article" niveau="h3" className="lg:col-start-1">
            <div className="flex flex-col gap-4 p-4">
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="article-nom">Nom affiché</Label>
                  <Input id="article-nom" maxLength={80} value={nom} onChange={(e) => setNom(e.target.value)} required className="h-10" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="article-reference">Référence Joma</Label>
                  <Input
                    id="article-reference" maxLength={40}
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="104263"
                    spellCheck={false}
                    className="h-10"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="article-nom-joma">Nom Joma</Label>
                <Input
                  id="article-nom-joma" maxLength={120}
                  value={nomJoma}
                  onChange={(e) => setNomJoma(e.target.value)}
                  placeholder="T-SHIRT MANCHES COURTES CHAMPIONSHIP VIII"
                  className="h-10"
                />
                <p className="text-xs text-muted-foreground">Le nom chez Joma, celui du PDF de commande. Vide, le nom affiché le remplace.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="article-description">Description</Label>
                <Textarea id="article-description" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
                <p className="text-xs text-muted-foreground">Facultative, visible sur la page des joueurs.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="article-tailles">Tailles</Label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                    Sans taille
                    <Switch checked={sansTaille} onCheckedChange={setSansTaille} aria-label="Sans taille" />
                  </label>
                </div>
                {sansTaille ? (
                  <p className="rounded-md bg-secondary/40 px-3 py-2.5 text-xs text-muted-foreground">
                    Un sac, une gourde : le joueur n&apos;a pas de taille à choisir, et le PDF Joma n&apos;en indique pas.
                  </p>
                ) : (
                  <>
                    <Input id="article-tailles" value={tailles} onChange={(e) => setTailles(e.target.value)} className="h-10" />
                    <p className="text-xs text-muted-foreground">
                      Séparées par des virgules, dans l&apos;ordre, comme Joma les nomme : « 35-38, 39-42 » pour des chaussettes.
                    </p>
                  </>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="article-tags">Tags</Label>
                <ChampTags tags={tags} onChange={setTags} connus={tagsConnus} />
                <p className="text-xs text-muted-foreground">Pour ranger les articles : les joueurs filtrent la page par tag. Un mot nouveau se crée depuis la liste.</p>
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-md bg-secondary/40 px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium">Dans le catalogue</span>
                  <span className="block text-xs text-muted-foreground">Décoché, l&apos;article quitte la page des joueurs, mais reste dans les commandes passées.</span>
                </span>
                <Switch checked={actif} onCheckedChange={setActif} aria-label="Dans le catalogue" />
              </label>
            </div>
          </Panneau>

          <Panneau titre="Prix" description="Le prix Joma, logo du club compris, puis la remise du club." niveau="h3" className="lg:col-start-1">
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="article-prix">Prix catalogue (€)</Label>
                <Input
                  id="article-prix"
                  inputMode="decimal"
                  value={prixCatalogue}
                  onChange={(e) => setPrixCatalogue(e.target.value)}
                  required
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="article-remise">Remise</Label>
                <Select value={modeRemise} onValueChange={(m) => setModeRemise(m as ModeRemise)}>
                  <SelectTrigger id="article-remise" className="w-full data-[size=default]:h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODES_REMISE.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m === "general" ? `${LIBELLES_MODE_REMISE[m]} (${remiseGenerale.toLocaleString("fr-BE")} %)` : LIBELLES_MODE_REMISE[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {modeRemise === "custom" ? (
                <div className="flex flex-col gap-1.5 sm:col-start-2">
                  <Label htmlFor="article-remise-particuliere">Remise de cet article (%)</Label>
                  <Input
                    id="article-remise-particuliere"
                    inputMode="decimal"
                    value={remiseParticuliere}
                    onChange={(e) => setRemiseParticuliere(e.target.value)}
                    required
                    className="h-10"
                  />
                </div>
              ) : null}
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-border px-4 py-3">
              <span className="text-sm text-muted-foreground">Prix joueur</span>
              <span className="text-end">
                <span className="text-base font-semibold tabular-nums">{prix !== null ? formaterPrix(prix) : "?"}</span>
                {prix !== null ? (
                  <span className="ms-2 text-xs text-muted-foreground">remise de {tauxRemise(remiseSaisie, remiseGenerale).toLocaleString("fr-BE")} %</span>
                ) : null}
              </span>
            </div>
          </Panneau>

          <Panneau
            titre="Couleurs et photos"
            description="Chacune avec son code couleur Joma et ses photos ; la première photo est la principale. Une seule couleur peut rester sans nom."
            niveau="h3"
            className="lg:col-start-1"
          >
            <div className="flex flex-col gap-3 p-4">
              {variantes.map((v, rang) => (
                <div
                  key={v.cle}
                  className="flex flex-col gap-3 rounded-md border border-border bg-background/40 p-3"
                  onFocusCapture={() => setCouleurApercu(v.cle)}
                  onPointerDownCapture={() => setCouleurApercu(v.cle)}
                >
                  {/* Avec plusieurs couleurs, chacune porte son numero et sa corbeille, en haut de sa carte. */}
                  {variantes.length > 1 ? (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Couleur {rang + 1}</p>
                      <Button
                        type="button"
                        variant="hubSecondary"
                        size="sm"
                        aria-label={`Retirer la couleur ${v.couleur || rang + 1}`}
                        onClick={() => setVariantes((liste) => liste.filter((x) => x.cle !== v.cle))}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  ) : null}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`couleur-${v.cle}`}>Couleur</Label>
                      <Input
                        id={`couleur-${v.cle}`} maxLength={40}
                        value={v.couleur}
                        onChange={(e) => changerVariante(v.cle, { couleur: e.target.value })}
                        placeholder={variantes.length === 1 ? "Facultatif" : "Bleu, blanc…"}
                        className="h-10"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`code-${v.cle}`}>Code couleur Joma</Label>
                      <Input
                        id={`code-${v.cle}`} maxLength={20}
                        value={v.codeCouleur}
                        onChange={(e) => changerVariante(v.cle, { codeCouleur: e.target.value })}
                        placeholder="339"
                        spellCheck={false}
                        className="h-10"
                      />
                    </div>
                  </div>
                  {referenceComplete(reference, v.codeCouleur) ? (
                    <p className="-mt-1 text-xs text-muted-foreground">
                      Chez Joma : <span className="font-mono">{referenceComplete(reference, v.codeCouleur)}</span>
                    </p>
                  ) : null}
                  <PhotosCouleur
                    photos={v.photos}
                    nom={[nom, v.couleur].filter(Boolean).join(" ")}
                    onChange={(photos) => changerVariante(v.cle, { photos })}
                    photoDosId={v.photoDosId}
                    onDos={
                      floquable
                        ? (photoDosId) => {
                            changerVariante(v.cle, { photoDosId });
                            if (photoDosId !== null) setVue("dos");
                          }
                        : undefined
                    }
                  />
                  {floquable || disposition.logoAvant ? (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-3 text-xs">
                      <label className="flex items-center gap-2">
                        <span className="text-muted-foreground">Logo</span>
                        <Select value={v.logo} onValueChange={(logo) => changerVariante(v.cle, { logo: logo as VersionLogo })}>
                          <SelectTrigger size="sm" aria-label="Logo" className="text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {VERSIONS_LOGO.map((l) => (
                              <SelectItem key={l} value={l}>
                                {LIBELLES_LOGO[l]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </label>
                      {floquable ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-muted-foreground">Flocage</span>
                          {(
                            [
                              ["remplissage", "Lettre"],
                              ["contour", "Contour"],
                              ["exterieur", "Contour extérieur"],
                            ] as const
                          ).map(([cle, libelle]) => (
                            <label key={cle} className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="color"
                                value={v.couleursFlocage[cle]}
                                onChange={(e) => changerVariante(v.cle, { couleursFlocage: { ...v.couleursFlocage, [cle]: e.target.value } })}
                                className="size-6 cursor-pointer rounded border border-border bg-transparent"
                              />
                              {libelle}
                            </label>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
              <Button
                type="button"
                variant="hubSecondary"
                size="sm"
                className="self-start"
                onClick={() => setVariantes((liste) => [...liste, nouvelleVariante()])}
              >
                <Plus aria-hidden="true" />
                Ajouter une couleur
              </Button>
            </div>
          </Panneau>

          <section aria-label="Aperçu" className="lg:sticky lg:top-5 lg:col-start-2 lg:row-span-5 lg:row-start-1 lg:self-start">
            <ApercuArticle
              nom={nom}
              prix={prix}
              variantes={variantes}
              couleur={couleurApercu}
              onCouleur={setCouleurApercu}
              vue={vue}
              onVue={setVue}
              disposition={disposition}
              floquable={floquable}
              essaiNumero={essaiNumero}
              essaiNom={essaiNom}
              onEssaiNumero={setEssaiNumero}
              onEssaiNom={setEssaiNom}
            />
          </section>

          <Bloc
            titre="Logo sur la face avant"
            description="Le logo du club sur la photo de face, à la place réglée pour cet article."
            className="lg:col-start-1"
            onFocusCapture={() => setVue("face")}
            onPointerDownCapture={() => setVue("face")}
            action={
              <Switch
                checked={disposition.logoAvant}
                onCheckedChange={(logoAvant) => setDisposition((d) => ({ ...d, logoAvant }))}
                aria-label="Logo sur la face avant"
              />
            }
          >
            {disposition.logoAvant ? <ReglagesLogo disposition={disposition} onDisposition={setDisposition} /> : null}
          </Bloc>

          <Bloc
            titre="Flocage"
            description="Le joueur peut ajouter un numéro et un nom au dos, avec supplément."
            className="lg:col-start-1"
            onFocusCapture={() => setVue("dos")}
            onPointerDownCapture={() => setVue("dos")}
            action={<Switch checked={floquable} onCheckedChange={setFloquable} aria-label="Floquable" />}
          >
            {floquable ? <ReglagesFlocage disposition={disposition} onDisposition={setDisposition} aUnDos={aUnDos} /> : null}
          </Bloc>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-border bg-background px-5 pt-3 pb-3 lg:px-8">
        {article ? (
          <Button
            type="button"
            variant="hubSecondary"
            className="text-destructive"
            onClick={() => setConfirmation(true)}
            disabled={enCours}
          >
            <Trash2 aria-hidden="true" />
            Supprimer
          </Button>
        ) : null}
        <span className="flex-1" />
        <Button type="button" variant="hubSecondary" onClick={onFermer} disabled={enCours}>
          Annuler
        </Button>
        <Button type="submit" variant="hub" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>

      <AlertDialog open={confirmation} onOpenChange={setConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer « {article?.nom} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              Il disparaît du catalogue et de la page des joueurs. Les commandes déjà passées gardent leurs lignes, avec leur nom, leur
              référence et leur prix. Pour le cacher sans le supprimer, décochez plutôt « Dans le catalogue ».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="hubSecondary">Garder</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={enCours}
              onClick={(e) => {
                // La fenetre se ferme une fois la suppression faite, pas au clic.
                e.preventDefault();
                void supprimer();
              }}
            >
              Supprimer l&apos;article
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
