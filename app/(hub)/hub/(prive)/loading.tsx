import { Skeleton } from "@/components/ui/skeleton";

/**
 * Ce que l'ecran montre entre le toucher d'un onglet et l'arrivee de la page.
 *
 * Sans ce fichier, rien ne bougeait tant que le serveur n'avait pas fini :
 * une a deux secondes pendant lesquelles on se demande si le toucher a pris.
 * Avec lui, l'onglet s'allume et la page change tout de suite, le contenu
 * suit. La silhouette n'apparait qu'apres un court delai (voir hub.css) : une
 * page qui arrive vite ne clignote pas.
 */
export default function ChargementHub() {
  return (
    <div className="attente-hub flex flex-col gap-4" role="status" aria-label="Chargement de la page">
      <Skeleton className="hidden h-7 w-48 md:block" />
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="divide-y divide-border">
          {[0, 1, 2, 3, 4].map((ligne) => (
            <div key={ligne} className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="size-9 shrink-0 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
