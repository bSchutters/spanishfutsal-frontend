"use client";

import ImageOuRepli from "@/components/hub/image-ou-repli";
import { ImagePlus, Shirt, Star, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { type Photo, type PhotoDeposee } from "./article-saisie";

/** La vignette d'un article : la photo de sa premiere couleur, ou une icone. */
export function Vignette({ photo, grande = false }: { photo: Photo; grande?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary/40",
        grande ? "size-16" : "size-11",
      )}
    >
      {photo ? (
        <ImageOuRepli src={photo.url} draggable={false} className="size-full object-cover" repli={<Shirt className="size-5 text-muted-foreground" aria-hidden="true" />} />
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
export function PhotosCouleur({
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
