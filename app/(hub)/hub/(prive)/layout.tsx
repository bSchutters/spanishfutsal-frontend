import BlocUtilisateur from "@/components/hub/bloc-utilisateur";
import Navigation, { type EntreeNavigation, type OngletNavigation, type SectionNavigation } from "@/components/hub/navigation";
import TutoInstallation, { BarreInstallation } from "@/components/hub/push/tuto-installation";
import RafraichirSession from "@/components/hub/rafraichir-session";
import { estAdmin, modulesAccessibles } from "@/hub/droits";
import { compterIdeesAVoter } from "@/hub/idees/donnees";
import { MODULES } from "@/hub/modules";
import { exigerAccesHub, initiales, nomAffiche } from "@/hub/session";
import { getPayloadClient } from "@/lib/payload";

/**
 * Tout ce qui est sous /hub, sauf la connexion. La session est exigee ici,
 * et chaque page ou action verifie ensuite son propre droit : ce gabarit ne
 * suffit pas a proteger une action serveur appelee directement.
 *
 * La zone de contenu tient dans la hauteur de l'ecran et defile elle-meme :
 * une page peut ainsi occuper toute la hauteur, le calendrier par exemple,
 * sans que la fenetre n'ait a defiler.
 */
export default async function LayoutPrive({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await exigerAccesHub();
  const ouverts = new Set(modulesAccessibles(session.user));
  const modules = MODULES.filter((module) => ouverts.has(module.key));
  // Les nouvelles idees sans son vote, signalees sur l'entree Idees.
  const aVoter = ouverts.has("calendar") ? await compterIdeesAVoter(session.user) : 0;
  const avecBadge = (entree: EntreeNavigation): EntreeNavigation =>
    entree.route === "/hub/idees" && aVoter > 0 ? { ...entree, badge: aVoter } : entree;

  // Un telephone deja abonne aux notifications a forcement le Hub installe :
  // le tuto d'installation n'a plus rien a apprendre a cette personne.
  const appareils = await getPayloadClient()
    .then((payload) => payload.count({ collection: "push-subscriptions", where: { user: { equals: session.user.id } } }))
    .then((r) => r.totalDocs)
    .catch(() => 0);

  const accueil: EntreeNavigation = { nom: "Accueil", route: "/hub", icone: "house" };

  // Sur grand ecran, le profil se rejoint par le menu du bloc utilisateur,
  // en bas de la barre laterale : il n'a pas de section a lui.
  const sections: SectionNavigation[] = [
    { entrees: [accueil] },
    ...modules.map((module) => ({ titre: module.nom, entrees: module.navigation.map(avecBadge) })),
  ];

  // Sur telephone, un onglet par module plus l'accueil, cinq au plus avec les
  // quatre modules : une entree par page en donnait neuf, aux libelles coupes.
  // Les pages d'un module se choisissent en haut de l'ecran, et son onglet
  // reprend leurs badges.
  const onglets: OngletNavigation[] = [
    { ...accueil, entrees: [accueil] },
    ...modules.map((module) => {
      const entrees = module.navigation.map(avecBadge);
      const badge = entrees.reduce((total, entree) => total + (entree.badge ?? 0), 0);
      return { nom: module.nom, route: module.route, icone: module.icone, entrees, badge: badge || undefined };
    }),
  ];

  // Les pages hors du menu, pour que l'en-tete du telephone les nomme : le
  // titre de chaque page n'y est lu que par les lecteurs d'ecran.
  const horsMenu: EntreeNavigation[] = [
    { nom: "Profil", route: "/hub/profil", icone: "user" },
    ...(estAdmin(session.user) ? [{ nom: "Membres et droits", route: "/hub/membres", icone: "user" as const }] : []),
  ];

  return (
    <div data-hub-prive className="gabarit-hub fixed inset-0 flex flex-col md:pl-60">
      {/* Accrochee aux quatre bords de l'ecran plutot que mesuree en dvh :
          l'unite se trompait dans l'app installee sur iPhone et bougeait avec
          les barres du navigateur. L'en-tete, le contenu et la barre d'onglets
          du telephone sont les trois etages de cette colonne : ils se
          partagent la hauteur reelle, sans rien a deviner ni a reserver.
          `gabarit-hub` (hub.css) rattrape l'app installee sur iPhone, ou ces
          quatre bords s'arretent avant le bas de l'ecran. */}
      <Navigation
        sections={sections}
        onglets={onglets}
        horsMenu={horsMenu}
        lettres={initiales(session.user)}
        tuto={<TutoInstallation appareilAbonne={appareils > 0} />}
        tutoMobile={<BarreInstallation />}
        blocUtilisateur={
          <BlocUtilisateur
            nom={nomAffiche(session.user)}
            email={session.user.email}
            lettres={initiales(session.user)}
            estAdmin={estAdmin(session.user)}
          />
        }
      />
      <RafraichirSession exp={session.exp} />
      <main className="flex min-h-0 flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 pb-4 pt-5 sm:px-6 md:px-8 md:py-6">
        {children}
      </main>
    </div>
  );
}
