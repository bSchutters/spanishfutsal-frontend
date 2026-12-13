// Pas le formulaire lui-meme : voir `contact-form-differe.tsx`.
import ContactForm from "@/components/contact/contact-form-differe";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { contactMetadata } from "./metadata";

// Export natif de Next, desormais possible : `MetadataHead` s'appuyait sur
// `next/head`, une API du Pages Router sans effet ici. La page servait donc le
// titre et la description generiques du layout au lieu des siens.
export const metadata = contactMetadata;

/**
 * Composant serveur : seul le formulaire reste client, ce qui sort
 * react-hook-form, zod et sonner du chargement initial de la page.
 */
export default function Contact() {
  return (
    <div className="my-30 container mx-auto flex flex-col gap-8 px-6">
      <div className=" z-10 lg:py-20 py-14 px-0 sm:px-10 lg:px-0 rounded-2xl lg:container md:max-w-2xl sm:max-w-xl max-w-md mx-auto mb-20">
        <div className="flex flex-col gap-10 items-center justify-center max-w-4xl mx-auto">
          <h1 className="text-4xl font-marjorie italic font-bold">
            Nous contacter
          </h1>
          <Separator className="mx-auto bg-spanish-bg-lighter" />
          <ContactForm />
          <p className="text-center text-sm text-white/70">
            Vos coordonnées servent uniquement à vous répondre.{" "}
            <Link href="/confidentialite" className="underline underline-offset-4">
              Confidentialité
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
