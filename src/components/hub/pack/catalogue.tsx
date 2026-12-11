"use client";

import { Check, ChevronDown, GripVertical, ImagePlus, Plus, Shirt, Star, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Fenetre, FenetreContenu, FenetreDescription, FenetreEntete, FenetreTitre } from "@/components/hub/fenetre";
import { Etiquette, Panneau, Rien } from "@/components/hub/mise-en-page";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { enregistrerArticle, reordonnerArticles, supprimerArticle } from "@/hub/actions/pack";
import { formaterPrix, prixJoueur, referenceComplete, tagsDuCatalogue, tauxRemise } from "@/hub/pack/calculs";
import {
  COULEURS_FLOCAGE_DEFAUT,
  DISPOSITION_FLOCAGE_DEFAUT,
  LIBELLES_LOGO,
  LIBELLES_MODE_REMISE,
  lireTailles,
  MODES_REMISE,
  type Article,
  type CoteDisposition,
  type CouleursFlocage,
  type DispositionFlocage,
  type ModeRemise,
  type VersionLogo,
  VERSIONS_LOGO,
} from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import ApercuFlocage, { ApercuLogo } from "./apercu-flocage";

type PhotoDeposee = { id: number; url: string };
type Photo = PhotoDeposee | null;
type VarianteFormulaire = {
  cle: string;
  id: string | null;
  couleur: string;
  codeCouleur: string;
  photos: PhotoDeposee[];
  photoDosId: number | null;
  couleursFlocage: CouleursFlocage;
  logo: VersionLogo;
};

const nombreSaisi = (texte: string) => (texte.trim() === "" ? NaN : Number(texte.replace(",", ".")));

let compteur = 0;
const nouvelleVariante = (): VarianteFormulaire => ({
  cle: `v${++compteur}`,
  id: null,
  couleur: "",
  codeCouleur: "",
  photos: [],
  photoDosId: null,
  couleursFlocage: { ...COULEURS_FLOCAGE_DEFAUT },
  logo: "club",
});

const nouvelleCle = () => `v${++compteur}`;

/** La vignette d'un article : la photo de sa premiere couleur, ou une icone. */
function Vignette({ photo, grande = false }: { photo: Photo; grande?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary/40",
        grande ? "size-16" : "size-11",
      )}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.url} alt="" draggable={false} className="size-full object-cover" />
      ) : (
        <Shirt className="size-5 text-muted-foreground" aria-hidden="true" />
      )}
    </span>
  );
}

/** Combien de photos une couleur peut porter. */
const PHOTOS_MAX = 10;

/** La liste avec la photo `id` deplacee au rang `rang`. */
function deplacer(photos: PhotoDeposee[], id: number, rang: number): PhotoDeposee[] {
  const photo = photos.find((p) => p.id === id);
  if (!photo) return photos;
  const reste = photos.filter((p) => p.id !== id);
  return [...reste.slice(0, rang), photo, ...reste.slice(rang)];
}

/**
 * Les photos d'une couleur, par la route des photos du Hub. La premiere est
 * la photo principale, celle de la vignette ; l'etoile en fait passer une
 * autre en tete, et l'ordre se change en glissant les vignettes. Plusieurs
 * fichiers se deposent d'un coup, par le bouton ou laches sur le bloc,
 * l'un apres l'autre.
 */
