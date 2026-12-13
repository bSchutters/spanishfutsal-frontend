import type { Metadata } from "next";

import AnnonceRetard from "@/components/hub/direct/annonce-retard";
import { EnTetePage, Vide } from "@/components/hub/mise-en-page";
import { formaterDateCourte, formaterHeure } from "@/hub/dates";
import { annonceEnPlace, rencontreAAnnoncer } from "@/hub/direct/annonce";
import { peutEditer } from "@/hub/droits";
import { exigerModule } from "@/hub/session";

export const metadata: Metadata = { title: "Retard" };

/**
 * Ce que le bandeau du site dit quand le direct se fait attendre.
 *
 * Autour du coup d'envoi le site annonce de lui-meme que le live arrive, puis
 * se tait. Cette page sert quand il faut en dire plus ou plus longtemps : le
 * live arrive encore, le match est incertain, ou il est annule.
 */
export default async function PageRetard() {
  const { user } = await exigerModule("live");
  const edition = peutEditer(user, "live");
  const rencontre = edition ? await rencontreAAnnoncer() : null;
  const annonce = await annonceEnPlace(rencontre);

  return (
    <>
      <EnTetePage titre="Retard" description="Ce que le bandeau du site dit quand le direct se fait attendre." />
      {edition ? (
        <AnnonceRetard
          // Une autre rencontre, une autre annonce : les champs repartent a vide.
          key={rencontre?.id ?? "aucune"}
          rencontre={rencontre}
          quand={rencontre ? `${formaterDateCourte(rencontre.debut)} à ${formaterHeure(rencontre.debut)}` : ""}
          annonce={annonce}
        />
      ) : (
        <Vide>L&apos;annonce du bandeau se règle avec le droit d&apos;édition sur le module Direct.</Vide>
      )}
    </>
  );
}
