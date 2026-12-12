"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { addMinutes } from "date-fns";
import { Lock } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Pastille } from "@/components/hub/mise-en-page";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Fenetre, FenetreContenu, FenetreDescription, FenetreEntete, FenetreTitre } from "@/components/hub/fenetre";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { enregistrerEvenement } from "@/hub/actions/evenements";
import type { EvenementDetail, References, Visuel } from "@/hub/calendrier/donnees";
import { SAISIE_VIDE, schemaEvenement, type SaisieEvenement } from "@/hub/calendrier/schema";
import { depuisChampDateHeure, versChampDate, versChampDateHeure } from "@/hub/dates";
import { CasesACocher, SectionMatch, SectionPublication, SectionRecurrence } from "./sections-evenement";

export type EtatFormulaire =
  | {
      mode: "creer";
      debut?: Date;
      journeeEntiere?: boolean;
      /** Des valeurs deja remplies, par exemple depuis une idee a planifier. */
      valeurs?: Partial<Omit<SaisieEvenement, "post">> & { post?: Partial<SaisieEvenement["post"]> };
    }
  | { mode: "modifier"; detail: EvenementDetail };

function depuisDetail(detail: EvenementDetail): SaisieEvenement {
  return {
    id: detail.id,
    titre: detail.titre,
    typeId: detail.typeId,
    debut: versChampDateHeure(detail.debut),
    fin: versChampDateHeure(detail.fin),
    journeeEntiere: detail.journeeEntiere,
    heureRdv: versChampDateHeure(detail.heureRdv),
    lieuNom: detail.lieuNom ?? "",
    lieuAdresse: detail.lieuAdresse ?? "",
    fluxIds: detail.fluxIds,
    fluxPrincipalId: detail.fluxPrincipalId,
    responsablesIds: detail.responsablesIds,
    description: detail.description,
    notesInternes: detail.notesInternes,
    annule: detail.annule,
    pasDeRappel: detail.pasDeRappel,
    recurrence: {
      frequence: detail.recurrence.frequence,
      intervalle: detail.recurrence.intervalle,
      jours: detail.recurrence.jours as SaisieEvenement["recurrence"]["jours"],
      jusquAu: detail.recurrence.jusquAu ? versChampDate(detail.recurrence.jusquAu) : "",
    },
    post: {
      statut: detail.post.statut,
      reseauxIds: detail.post.reseauxIds,
      formatIds: detail.post.formatIds,
      legende: detail.post.legende,
      lienVisuels: detail.post.lienVisuels,
      visuelIds: detail.post.visuels.map((v) => v.id),
      lienPublication: detail.post.lienPublication,
      vues: detail.post.vues,
      matchLieId: detail.post.matchLieId,
    },
    match: {
      adversaire: detail.match.adversaire,
      domicile: detail.match.domicile,
      competition: detail.match.competition,
    },
  };
}

/**
 * Le formulaire unique des evenements. Les sections suivent la categorie du
 * type choisi. Sur un match LFFS, les champs synchronises sont verrouilles :
 * le serveur les ignore de toute facon.
 */
