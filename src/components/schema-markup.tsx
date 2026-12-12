import { jsonPourScript } from "@/lib/jsonPourScript";
import { LOGO_URL, SITE_URL } from "@/lib/site";

export default function SchemaMarkup() {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    "name": "Union Deportiva Asturiana",
    "alternateName": "UD Asturiana",
    "description": "Club de futsal passionné basé à Bruxelles, né de la fusion entre Spanish Futsal et Sporting Roja.",
    "url": SITE_URL,
    "logo": LOGO_URL,
    "sport": "Futsal",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Bruxelles",
      "addressCountry": "BE"
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer service",
      "url": `${SITE_URL}/contact`
    },
    // Les comptes du club : c'est ce que les moteurs rattachent a sa fiche.
    // La LFFS est la ligue, pas un compte du club : elle n'a rien a faire ici.
    "sameAs": [
      "https://instagram.com/asturiana_ud",
      "https://www.youtube.com/@UDAsturiana"
    ],
    "memberOf": {
      "@type": "SportsOrganization",
      "name": "Ligue Francophone de Football en Salle",
      "url": "https://www.lffs.eu"
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonPourScript(organizationSchema) }}
    />
  );
}