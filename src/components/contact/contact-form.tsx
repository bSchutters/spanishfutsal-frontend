"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { send } from "@/lib/email";
import { formSchema, LONGUEUR_MESSAGE, SUJETS, type FormValues } from "@/lib/schemas";
// Le schema vient de `zod/mini`, sans methode `parse` : le resolver zod de
// react-hook-form ne sait pas s'en servir, celui de Standard Schema si.
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

/**
 * Ilot client : react-hook-form, zod et sonner ne sont charges que par ce
 * composant. La page qui l'accueille reste un composant serveur, ce qui lui
 * rend son export `metadata`.
 */
export default function ContactForm() {
  const form = useForm<FormValues>({
    resolver: standardSchemaResolver(formSchema),
    defaultValues: {
      topic: "",
      firstName: "",
      lastName: "",
      email: "",
      message: "",
    },
  });
  const [envoye, setEnvoye] = useState(false);

  // Un lien peut annoncer le sujet : /contact?sujet=Sponsoring depuis la page
  // des sponsors. Lu dans l'adresse apres le montage plutot que par
  // `useSearchParams`, qui obligerait la page a quitter le rendu statique.
  useEffect(() => {
    const sujet = new URLSearchParams(window.location.search).get("sujet");
    const connu = SUJETS.find((s) => s === sujet);
    if (connu) form.setValue("topic", connu);
  }, [form]);

  /**
   * Le succes ne s'annonce qu'une fois le message parti. En cas d'echec, la
   * saisie reste en place : le visiteur reessaie sans tout retaper.
   */
  async function onSubmit(values: FormValues) {
    const resultat = await send(values).catch(() => ({
      ok: false as const,
      erreur: "Votre message n'est pas parti. Réessayez dans un instant.",
    }));

    if (!resultat.ok) {
      toast.error(resultat.erreur, { duration: 6000 });
      return;
    }

    form.reset();
    // La confirmation prend la place du formulaire. Le visiteur etait renvoye
    // a l'accueil avec une notification de trois secondes : il perdait la
    // page, et la preuve que son message etait parti.
    setEnvoye(true);
  }

  if (envoye) {
    return (
      <div
        role="status"
        className="flex w-full flex-col items-center gap-6 text-center"
      >
        <p className="text-lg">
          Votre message est bien parti. Nous vous répondons dès que possible.
        </p>
        <Button type="button" onClick={() => setEnvoye(false)}>
          Envoyer un autre message
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-8 w-full flex flex-col"
      >
        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sujet</FormLabel>
              {/* Une valeur vide est ignoree : quand le sujet est pose par le
                  code (lien « Devenir sponsor »), la liste repond par un
                  changement vers le vide, qui effacait aussitot ce sujet. Le
                  visiteur, lui, ne peut pas choisir « rien ». */}
              <Select
                onValueChange={(valeur) => {
                  if (valeur) field.onChange(valeur);
                }}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger aria-label="Sujet" className="w-full">
                    <SelectValue placeholder="Choisissez votre sujet" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {SUJETS.map((topic) => (
                    <SelectItem key={topic} value={topic}>
                      {topic}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Prénom</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Votre prénom"
                    autoComplete="given-name"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nom</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Votre nom"
                    autoComplete="family-name"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Adresse email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="Votre adresse email"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Dites nous ce que vous avez en tête..."
                  {...field}
                  maxLength={LONGUEUR_MESSAGE}
                  aria-describedby="message-compteur"
                  className="min-h-32"
                />
              </FormControl>
              {/* La limite se voit en ecrivant, pas au moment de l'envoi. */}
              <p id="message-compteur" className="text-end text-xs tabular-nums text-white/70">
                {field.value.length} / {LONGUEUR_MESSAGE}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="self-end"
        >
          {form.formState.isSubmitting ? "Envoi…" : "Envoyer"}
        </Button>
      </form>
    </Form>
  );
}
