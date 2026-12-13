import ChoixMesure from "@/components/layout/choix-mesure";
import { Separator } from "@/components/ui/separator";
import { metadataDePage } from "@/lib/metadataDePage";
import Link from "next/link";

export const metadata = metadataDePage({
  title: "Confidentialité | UD Asturiana",
  description:
    "Ce que le site d'UD Asturiana enregistre et comment changer votre choix pour la mesure d'audience.",
  path: "/confidentialite",
});

/**
 * Ce que le site enregistre, au strict minimum et sans detail technique, a la
 * demande du club. Le detail des mecanismes est dans le code
 * (`identiteDurable.ts`, `audience.ts`).
 */
export default function Confidentialite() {
  const titre = "font-bold lg:text-2xl text-lg";
  const texte = "lg:text-lg text-base";
  const lien = "underline underline-offset-4";

  return (
    <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10">
        <h1 className="text-center font-marjorie text-4xl font-bold italic">
          Confidentialité
        </h1>
        <Separator className="mx-auto bg-spanish-bg-lighter" />

        <section className="flex flex-col gap-3">
          <h2 className={titre}>En bref</h2>
          <p className={texte}>
            Ce site n&apos;affiche aucune publicité, ne revend rien et ne
            construit aucun profil.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={titre}>La mesure d&apos;audience</h2>
          <p className={texte}>
            Le site mesure sa fréquentation de façon anonyme. Avec votre
            accord, un identifiant anonyme reste sur cet appareil pour
            reconnaître les visites qui reviennent. Sans votre accord, il
            n&apos;est jamais créé.
          </p>
          <ChoixMesure />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={titre}>Le formulaire de contact</h2>
          <p className={texte}>
            Les informations que vous envoyez servent uniquement à vous
            répondre.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={titre}>Vos droits</h2>
          <p className={texte}>
            Vous pouvez demander à consulter, corriger ou faire supprimer ce
            qui vous concerne, ou poser une question, par le{" "}
            <Link href="/contact" className={lien}>
              formulaire de contact
            </Link>{" "}
            ou à l&apos;adresse{" "}
            <a href="mailto:contact@udasturiana.be" className={lien}>
              contact@udasturiana.be
            </a>
            . Vous pouvez aussi vous adresser à l&apos;Autorité de protection
            des données.
          </p>
        </section>
      </div>
    </div>
  );
}
