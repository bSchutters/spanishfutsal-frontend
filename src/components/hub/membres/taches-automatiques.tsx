import { Panneau, PastilleStatut } from "@/components/hub/mise-en-page";
import { formaterDateHeure } from "@/hub/dates";
import { COULEURS_ETAT_TACHE, LIBELLES_ETAT_TACHE, TACHES, type TacheSuivie } from "@/hub/taches";

/**
 * Le dernier passage des taches automatiques, pour les administrateurs : une
 * tache en retard veut dire que le cron externe ne l'appelle plus.
 */
export default function TachesAutomatiques({ taches }: { taches: TacheSuivie[] }) {
  return (
    <Panneau
      titre="Tâches automatiques"
      description="Lancées par le cron externe. Une tâche en retard n'est plus appelée."
    >
      <ul className="divide-y divide-border">
        {taches.map(({ nom, passage, etat }) => {
          return (
            <li key={nom} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{TACHES[nom].libelle}</span>
                <span className="block text-xs text-muted-foreground">
                  Prévue {TACHES[nom].rythme}
                  {passage ? ` · dernier passage ${formaterDateHeure(passage.le)}` : ""}
                </span>
              </span>
              <span className="text-xs">
                <PastilleStatut couleur={COULEURS_ETAT_TACHE[etat]} libelle={LIBELLES_ETAT_TACHE[etat]} />
              </span>
            </li>
          );
        })}
      </ul>
    </Panneau>
  );
}
