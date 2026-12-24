/**
 * Le systeme et le navigateur, par grandes familles.
 *
 * De quoi comprendre une panne (« rien ne s'affiche dans Instagram sur
 * iPhone »), sans version ni modele : une empreinte precise ne servirait qu'a
 * reconnaitre quelqu'un.
 */

export function systemeDe(agent: string): string {
  if (/iPhone|iPod/.test(agent)) return "iPhone";
  if (/iPad/.test(agent)) return "iPad";
  if (/Android/.test(agent)) return "Android";
  if (/Windows/.test(agent)) return "Windows";
  // Un iPad recent se presente comme un Mac : les deux restent melanges ici.
  if (/Macintosh/.test(agent)) return "Mac";
  if (/Linux|CrOS/.test(agent)) return "Linux";
  return "Autre";
}

// L'ordre compte : une application se presente aussi comme Safari ou Chrome, et
// Chrome comme Safari.
const NAVIGATEURS: [RegExp, string][] = [
  [/\bInstagram\b/, "Appli Instagram"],
  [/\bFB(AN|AV|_IAB)\b/, "Appli Facebook"],
  [/TikTok|musical_ly|BytedanceWebview/, "Appli TikTok"],
  [/SamsungBrowser/, "Samsung Internet"],
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|OPiOS|Opera/, "Opera"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari/, "Safari"],
];

export function navigateurDe(agent: string): string {
  return NAVIGATEURS.find(([motif]) => motif.test(agent))?.[1] ?? "Autre";
}
