import BoutonCopier from "@/components/hub/bouton-copier";
import { Panneau } from "@/components/hub/mise-en-page";
import { SITE_URL } from "@/lib/site";

const LIENS: [string, string][] = [
  ["Story Instagram", "story"],
  ["Bio Instagram", "bio"],
  ["Publication Facebook", "facebook"],
  ["WhatsApp", "whatsapp"],
];

/** Un lien par endroit ou le direct s'annonce, pour savoir lequel amene du monde. */
export default function LiensAPartager() {
  return (
    <Panneau titre="Liens à partager" description="Un lien par endroit : le rapport dit ensuite lequel a amené du monde.">
      <ul className="divide-y divide-border">
        {LIENS.map(([nom, mot]) => (
          <li key={mot} className="flex items-center gap-3 px-4 py-2">
            <span className="min-w-0 flex-1">
              <span className="block text-sm">{nom}</span>
              <span className="block truncate text-xs text-muted-foreground">{`${SITE_URL.replace("https://", "")}/?de=${mot}`}</span>
            </span>
            <BoutonCopier valeur={`${SITE_URL}/?de=${mot}`} libelle="Copier" libelleCopie="Copié" className="h-9 shrink-0" />
          </li>
        ))}
      </ul>
    </Panneau>
  );
}
