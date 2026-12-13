"use client";

import { type UseFormReturn } from "react-hook-form";

import { Pastille } from "@/components/hub/mise-en-page";
import { Checkbox } from "@/components/ui/checkbox";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { References, Visuel } from "@/hub/calendrier/donnees";
import { JOURS, LIBELLES_STATUT, STATUTS, type SaisieEvenement } from "@/hub/calendrier/schema";
import VisuelsUpload from "./visuels-upload";

export function CasesACocher({
  options,
  valeurs,
  onChange,
  couleurs,
}: {
  options: Array<{ id: number; nom: string }>;
  valeurs: number[];
  onChange: (v: number[]) => void;
  couleurs?: Map<number, string | null>;
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {options.map((o) => (
        <label key={o.id} className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={valeurs.includes(o.id)}
            onCheckedChange={(coche) => onChange(coche ? [...valeurs, o.id] : valeurs.filter((id) => id !== o.id))}
          />
          {couleurs ? <Pastille couleur={couleurs.get(o.id)} /> : null}
          {o.nom}
        </label>
      ))}
    </div>
  );
}

/** Le formulaire tel que react-hook-form le tient, passe a chaque section. */
type FormulaireEvenementRHF = UseFormReturn<SaisieEvenement>;

/** Un match saisi a la main : l'adversaire, la competition, domicile ou exterieur. */
export function SectionMatch({ form }: { form: FormulaireEvenementRHF }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        control={form.control}
        name="match.adversaire"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Adversaire</FormLabel>
            <FormControl>
              <Input {...field} maxLength={200} autoComplete="off" />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="match.competition"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Compétition</FormLabel>
            <FormControl>
              <Input {...field} maxLength={100} placeholder="Amical, tournoi…" autoComplete="off" />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="match.domicile"
        render={({ field }) => (
          <FormItem className="flex items-center gap-2">
            <FormControl>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </FormControl>
            <FormLabel className="font-normal">À domicile</FormLabel>
          </FormItem>
        )}
      />
    </div>
  );
}

/** Ce qui fait un post : son statut, ses reseaux et formats, sa legende, ses visuels, ses liens. */
export function SectionPublication({
  form,
  references,
  visuelsConnus,
  visuelsInitiaux,
  setVisuelsDeposes,
}: {
  form: FormulaireEvenementRHF;
  references: References;
  visuelsConnus: Visuel[];
  visuelsInitiaux: Visuel[];
  setVisuelsDeposes: (visuels: Visuel[]) => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Publication</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="post.statut"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Statut</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {STATUTS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {LIBELLES_STATUT[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={form.control}
        name="post.formatIds"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Formats</FormLabel>
            <CasesACocher options={references.formats} valeurs={field.value} onChange={field.onChange} />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="post.reseauxIds"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Réseaux</FormLabel>
            <CasesACocher options={references.reseaux} valeurs={field.value} onChange={field.onChange} />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="post.legende"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Légende</FormLabel>
            <FormControl>
              <Textarea {...field} rows={5} placeholder="Le texte à copier-coller au moment de publier…" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="post.visuelIds"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Visuels</FormLabel>
            <VisuelsUpload
              valeurs={field.value}
              visuels={visuelsConnus}
              onChange={(ids, visuels) => {
                setVisuelsDeposes(visuels.filter((v) => !visuelsInitiaux.some((i) => i.id === v.id)));
                field.onChange(ids);
              }}
            />
          </FormItem>
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="post.lienVisuels"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Lien des visuels</FormLabel>
              <FormControl>
                <Input type="url" inputMode="url" {...field} placeholder="https://…" autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="post.lienPublication"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Lien de la publication</FormLabel>
              <FormControl>
                <Input type="url" inputMode="url" {...field} placeholder="https://…" autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="post.vues"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Vues</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}

/** La repetition : chaque jour, chaque semaine avec ses jours, et jusqu'a quand. */
export function SectionRecurrence({ form, frequence }: { form: FormulaireEvenementRHF; frequence: SaisieEvenement["recurrence"]["frequence"] }) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Récurrence</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="recurrence.frequence"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Fréquence</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">Aucune</SelectItem>
                  <SelectItem value="weekly">Chaque semaine</SelectItem>
                  <SelectItem value="monthly">Chaque mois</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
        {frequence !== "none" ? (
          <FormField
            control={form.control}
            name="recurrence.intervalle"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Intervalle</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={52}
                      className="w-20"
                      value={field.value}
                      onChange={(e) => field.onChange(Math.max(1, Number(e.target.value) || 1))}
                    />
                    <span className="text-sm text-muted-foreground">
                      {/* Accorde : on lisait « Toutes les 1 semaines ». */}
                      {frequence === "weekly"
                        ? Number(field.value) > 1
                          ? "semaines entre deux dates"
                          : "semaine entre deux dates"
                        : "mois entre deux dates"}
                    </span>
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
        ) : null}
      </div>
      {frequence === "weekly" ? (
        <FormField
          control={form.control}
          name="recurrence.jours"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Jours</FormLabel>
              <ToggleGroup
                type="multiple"
                variant="teinte"
                size="compact"
                spacing={2}
                aria-label="Jours"
                value={field.value}
                onValueChange={(v) => field.onChange(v as typeof field.value)}
                className="flex-wrap"
              >
                {JOURS.map((j) => (
                  <ToggleGroupItem
                    key={j.valeur}
                    value={j.valeur}
                    className="leading-none"
                  >
                    {j.libelle}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </FormItem>
          )}
        />
      ) : null}
      {frequence !== "none" ? (
        <FormField
          control={form.control}
          name="recurrence.jusquAu"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Jusqu&apos;au</FormLabel>
              <FormControl>
                <Input type="date" {...field} className="w-48" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ) : null}
    </div>
  );
}
