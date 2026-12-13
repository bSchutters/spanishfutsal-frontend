"use client";

import type { EventChangeInfo, EventInput } from "@fullcalendar/react";
import frLocale from "@fullcalendar/react/locales/fr";
import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { EventCalendar } from "@/components/event-calendar";
import { useCleFiche } from "@/components/hub/fenetre";
import { Panneau, Pastille, Rien } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deplacerEvenement } from "@/hub/actions/evenements";
import type { EvenementCalendrier, EvenementDetail, References } from "@/hub/calendrier/donnees";
import { COULEURS_STATUT } from "@/hub/calendrier/schema";
import BarreFiltres from "./barre-filtres";
import DetailEvenement from "./detail-evenement";
import {
  abonnerFiltres,
  ecrireFiltres,
  filtresServeur,
  lireFiltresMemorises,
  passeLesFiltres,
  type Filtres,
} from "./filtres";
import FormulaireEvenement, { type EtatFormulaire } from "./formulaire-evenement";

const VUES = ["dayGridMonth", "timeGridWeek", "listWeek"];

// Sur mobile, « 14–20 septembre 2026 » ne tient pas a cote des boutons :
// les vues de la semaine prennent un titre court, « 14–20 sept. ». L annee
// se lit dans la vue mois.
const TITRE_COURT = { day: "numeric", month: "short" } as const;
// Le mois aussi : « décembre 2026 » etait coupe en « décembre 2… ».
const MOIS_COURT = { month: "short", year: "numeric" } as const;
const VUES_MOBILE = {
  dayGridMonth: { titleFormat: MOIS_COURT },
  timeGridWeek: { titleFormat: TITRE_COURT },
  listWeek: { titleFormat: TITRE_COURT },
};

const VUE_MOIS = "dayGridMonth";

const debutDuJour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const memeJour = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Les evenements qui touchent un jour, dans l'ordre de la journee. */
function evenementsDuJour(evenements: EvenementCalendrier[], jour: Date): EvenementCalendrier[] {
  const debut = jour.getTime();
  const fin = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate() + 1).getTime();
  return evenements
    .filter((ev) => {
      const commence = new Date(ev.debut).getTime();
      const finit = ev.fin ? new Date(ev.fin).getTime() : commence;
      return commence < fin && (finit > debut || commence >= debut);
    })
    .sort((a, b) => Number(b.journeeEntiere) - Number(a.journeeEntiere) || a.debut.localeCompare(b.debut));
}

type Props = {
  references: References;
  peutEditer: boolean;
  utilisateurId: number;
  estAdmin: boolean;
  /** Decide par le serveur d'apres l'appareil : liste d'abord, page qui defile. */
  mobile: boolean;
};

function versEntree(ev: EvenementCalendrier, peutEditer: boolean): EventInput {
  const deplacable = peutEditer && !ev.recurrent && ev.source !== "lffs";
  return {
    id: ev.cle,
    title: ev.titre,
    start: ev.debut,
    end: ev.fin ?? undefined,
    allDay: ev.journeeEntiere,
    color: ev.couleur ?? undefined,
    editable: deplacable,
    extendedProps: {
      evenementId: ev.id,
      annule: ev.annule,
      deplacable,
      couleurStatut: ev.categorie === "post" && ev.statut ? COULEURS_STATUT[ev.statut] : null,
    },
  };
}

/**
 * Le calendrier du club : mois, semaine ou liste, la liste d'abord sur un
 * telephone. Les evenements sont lus par plage affichee, les filtres
 * s'appliquent dans le navigateur et s'y memorisent.
 */
