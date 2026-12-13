"use client";

import { GripVertical, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Fenetre, FenetreContenu, FenetreDescription, FenetreEntete, FenetreTitre } from "@/components/hub/fenetre";
import { Etiquette, Panneau, Rien } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { reordonnerArticles } from "@/hub/actions/pack";
import { formaterPrix, tagsDuCatalogue } from "@/hub/pack/calculs";
import { type Article } from "@/hub/pack/schema";
import { cn } from "@/lib/utils";
import { Vignette } from "./article-photos";
import { FicheArticle } from "./fiche-article";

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
                    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="max-w-full text-sm font-medium break-words max-sm:w-full sm:truncate">{a.nom}</span>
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
