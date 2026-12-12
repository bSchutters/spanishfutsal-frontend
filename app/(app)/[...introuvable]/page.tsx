import { notFound } from "next/navigation";

/**
 * Toute adresse qu'aucune page ne sert arrive ici, et repond 404 dans le
 * gabarit du site : barre de navigation, pied de page, polices.
 *
 * Sans cette route, une adresse inconnue tombait sur `app/not-found.tsx`, a la
 * racine. Or le gabarit racine ne pose ni <html> ni <body> (le site, le Hub et
 * l'admin ont chacun le leur) : la 404 s'affichait nue, sans menu pour repartir.
 * Les routes precises passent toujours avant celle-ci, /hub, /admin et /api
 * compris.
 */
export default function Introuvable() {
  notFound();
}