export default function Calendrier({ references, peutEditer, utilisateurId, estAdmin, mobile }: Props) {
  const filtres = useSyncExternalStore(abonnerFiltres, lireFiltresMemorises, filtresServeur);
  const parametres = useSearchParams();
  const [evenements, setEvenements] = useState<EvenementCalendrier[]>([]);
  // Un lien vers un evenement (flux, notification) ouvre son panneau d'emblee.
  const [detailId, setDetailId] = useState<number | null>(() => {
    const demande = Number(parametres.get("evenement"));
    return Number.isInteger(demande) && demande > 0 ? demande : null;
  });
  const cleDetail = useCleFiche(detailId);
  const [formulaire, setFormulaire] = useState<EtatFormulaire | null>(null);
  const plage = useRef<{ debut: string; fin: string } | null>(null);
  // Sur telephone, une case du mois fait 46 px : un titre n'y tient pas.
  // Toucher un jour le choisit, et ses evenements se lisent en entier dans
  // la liste sous la grille.
  const [vue, setVue] = useState(VUE_MOIS);
  const [jour, setJour] = useState<Date | null>(null);
  const listeDuJour = useRef<HTMLDivElement>(null);
  const parJour = mobile && vue === VUE_MOIS;

  const choisirJour = (date: Date) => {
    setJour(debutDuJour(date));
    // La liste est sous la grille : on l'amene a l'ecran si elle n'y est pas.
    requestAnimationFrame(() => listeDuJour.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };
  // Sur un telephone, la liste d'abord, et le calendrier prend la hauteur de
  // son contenu : c'est la page qui defile. Sur grand ecran, il remplit
  // l'espace restant et defile lui-meme.
  // La vue mois partout : Bryan la prefere aussi sur telephone.
  const vueInitiale = VUE_MOIS;

  const charger = useCallback(async () => {
    if (!plage.current) return;
    const { debut, fin } = plage.current;
    try {
      const reponse = await fetch(
        `/api/hub/evenements?debut=${encodeURIComponent(debut)}&fin=${encodeURIComponent(fin)}`,
        { credentials: "include" },
      );
      if (!reponse.ok) throw new Error(String(reponse.status));
      const json = (await reponse.json()) as { evenements: EvenementCalendrier[] };
      setEvenements(json.evenements);
    } catch {
      toast.error("Impossible de charger les événements.");
    }
  }, []);

  const changerFiltres = (f: Filtres) => ecrireFiltres(f);

  const entrees = useMemo(
    () => evenements.filter((ev) => passeLesFiltres(ev, filtres, utilisateurId)).map((ev) => versEntree(ev, peutEditer)),
    [evenements, filtres, utilisateurId, peutEditer],
  );

  const duJour = useMemo(
    () =>
      jour
        ? evenementsDuJour(
            evenements.filter((ev) => passeLesFiltres(ev, filtres, utilisateurId)),
            jour,
          )
        : [],
    [evenements, filtres, utilisateurId, jour],
  );

  const ouvrirModification = (detail: EvenementDetail) => {
    setDetailId(null);
    setFormulaire({ mode: "modifier", detail });
  };

  const apresDeplacement = (info: EventChangeInfo) => {
    const id = Number(info.event.extendedProps.evenementId);
    const debut = info.event.start?.toISOString();
    const fin = info.event.end ? info.event.end.toISOString() : null;
    if (!debut) return info.revert();

    void (async () => {
      const r = await deplacerEvenement({ id, debut, fin });
      if (!r.ok || !r.donnees) {
        info.revert();
        toast.error(r.ok ? "Déplacement impossible." : r.erreur);
        return;
      }
      const avant = r.donnees;
      toast.success("Événement déplacé.", {
        action: {
          label: "Annuler",
          onClick: () => {
            void (async () => {
              const retour = await deplacerEvenement({ id, debut: avant.debut, fin: avant.fin });
              if (!retour.ok) toast.error(retour.erreur);
              void charger();
            })();
          },
        },
      });
    })();
  };

  return (
    <div className={mobile ? "flex flex-col gap-4" : "flex min-h-0 flex-1 flex-col gap-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BarreFiltres references={references} filtres={filtres} onChange={changerFiltres} />
        {peutEditer ? (
          <Button variant="hub" size="sm" onClick={() => setFormulaire({ mode: "creer" })}>
            <Plus aria-hidden="true" />
            {/* Sur mobile, l'icone suffit : filtres, interrupteur et bouton tiennent sur une ligne. */}
            <span className="max-md:sr-only">Nouvel événement</span>
          </Button>
        ) : null}
      </div>

      <EventCalendar
          className={mobile ? "text-sm" : "min-h-[28rem] flex-1 text-sm"}
          locale={frLocale}
          firstDay={1}
          initialView={vueInitiale}
          availableViews={VUES}
          height={mobile ? "auto" : "100%"}
          // Sur mobile, c'est la page qui defile : l'en-tete des jours colle
          // alors au milieu de l'ecran et recouvre les evenements. On le
          // laisse defiler avec le reste.
          tableHeaderSticky={!mobile}
          views={mobile ? VUES_MOBILE : undefined}
          events={entrees}
          // Un bloc colore pour tous, meme a heure fixe dans la vue mois :
          // sans cela FullCalendar les montre en simple point.
          eventDisplay="block"
          // Au doigt, faire glisser un evenement se confond avec faire
          // defiler la page : sur telephone, une date se change dans la fiche.
          editable={peutEditer && !mobile}
          nowIndicator
          dayMaxEvents={mobile ? 3 : 4}
          // Le jour choisi se voit dans la grille. Les trois premieres classes
          // sont celles du theme, que cette option remplace.
          dayCellClass={(info) =>
            cn(
              "border",
              info.isMajor && "border-foreground/20",
              info.isDisabled && "bg-foreground/3",
              parJour && jour && memeJour(info.date, jour) && "jour-choisi",
            )
          }
          slotMinTime="07:00:00"
          slotMaxTime="24:00:00"
          scrollTime="17:00:00"
          eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          datesSet={(info) => {
            setVue(info.view.type);
            // Aujourd'hui d'emblee ; un jour choisi qui sort de l'ecran est oublie.
            setJour((choisi) => {
              const dedans = (d: Date) => d >= info.start && d < info.end;
              if (choisi) return dedans(choisi) ? choisi : null;
              const aujourdhui = debutDuJour(new Date());
              return dedans(aujourdhui) ? aujourdhui : null;
            });
            plage.current = { debut: info.start.toISOString(), fin: info.end.toISOString() };
            void charger();
          }}
          eventClick={(info) => {
            info.jsEvent.preventDefault();
            if (parJour && info.event.start) return choisirJour(info.event.start);
            setDetailId(Number(info.event.extendedProps.evenementId));
          }}
          dateClick={
            parJour
              ? (info) => choisirJour(info.date)
              : peutEditer
                ? (info) => setFormulaire({ mode: "creer", debut: info.date, journeeEntiere: info.allDay })
                : undefined
          }
          eventAllow={(_span, evenement) => Boolean(evenement?.extendedProps.deplacable)}
          eventDrop={apresDeplacement}
          eventResize={apresDeplacement}
          eventContent={(info) => {
            const couleurStatut = info.event.extendedProps.couleurStatut as string | null;
            return (
              <span className="flex min-w-0 items-center gap-1 px-1 py-px">
                {couleurStatut ? (
                  <span
                    className="size-1.5 shrink-0 rounded-full ring-1 ring-black/20"
                    style={{ backgroundColor: couleurStatut }}
                    aria-hidden="true"
                  />
                ) : null}
                {/* Dans une case de telephone, l'heure prendrait toute la place : elle est dans la liste du jour. */}
                {info.timeText && !parJour ? <span className="shrink-0 tabular-nums opacity-80">{info.timeText}</span> : null}
                {/* Et le titre s'y coupe net : les points de suspension mangeaient deux lettres sur cinq. */}
                <span className={parJour ? "overflow-hidden font-medium whitespace-nowrap" : "truncate font-medium"}>
                  {info.event.title}
                </span>
              </span>
            );
          }}
          eventDidMount={(info) => {
            if (info.event.extendedProps.annule) info.el.classList.add("line-through", "opacity-60");
          }}
        />

      {parJour ? (
        <div ref={listeDuJour} className="scroll-mb-24">
          <Panneau
            titre={
              jour
                ? jour.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" })
                : "Événements du jour"
            }
            actions={
              peutEditer && jour ? (
                <Button
                  variant="hubSecondary"
                  size="sm"
                  onClick={() => setFormulaire({ mode: "creer", debut: jour, journeeEntiere: true })}
                >
                  <Plus aria-hidden="true" />
                  Ajouter
                </Button>
              ) : null
            }
          >
            {!jour ? (
              <Rien>Touchez un jour pour voir ses événements.</Rien>
            ) : duJour.length === 0 ? (
              <Rien>Rien de prévu ce jour-là.</Rien>
            ) : (
              <ul className="divide-y divide-border">
                {duJour.map((ev) => (
                  <li key={ev.cle}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-2 text-start"
                      onClick={() => setDetailId(ev.id)}
                    >
                      <Pastille couleur={ev.couleur ?? ev.couleurType} />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm font-medium", ev.annule && "line-through opacity-60")}>
                          {ev.titre}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {ev.journeeEntiere
                            ? "Toute la journée"
                            : new Date(ev.debut).toLocaleTimeString("fr-BE", { hour: "2-digit", minute: "2-digit" })}
                          {ev.lieuNom ? ` · ${ev.lieuNom}` : ""}
                          {ev.annule ? " · Annulé" : ""}
                        </span>
                      </span>
                      {ev.categorie === "post" && ev.statut ? (
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: COULEURS_STATUT[ev.statut] }}
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panneau>
        </div>
      ) : null}

      <DetailEvenement
        key={cleDetail}
        id={detailId}
        references={references}
        peutEditer={peutEditer}
        utilisateurId={utilisateurId}
        estAdmin={estAdmin}
        onFermer={() => setDetailId(null)}
        onModifier={ouvrirModification}
        onChange={() => void charger()}
      />

      <FormulaireEvenement
        etat={formulaire}
        references={references}
        onFermer={() => setFormulaire(null)}
        onEnregistre={(detail) => {
          setFormulaire(null);
          void charger();
          setDetailId(detail.id);
        }}
      />
    </div>
  );
}