function PhotosCouleur({
  photos,
  nom,
  onChange,
  photoDosId,
  onDos,
}: {
  photos: PhotoDeposee[];
  nom: string;
  onChange: (photos: PhotoDeposee[]) => void;
  /** Fournis pour un article floquable : la photo de dos, et son choix. */
  photoDosId?: number | null;
  onDos?: (id: number | null) => void;
}) {
  const entree = useRef<HTMLInputElement>(null);
  const [enCours, setEnCours] = useState(0);
  // La photo qu'on glisse : la liste se reordonne en direct sous le pointeur.
  const [tiree, setTiree] = useState<number | null>(null);
  // Des fichiers survolent le bloc, venus du bureau.
  const [survole, setSurvole] = useState(false);
  const triable = photos.length > 1;
  // Les photos du moment : un depot long ne doit pas defaire ce qu'on retire ou reordonne pendant qu'il part.
  const actuelles = useRef(photos);
  useEffect(() => {
    actuelles.current = photos;
  }, [photos]);

  const deposer = async (fichiers: FileList | null) => {
    const liste = Array.from(fichiers ?? []).filter((fichier) => fichier.type.startsWith("image/"));
    if (liste.length === 0) return;
    for (const fichier of liste) {
      if (actuelles.current.length >= PHOTOS_MAX) {
        toast.error(`${PHOTOS_MAX} photos au plus par couleur.`);
        break;
      }
      setEnCours((n) => n + 1);
      try {
        const corps = new FormData();
        corps.append("file", fichier, fichier.name);
        corps.append("alt", nom);
        const reponse = await fetch("/api/hub/photos", { method: "POST", body: corps, credentials: "include" });
        const json = (await reponse.json()) as { id?: number; url?: string; erreur?: string };
        if (!reponse.ok || typeof json.id !== "number") throw new Error(json.erreur ?? `${reponse.status}`);
        const suite = [...actuelles.current, { id: json.id, url: json.url ?? "" }];
        actuelles.current = suite;
        onChange(suite);
      } catch (erreur) {
        toast.error(erreur instanceof Error && erreur.message ? erreur.message : `${fichier.name} n'a pas pu être déposée.`);
      } finally {
        setEnCours((n) => n - 1);
      }
    }
    if (entree.current) entree.current.value = "";
  };

  const fichiers = (e: React.DragEvent) => tiree === null && e.dataTransfer.types.includes("Files");

  return (
    <div
      className={cn("-m-1 flex flex-col gap-2 rounded-md p-1", survole && "bg-accent/40 outline-2 outline-primary outline-dashed")}
      onDragOver={(e) => {
        if (!fichiers(e) || photos.length >= PHOTOS_MAX) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setSurvole(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSurvole(false);
      }}
      onDrop={(e) => {
        if (!fichiers(e)) return;
        e.preventDefault();
        setSurvole(false);
        void deposer(e.dataTransfer.files);
      }}
    >
      {photos.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {photos.map((p, rang) => (
            <li
              key={p.id}
              draggable={triable}
              onDragStart={(e) => {
                setTiree(p.id);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(p.id));
              }}
              onDragOver={(e) => {
                if (tiree === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (tiree !== p.id) onChange(deplacer(photos, tiree, rang));
              }}
              onDrop={(e) => {
                e.preventDefault();
                setTiree(null);
              }}
              onDragEnd={() => setTiree(null)}
              className={cn("relative", triable && "cursor-grab active:cursor-grabbing", tiree === p.id && "opacity-40")}
            >
              <Vignette photo={p} grande />
              {rang === 0 ? (
                <span className="absolute inset-x-0 bottom-0 rounded-b-md bg-black/60 text-center text-[10px] font-medium">Principale</span>
              ) : (
                <button
                  type="button"
                  aria-label="En faire la photo principale"
                  title="En faire la photo principale"
                  onClick={() => onChange([p, ...photos.filter((x) => x.id !== p.id)])}
                  className="absolute bottom-1 left-1 flex size-6 items-center justify-center rounded-full bg-black/60 hover:bg-black/80"
                >
                  <Star className="size-3.5" aria-hidden="true" />
                </button>
              )}
              {onDos ? (
                <button
                  type="button"
                  aria-pressed={p.id === photoDosId}
                  title={p.id === photoDosId ? "Photo de dos : porte l'aperçu du flocage" : "Marquer comme vue de dos"}
                  onClick={() => onDos(p.id === photoDosId ? null : p.id)}
                  className={cn(
                    "absolute top-1 left-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    p.id === photoDosId ? "bg-primary text-primary-foreground" : "bg-black/60 text-white/80 hover:bg-black/80",
                  )}
                >
                  Dos
                </button>
              ) : null}
              <button
                type="button"
                aria-label="Retirer cette photo"
                onClick={() => onChange(photos.filter((x) => x.id !== p.id))}
                className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-black/60 hover:bg-black/80"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {triable ? "Glissez les photos pour changer leur ordre ; déposez-en de nouvelles ici." : "Déposez des photos ici, ou choisissez-les."}
      </p>
      <input
        ref={entree}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => void deposer(e.target.files)}
      />
      <Button
        type="button"
        variant="hubSecondary"
        size="sm"
        className="self-start"
        disabled={enCours > 0 || photos.length >= PHOTOS_MAX}
        onClick={() => entree.current?.click()}
      >
        {enCours > 0 ? <Spinner aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
        {enCours > 0 ? "Dépôt…" : photos.length >= PHOTOS_MAX ? `${PHOTOS_MAX} photos au plus` : photos.length > 0 ? "Ajouter des photos" : "Photos"}
      </Button>
    </div>
  );
}

/**
 * Les tags d'un article, en liste a choix multiple : tous ceux du catalogue,
 * coches s'ils sont sur l'article, et une recherche qui en cree un nouveau a
 * la volee quand le mot tape n'existe pas encore.
 */
function ChampTags({ tags, onChange, connus }: { tags: string[]; onChange: (tags: string[]) => void; connus: string[] }) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const present = (tag: string) => tags.some((t) => t.toLowerCase() === tag.toLowerCase());
  // Ceux du catalogue, puis ceux crees ici et pas encore enregistres.
  const tous = [...connus, ...tags.filter((t) => !connus.some((k) => k.toLowerCase() === t.toLowerCase()))];
  const mot = recherche.trim().replace(/\s+/g, " ").slice(0, 30);
  const filtres = tous.filter((t) => t.toLowerCase().includes(mot.toLowerCase()));
  const nouveau = mot && !tous.some((t) => t.toLowerCase() === mot.toLowerCase()) ? mot : null;

  const basculer = (tag: string) => {
    if (present(tag)) onChange(tags.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    else if (tags.length < 10) onChange([...tags, tag]);
  };
  const creer = (tag: string) => {
    basculer(tag);
    setRecherche("");
  };

  return (
    <Popover
      open={ouvert}
      onOpenChange={(o) => {
        setOuvert(o);
        if (!o) setRecherche("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id="article-tags"
          className="flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-md border-2 border-spanish-bg-lighter bg-spanish-bg-light px-2 py-1.5 text-start transition-colors outline-none hover:bg-spanish-bg-lighter focus-visible:ring-[3px] focus-visible:ring-spanish-accent/50"
        >
          {tags.length > 0 ? (
            tags.map((t) => (
              <Badge key={t} variant="doux">
                {t}
              </Badge>
            ))
          ) : (
            <span className="px-1 text-sm text-muted-foreground">Choisir ou créer des tags…</span>
          )}
          <ChevronDown className="ms-auto size-4 shrink-0 opacity-50" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        <div className="border-b border-border p-2">
          <input
            autoFocus
            aria-label="Chercher ou créer un tag"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Entree cree le mot tape, ou coche le seul tag qui lui correspond, sans envoyer la fiche.
              e.preventDefault();
              if (nouveau) creer(nouveau);
              else if (filtres.length === 1) creer(filtres[0]);
            }}
            placeholder="Chercher ou créer un tag"
            className="h-8 w-full bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <ul role="listbox" aria-label="Tags" aria-multiselectable="true" className="max-h-60 overflow-y-auto p-1">
          {filtres.map((t) => (
            <li key={t}>
              <button
                type="button"
                role="option"
                aria-selected={present(t)}
                onClick={() => basculer(t)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start text-sm transition-colors hover:bg-spanish-bg-lighter focus-visible:bg-spanish-bg-lighter focus-visible:outline-none"
              >
                <Check className={cn("size-4 shrink-0 text-primary", present(t) ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                {t}
              </button>
            </li>
          ))}
          {nouveau ? (
            <li>
              <button
                type="button"
                onClick={() => creer(nouveau)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start text-sm text-primary transition-colors hover:bg-spanish-bg-lighter focus-visible:bg-spanish-bg-lighter focus-visible:outline-none"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                Créer « {nouveau} »
              </button>
            </li>
          ) : null}
          {filtres.length === 0 && !nouveau ? (
            <li className="px-2 py-1.5 text-sm text-muted-foreground">Aucun tag pour l&apos;instant : tapez-en un.</li>
          ) : null}
        </ul>
        {tags.length >= 10 ? <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">Dix tags au plus par article.</p> : null}
      </PopoverContent>
    </Popover>
  );
}

/** Les curseurs d'une disposition, en pourcentage de la photo, ou en degres pour un angle. */
function curseurDe(disposition: DispositionFlocage, onDisposition: (d: DispositionFlocage) => void) {
  return function curseur(cle: CoteDisposition, libelle: string, min: number, max: number, unite: "%" | "°" = "%") {
    return (
      <label className="flex flex-col gap-1 text-xs">
        <span className="flex justify-between text-muted-foreground">
          {libelle}
          <span className="tabular-nums">
            {disposition[cle].toLocaleString("fr-BE")}
            {unite === "%" ? " %" : "°"}
          </span>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={0.5}
          value={disposition[cle]}
          onChange={(e) => onDisposition({ ...disposition, [cle]: Number(e.target.value) })}
          className="accent-primary"
        />
      </label>
    );
  };
}

/** Remet les reglages donnes a leur valeur par defaut, sans toucher aux autres. */
const remettre = (disposition: DispositionFlocage, cles: CoteDisposition[]): DispositionFlocage => ({
  ...disposition,
  ...Object.fromEntries(cles.map((cle) => [cle, DISPOSITION_FLOCAGE_DEFAUT[cle]])),
});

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

/** Un groupe de reglages sous un petit titre, « Numéro », « Sponsors »... */
function Groupe({ titre, action, children }: { titre: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{titre}</p>
        {action}
      </div>
      {children ? <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">{children}</div> : null}
    </div>
  );
}

/** Le choix de la couleur d'un apercu, des qu'il y en a plusieurs. */
function ChoixCouleur({ variantes, choisie, onChoisir }: { variantes: VarianteFormulaire[]; choisie: string; onChoisir: (cle: string) => void }) {
  if (variantes.length < 2) return null;
  return (
    <ToggleGroup
      type="single"
      variant="puce"
      size="compact"
      spacing={1.5}
      value={choisie}
      onValueChange={(cle) => cle && onChoisir(cle)}
      aria-label="Couleur de l'aperçu"
      className="flex-wrap"
    >
      {variantes.map((v) => (
        <ToggleGroupItem
          key={v.cle}
          value={v.cle}
        >
          {v.couleur || "Sans nom"}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

type Vue = "face" | "dos";

/**
 * L'article tel que le joueur le verra, sous les yeux pendant tous les
 * reglages : une couleur, sa face avec le logo du club, son dos avec les
 * sponsors, le numero et le nom d'essai, puis son nom et son prix.
 */
function ApercuArticle({
  nom,
  prix,
  variantes,
  couleur,
  onCouleur,
  vue,
  onVue,
  disposition,
  floquable,
  essaiNumero,
  essaiNom,
  onEssaiNumero,
  onEssaiNom,
}: {
  nom: string;
  prix: number | null;
  variantes: VarianteFormulaire[];
  couleur: string | null;
  onCouleur: (cle: string) => void;
  vue: Vue;
  onVue: (vue: Vue) => void;
  disposition: DispositionFlocage;
  floquable: boolean;
  essaiNumero: string;
  essaiNom: string;
  onEssaiNumero: (v: string) => void;
  onEssaiNom: (v: string) => void;
}) {
  const avecPhotos = variantes.filter((v) => v.photos.length > 0);
  const variante = avecPhotos.find((v) => v.cle === couleur) ?? avecPhotos[0];

  if (!variante) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-8 text-center text-sm text-muted-foreground">
        <Shirt className="size-8" aria-hidden="true" />
        Ajoutez des photos à une couleur : l&apos;article s&apos;affiche ici, tel que le joueur le verra.
      </div>
    );
  }

  const principale = variante.photos[0];
  const photoDos = variante.photos.find((p) => p.id === variante.photoDosId) ?? null;
  const dos = vue === "dos" && photoDos !== null;
  const affiche: Vue = dos ? "dos" : "face";
  const photo = dos && photoDos ? photoDos : principale;
  // Le logo de la face avant ne se pose pas sur une photo principale qui serait celle du dos.
  const logoAvant = disposition.logoAvant && principale.id !== variante.photoDosId;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <ChoixCouleur variantes={avecPhotos} choisie={variante.cle} onChoisir={onCouleur} />
        <ToggleGroup
          type="single"
          variant="segment"
          spacing={0.5}
          value={affiche}
          // Toucher le cote affiche le garde choisi, sans le decocher.
          onValueChange={(cote) => onVue((cote || affiche) as Vue)}
          aria-label="Côté de l'article"
          className="ms-auto bg-secondary p-0.5"
        >
          {(["face", "dos"] as const).map((cote) => {
            const sansDos = cote === "dos" && !photoDos;
            return (
              <ToggleGroupItem
                key={cote}
                value={cote}
                disabled={sansDos}
                title={sansDos ? "Marquez la photo de dos de cette couleur : bouton « Dos » sur sa vignette." : undefined}
                // Desactive, le bouton garde le pointeur : son titre explique comment marquer la photo de dos.
                className="h-6 px-3 text-xs disabled:pointer-events-auto disabled:cursor-not-allowed disabled:opacity-40"
              >
                {cote === "face" ? "Face" : "Dos"}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </div>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="" className="size-full object-contain" />
        {dos ? (
          floquable ? (
            <ApercuFlocage numero={essaiNumero} nom={essaiNom.trim()} couleurs={variante.couleursFlocage} disposition={disposition} logo={variante.logo} />
          ) : null
        ) : logoAvant ? (
          <ApercuLogo disposition={disposition} logo={variante.logo} />
        ) : null}
      </div>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium">{[nom.trim() || "Nouvel article", variante.couleur].filter(Boolean).join(" · ")}</span>
        {prix !== null ? <span className="shrink-0 font-semibold tabular-nums">{formaterPrix(prix)}</span> : null}
      </p>
      {dos && floquable ? (
        <div className="grid grid-cols-[5rem_1fr] gap-2">
          <Input
            aria-label="Numéro d'essai"
            inputMode="numeric"
            maxLength={2}
            value={essaiNumero}
            onChange={(e) => onEssaiNumero(e.target.value.replace(/\D/g, ""))}
          />
          <Input aria-label="Nom d'essai" value={essaiNom} onChange={(e) => onEssaiNom(e.target.value.toUpperCase())} />
        </div>
      ) : null}
    </div>
  );
}

/** Les reglages du logo de la face avant : sa place, puis de quoi suivre une photo de biais. */
function ReglagesLogo({ disposition, onDisposition }: { disposition: DispositionFlocage; onDisposition: (d: DispositionFlocage) => void }) {
  const curseur = curseurDe(disposition, onDisposition);
  return (
    <div className="flex flex-col gap-5 p-4">
      <Groupe titre="Place">
        {curseur("logoX", "Position horizontale", 5, 95)}
        {curseur("logoY", "Hauteur", 5, 80)}
        {curseur("logoTaille", "Taille", 2, 30)}
      </Groupe>
      <Groupe titre="Photo de biais">
        {curseur("logoLargeur", "Largeur", 30, 100)}
        {curseur("logoInclinaison", "Inclinaison", -45, 45, "°")}
        {curseur("logoRotation", "Rotation", -45, 45, "°")}
      </Groupe>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Sur la photo principale de chaque couleur : glissez la photo de face en premier.</p>
        <Button
          type="button"
          variant="hubSecondary"
          size="sm"
          onClick={() => onDisposition(remettre(disposition, ["logoX", "logoY", "logoTaille", "logoLargeur", "logoInclinaison", "logoRotation"]))}
        >
          Position par défaut
        </Button>
      </div>
    </div>
  );
}

/** Les reglages du flocage : le numero, le nom et les sponsors du club. */
function ReglagesFlocage({
  disposition,
  onDisposition,
  aUnDos,
}: {
  disposition: DispositionFlocage;
  onDisposition: (d: DispositionFlocage) => void;
  aUnDos: boolean;
}) {
  const curseur = curseurDe(disposition, onDisposition);
  return (
    <div className="flex flex-col gap-5 p-4">
      {aUnDos ? null : (
        <p className="rounded-md bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
          Marquez la photo de dos d&apos;une couleur (bouton « Dos » sur sa vignette) : le flocage s&apos;y place, et l&apos;aperçu le montre.
        </p>
      )}
      <Groupe titre="Numéro">
        {curseur("numeroY", "Hauteur", 10, 80)}
        {curseur("numeroHauteur", "Taille", 5, 40)}
      </Groupe>
      <Groupe titre="Nom">
        {curseur("nomY", "Hauteur", 5, 90)}
        {curseur("nomHauteur", "Taille", 1, 12)}
        {curseur("nomLargeurMax", "Largeur maximale", 10, 80)}
      </Groupe>
      <Groupe
        titre="Sponsors du club"
        action={
          <Switch
            checked={disposition.sponsors}
            onCheckedChange={(sponsors) => onDisposition({ ...disposition, sponsors })}
            aria-label="Sponsors du club"
          />
        }
      >
        {disposition.sponsors ? (
          <>
            {curseur("sponsorHautY", "Hauteur de Sofexia", 5, 60)}
            {curseur("sponsorBasY", "Hauteur de Wabee", 30, 95)}
            {curseur("sponsorLargeur", "Largeur", 5, 50)}
          </>
        ) : null}
      </Groupe>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Sofexia au-dessus du numéro, Wabee en dessous, dans la couleur des lettres.</p>
        <Button
          type="button"
          variant="hubSecondary"
          size="sm"
          onClick={() =>
            onDisposition(remettre(disposition, ["nomY", "nomHauteur", "nomLargeurMax", "numeroY", "numeroHauteur", "sponsorHautY", "sponsorBasY", "sponsorLargeur"]))
          }
        >
          Positions par défaut
        </Button>
      </div>
    </div>
  );
}

function FicheArticle({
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
                  <Input id="article-nom" value={nom} onChange={(e) => setNom(e.target.value)} required className="h-10" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="article-reference">Référence Joma</Label>
                  <Input
                    id="article-reference"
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
                  id="article-nom-joma"
                  value={nomJoma}
                  onChange={(e) => setNomJoma(e.target.value)}
                  placeholder="T-SHIRT MANCHES COURTES CHAMPIONSHIP VIII"
                  className="h-10"
                />
                <p className="text-xs text-muted-foreground">Le nom chez Joma, celui du PDF de commande. Vide, le nom affiché le remplace.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="article-description">Description</Label>
                <Textarea id="article-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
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
                        id={`couleur-${v.cle}`}
                        value={v.couleur}
                        onChange={(e) => changerVariante(v.cle, { couleur: e.target.value })}
                        placeholder={variantes.length === 1 ? "Facultatif" : "Bleu, blanc…"}
                        className="h-10"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`code-${v.cle}`}>Code couleur Joma</Label>
                      <Input
                        id={`code-${v.cle}`}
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

      <div className="flex shrink-0 items-center gap-2 border-t border-border bg-background px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-8">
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

/**
 * Le catalogue du Pack : les articles actifs, puis ceux retires, estompes.
 * Un clic ouvre la fiche ; en lecture seule, la liste ne s'ouvre pas.
 * L'ordre se change en glissant les articles, ou aux fleches depuis leur
 * poignee : il s'enregistre au lacher, et la page des joueurs le suit. Un
 * article reste du cote des actifs ou de celui des retires.
 */
export default function Catalogue({
  articles: initiaux,
  peutEditer,
  remiseGenerale,
}: {
  articles: Article[];
  peutEditer: boolean;
  remiseGenerale: number;
}) {
  const [articles, setArticles] = useState(initiaux);
  const [ouverture, setOuverture] = useState<{ ouvert: boolean; article: Article | null; cle: number }>({
    ouvert: false,
    article: null,
    cle: 0,
  });
  // L'article qu'on glisse : la liste se reordonne en direct sous le pointeur.
  const [tiree, setTiree] = useState<number | null>(null);
  // La liste d'avant le glisser, rendue si l'article est lache hors de la liste ou sur Echap.
  const avant = useRef<Article[] | null>(null);
  const depose = useRef(false);
  // Un envoi a la fois : pendant qu'il part, seul le dernier ordre demande attend son tour.
  const envoi = useRef<{ enCours: boolean; suivant: number[] | null }>({ enCours: false, suivant: null });
  // Le rang de chaque article tel que la base le connait, pour revenir en arriere si un envoi echoue.
  const enBase = useRef(new Map(initiaux.map((a) => [a.id, a.ordre])));
  const triable = peutEditer && articles.length > 1;

  const tri = (a: Article, b: Article) => Number(b.actif) - Number(a.actif) || a.ordre - b.ordre || a.nom.localeCompare(b.nom, "fr");

  // Fiche ouverte, une photo lachee hors du bloc d'une couleur ne doit pas ouvrir le fichier a la place de la fiche.
  useEffect(() => {
    if (!ouverture.ouvert) return;
    const garder = (e: DragEvent) => {
      if (e.defaultPrevented || !e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      if (e.type === "drop") toast.info("Déposez les photos sur le bloc d'une couleur.");
    };
    window.addEventListener("dragover", garder);
    window.addEventListener("drop", garder);
    return () => {
      window.removeEventListener("dragover", garder);
      window.removeEventListener("drop", garder);
    };
  }, [ouverture.ouvert]);

  const ouvrir = (article: Article | null) => setOuverture((o) => ({ ouvert: true, article, cle: o.cle + 1 }));
  const fermer = () => setOuverture((o) => ({ ...o, ouvert: false }));
  const supprime = (id: number) => {
    setArticles((liste) => liste.filter((a) => a.id !== id));
    fermer();
  };
  const enregistre = (article: Article) => {
    setArticles((liste) => {
      const autres = liste.filter((a) => a.id !== article.id);
      return [...autres, article].sort(tri);
    });
    fermer();
  };

  // La liste avec l'article `id` au rang `rang`, chaque article renumerote a sa nouvelle place.
  const deplace = (liste: Article[], id: number, rang: number): Article[] => {
    const article = liste.find((a) => a.id === id);
    if (!article) return liste;
    const reste = liste.filter((a) => a.id !== id);
    return [...reste.slice(0, rang), article, ...reste.slice(rang)].map((a, i) => (a.ordre === i ? a : { ...a, ordre: i }));
  };

  // L'ordre affiche part en base ; s'il echoue, la liste reprend le dernier ordre enregistre.
  const enregistrerOrdre = async (liste: Article[]) => {
    envoi.current.suivant = liste.map((a) => a.id);
    if (envoi.current.enCours) return;
    envoi.current.enCours = true;
    while (envoi.current.suivant) {
      const ids = envoi.current.suivant;
      envoi.current.suivant = null;
      const r = await reordonnerArticles(ids).catch(() => ({
        ok: false as const,
        erreur: "L'ordre n'a pas pu être enregistré. Vérifiez votre connexion et réessayez.",
      }));
      if (!r.ok) {
        envoi.current.suivant = null;
        setArticles((l) => l.map((a) => ({ ...a, ordre: enBase.current.get(a.id) ?? a.ordre })).sort(tri));
        toast.error(r.erreur);
        break;
      }
      ids.forEach((id, rang) => enBase.current.set(id, rang));
      if (!envoi.current.suivant) toast.success("Ordre enregistré.", { id: "ordre-catalogue" });
    }
    envoi.current.enCours = false;
  };

  // Depuis la poignee, les fleches font monter ou descendre l'article d'un rang.
  const auClavier = (e: React.KeyboardEvent<HTMLElement>, article: Article, rang: number) => {
    const pas = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (pas === 0) return;
    e.preventDefault();
    if (articles[rang + pas]?.actif !== article.actif) return;
    const suite = deplace(articles, article.id, rang + pas);
    setArticles(suite);
    void enregistrerOrdre(suite);
    // La poignee garde le focus, meme si sa ligne a change de place dans la page.
    const poignee = e.currentTarget;
    requestAnimationFrame(() => poignee.focus());
  };

  return (
    <Panneau
      titre="Catalogue"
      description="Les articles Joma proposés aux joueurs."
      actions={
        peutEditer ? (
          <Button type="button" variant="hub" size="sm" onClick={() => ouvrir(null)}>
            <Plus aria-hidden="true" />
            Ajouter
          </Button>
        ) : null
      }
    >
      {articles.length === 0 ? (
        <Rien>Aucun article pour l&apos;instant.</Rien>
      ) : (
        <>
          {triable ? <p className="px-4 pt-3 text-xs text-muted-foreground">Glissez les articles pour changer leur ordre sur la page des joueurs.</p> : null}
          {/* Lache n'importe ou sur la liste, l'ordre affiche s'enregistre. */}
          <ul
            className="divide-y divide-border"
            onDragOver={(e) => {
              if (tiree === null) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={(e) => {
              if (tiree === null) return;
              e.preventDefault();
              depose.current = true;
              setTiree(null);
              const precedente = avant.current;
              if (precedente && articles.some((a, rang) => a.id !== precedente[rang]?.id)) void enregistrerOrdre(articles);
            }}
          >
            {articles.map((a, rang) => (
              <li
                key={a.id}
                draggable={triable}
                onDragStart={(e) => {
                  avant.current = articles;
                  depose.current = false;
                  setTiree(a.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(a.id));
                }}
                onDragOver={() => {
                  if (tiree === null || tiree === a.id) return;
                  // Un actif reste parmi les actifs, un retire parmi les retires.
                  if (articles.find((x) => x.id === tiree)?.actif === a.actif) setArticles(deplace(articles, tiree, rang));
                }}
                onDragEnd={() => {
                  if (!depose.current && avant.current) setArticles(avant.current);
                  avant.current = null;
                  setTiree(null);
                }}
                className={cn(
                  "flex transition-colors",
                  peutEditer && "hover:bg-accent/40",
                  !a.actif && "opacity-50",
                  tiree === a.id && "opacity-40",
                )}
              >
                {triable ? (
                  // Pas un vrai bouton : Firefox ne lance pas de glisser depuis un bouton.
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Déplacer ${a.nom}`}
                    aria-keyshortcuts="ArrowUp ArrowDown"
                    title="Glissez, ou utilisez les flèches haut et bas"
                    onKeyDown={(e) => auClavier(e, a, rang)}
                    className="flex shrink-0 cursor-grab items-center ps-3 text-muted-foreground hover:text-foreground focus-visible:bg-accent/40 focus-visible:text-foreground focus-visible:outline-none active:cursor-grabbing"
                  >
                    <GripVertical className="size-4" aria-hidden="true" />
                  </span>
                ) : null}
                <button
                  type="button"
                  disabled={!peutEditer}
                  onClick={() => ouvrir(a)}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-3 py-3 pe-4 text-left focus-visible:bg-accent/40 focus-visible:outline-none",
                    triable ? "ps-2" : "ps-4",
                  )}
                >
                  <Vignette photo={a.variantes.find((v) => v.photos.length > 0)?.photos[0] ?? null} />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-medium">{a.nom}</span>
                      {a.tags.map((t) => (
                        <Etiquette key={t}>{t}</Etiquette>
                      ))}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[
                        a.reference,
                        a.variantes.map((v) => v.couleur).filter(Boolean).join(", "),
                        a.tailles.length > 0 ? a.tailles.join(" ") : "sans taille",
                        a.floquable ? "floquable" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  {!a.actif ? <Etiquette>Retiré</Etiquette> : null}
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-sm font-semibold">{formaterPrix(a.prix)}</span>
                    {a.prix !== a.prixCatalogue ? (
                      <span className="block text-[11px] text-muted-foreground line-through">{formaterPrix(a.prixCatalogue)}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Une fenetre centree, presque plein ecran, plutot qu'un panneau glisse depuis le bord. */}
      <Fenetre open={ouverture.ouvert} onOpenChange={(o) => !o && fermer()}>
        <FenetreContenu
          className="h-[calc(100dvh-1rem)] max-w-[calc(100%-1rem)] sm:h-[calc(100dvh-3rem)] sm:max-w-[min(88rem,calc(100%-3rem))]"
          // Pas de clavier qui surgit sur telephone a l'ouverture : le nom n'est pas forcement ce qu'on vient changer.
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <FenetreEntete className="lg:px-8">
            <FenetreTitre>{ouverture.article ? ouverture.article.nom : "Nouvel article"}</FenetreTitre>
            <FenetreDescription>Un article Joma du pack : son prix, ses couleurs et son marquage, avec l&apos;aperçu du joueur.</FenetreDescription>
          </FenetreEntete>
          {/* Garde la fiche pendant l'animation de fermeture ; la cle la remonte a chaque ouverture. */}
          {ouverture.cle > 0 ? (
            <FicheArticle
              key={ouverture.cle}
              article={ouverture.article}
              remiseGenerale={remiseGenerale}
              tagsConnus={tagsDuCatalogue(articles)}
              onFermer={fermer}
              onEnregistre={enregistre}
              onSupprime={supprime}
            />
          ) : null}
        </FenetreContenu>
      </Fenetre>
    </Panneau>
  );
}
