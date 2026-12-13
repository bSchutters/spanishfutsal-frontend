import { SITE_URL } from "@/lib/site";

// Pas de `lastModified` : aucune page ne connait sa vraie date de modification,
// et la date du jour sur chaque adresse apprend aux moteurs a ne plus la croire.
export default function sitemap() {
  return [
    {
      url: `${SITE_URL}/confidentialite`,
      changeFrequency: 'yearly',
      priority: 0.2,
    },
    {
      url: SITE_URL,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/a-propos`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/equipe`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/classement`,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/matchs`,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/sponsors`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];
}