export default function FormulaireEvenement({
  etat,
  references,
  onFermer,
  onEnregistre,
}: {
  etat: EtatFormulaire | null;
  references: References;
  onFermer: () => void;
  onEnregistre: (detail: EvenementDetail) => void;
}) {
  const [enCours, setEnCours] = useState(false);
  // Les visuels deposes pendant cette ouverture du formulaire, pour leurs
  // vignettes ; ceux du detail viennent de l'etat lui-meme. La liste repart a
  // vide a chaque nouvelle ouverture : etat derive, mis a jour pendant le rendu.
  const [visuelsDeposes, setVisuelsDeposes] = useState<Visuel[]>([]);
  const [etatPrecedent, setEtatPrecedent] = useState(etat);
  if (etat !== etatPrecedent) {
    setEtatPrecedent(etat);
    setVisuelsDeposes([]);
  }
  const visuelsInitiaux = etat?.mode === "modifier" ? etat.detail.post.visuels : [];
  const visuelsConnus = [...visuelsInitiaux, ...visuelsDeposes];
  const fluxTouches = useRef(false);
  const form = useForm<SaisieEvenement>({
    resolver: standardSchemaResolver(schemaEvenement),
    defaultValues: SAISIE_VIDE,
  });

  const couleursFlux = useMemo(() => new Map(references.flux.map((f) => [f.id, f.couleur])), [references.flux]);
  const verrouille = etat?.mode === "modifier" && etat.detail.verrouille;

  useEffect(() => {
    if (!etat) return;
    fluxTouches.current = etat.mode === "modifier";
    if (etat.mode === "modifier") {
      form.reset(depuisDetail(etat.detail));
      return;
    }
    const typeVoulu = references.types.find((t) => t.id === etat.valeurs?.typeId);
    const premierType = typeVoulu ?? references.types[0];
    const debut = etat.debut ?? new Date();
    if (!etat.debut) debut.setMinutes(0, 0, 0);
    const { post: postPrerempli, ...prerempli } = etat.valeurs ?? {};
    form.reset({
      ...SAISIE_VIDE,
      typeId: premierType?.id ?? 0,
      fluxIds: premierType?.fluxParDefaut ?? [],
      debut: versChampDateHeure(debut),
      fin: etat.journeeEntiere ? "" : versChampDateHeure(addMinutes(debut, 60)),
      journeeEntiere: etat.journeeEntiere ?? false,
      ...prerempli,
      post: { ...SAISIE_VIDE.post, ...postPrerempli },
    });
  }, [etat, form, references.types]);

  const typeId = useWatch({ control: form.control, name: "typeId" });
  const fluxChoisis = useWatch({ control: form.control, name: "fluxIds" });
  const journeeEntiere = useWatch({ control: form.control, name: "journeeEntiere" });
  const frequence = useWatch({ control: form.control, name: "recurrence.frequence" });
  const type = references.types.find((t) => t.id === typeId);
  const categorie = type?.categorie ?? "other";

  // Un changement de type pre-coche ses flux, tant que la personne n'a pas
  // touche aux flux elle-meme. Un match cree ici est manuel : flux Joueurs.
  const changerType = (id: number) => {
    form.setValue("typeId", id, { shouldDirty: true });
    const nouveau = references.types.find((t) => t.id === id);
    if (!nouveau || fluxTouches.current) return;
    if (nouveau.categorie === "match") {
      const joueurs = references.flux.find((f) => f.slug === "joueurs");
      form.setValue("fluxIds", joueurs ? [joueurs.id] : nouveau.fluxParDefaut);
    } else {
      form.setValue("fluxIds", nouveau.fluxParDefaut);
    }
  };

  // La fin et l'heure de rendez-vous suivent la categorie quand elles sont vides.
  const proposerLesHeures = () => {
    const debutIso = depuisChampDateHeure(form.getValues("debut"));
    if (!debutIso) return;
    const debut = new Date(debutIso);
    if (!form.getValues("fin") && !form.getValues("journeeEntiere")) {
      const duree =
        categorie === "match"
          ? references.reglages.dureeMatchMinutes
          : categorie === "training"
            ? references.reglages.dureeEntrainementMinutes
            : 60;
      form.setValue("fin", versChampDateHeure(addMinutes(debut, duree)));
    }
    if (categorie === "match" && !form.getValues("heureRdv")) {
      form.setValue("heureRdv", versChampDateHeure(addMinutes(debut, -references.reglages.delaiRdvMatchMinutes)));
    }
  };

  const envoyer = async (valeurs: SaisieEvenement) => {
    setEnCours(true);
    const r = await enregistrerEvenement(valeurs);
    setEnCours(false);
    if (!r.ok || !r.donnees) return void toast.error(r.ok ? "Enregistré, mais impossible à relire." : r.erreur);
    toast.success(valeurs.id ? "Événement modifié." : "Événement créé.");
    onEnregistre(r.donnees);
  };

  return (
    <Fenetre open={etat !== null} saisie={form.formState.isDirty} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      {/* La fenetre ne defile pas elle-meme : l'en-tete et la barre des boutons
          restent en place, seul le corps du formulaire defile entre les deux. */}
      <FenetreContenu large>
        <FenetreEntete>
          <FenetreTitre>{etat?.mode === "modifier" ? "Modifier l'événement" : "Nouvel événement"}</FenetreTitre>
          <FenetreDescription>
            {verrouille
              ? "Match synchronisé avec la LFFS : le titre, les dates et le lieu suivent la fédération."
              : "Titre, type, début et au moins un flux sont obligatoires."}
          </FenetreDescription>
        </FenetreEntete>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(envoyer)} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
              <FormField
                control={form.control}
                name="typeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select
                      value={field.value ? String(field.value) : ""}
                      onValueChange={(v) => changerType(Number(v))}
                      disabled={verrouille}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choisir un type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {references.types.map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>
                            <span className="flex items-center gap-2">
                              <Pastille couleur={t.couleur} />
                              {t.nom}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="titre"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1.5">
                      Titre {verrouille ? <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" /> : null}
                    </FormLabel>
                    <FormControl>
                      <Input {...field} maxLength={200} disabled={verrouille} autoComplete="off" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="debut"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1.5">
                        Début {verrouille ? <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" /> : null}
                      </FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} disabled={verrouille} onBlur={() => { field.onBlur(); proposerLesHeures(); }} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fin</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} disabled={verrouille || journeeEntiere} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-3">
                <FormField
                  control={form.control}
                  name="journeeEntiere"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} disabled={verrouille} />
                      </FormControl>
                      <FormLabel className="font-normal">Journée entière</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="annule"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="font-normal">Annulé</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="pasDeRappel"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="font-normal">Pas de rappel</FormLabel>
                    </FormItem>
                  )}
                />
              </div>

              {categorie === "match" || categorie === "training" ? (
                <FormField
                  control={form.control}
                  name="heureRdv"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Heure de rendez-vous</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="lieuNom"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1.5">
                        Lieu {verrouille ? <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" /> : null}
                      </FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={200} disabled={verrouille} autoComplete="off" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lieuAdresse"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Adresse</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={300} disabled={verrouille} autoComplete="off" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {fluxChoisis.length > 1 ? (
                <FormField
                  control={form.control}
                  name="fluxPrincipalId"
                  render={({ field }) => {
                    const principal = field.value && fluxChoisis.includes(field.value) ? field.value : fluxChoisis[0];
                    return (
                      <FormItem>
                        <FormLabel>Flux principal</FormLabel>
                        <Select value={String(principal)} onValueChange={(v) => field.onChange(Number(v))}>
                          <FormControl>
                            <SelectTrigger className="w-full sm:w-64">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {references.flux
                              .filter((f) => fluxChoisis.includes(f.id))
                              .map((f) => (
                                <SelectItem key={f.id} value={String(f.id)}>
                                  <span className="flex items-center gap-2">
                                    <Pastille couleur={f.couleur} />
                                    {f.nom}
                                  </span>
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">Donne sa couleur à l&apos;événement dans le calendrier.</FormDescription>
                      </FormItem>
                    );
                  }}
                />
              ) : null}

              <FormField
                control={form.control}
                name="fluxIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flux</FormLabel>
                    <CasesACocher
                      options={references.flux}
                      valeurs={field.value}
                      couleurs={couleursFlux}
                      onChange={(v) => {
                        fluxTouches.current = true;
                        field.onChange(v);
                      }}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="responsablesIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Responsables</FormLabel>
                    <CasesACocher options={references.responsables} valeurs={field.value} onChange={field.onChange} />
                  </FormItem>
                )}
              />

              {categorie === "match" && !verrouille ? (
                <SectionMatch form={form} />
              ) : null}

              {categorie === "post" ? (
                <SectionPublication
                  form={form}
                  references={references}
                  visuelsConnus={visuelsConnus}
                  visuelsInitiaux={visuelsInitiaux}
                  setVisuelsDeposes={setVisuelsDeposes}
                />
              ) : null}

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} maxLength={5000} rows={3} placeholder="Visible dans les flux." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="notesInternes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes internes</FormLabel>
                    <FormControl>
                      <Textarea {...field} maxLength={5000} rows={3} placeholder="Hub uniquement, jamais dans les flux." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!verrouille ? (
                <SectionRecurrence form={form} frequence={frequence} />
              ) : null}

            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-border bg-background px-5 pt-3 pb-3">
              <Button type="button" variant="hubSecondary" onClick={onFermer} disabled={enCours}>
                Annuler
              </Button>
              <Button type="submit" variant="hub" disabled={enCours}>
                {enCours ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </div>
          </form>
        </Form>
      </FenetreContenu>
    </Fenetre>
  );
}
