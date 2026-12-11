import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Image from "@/components/image-avec-repli";
import { Metadata } from "next";

import { OG_IMAGE, SITE_URL } from "@/lib/site";
export const metadata: Metadata = {
  title: "À Propos | UD Asturiana - Notre Histoire",
  description: "Découvrez l'histoire d'UD Asturiana, née de la fusion entre Spanish Futsal et Sporting Roja. Une famille unie par la passion du futsal à Bruxelles.",
  openGraph: {
    title: "À Propos | UD Asturiana - Notre Histoire",
    description: "Découvrez l'histoire d'UD Asturiana, née de la fusion entre Spanish Futsal et Sporting Roja. Une famille unie par la passion du futsal à Bruxelles.",
    url: `${SITE_URL}/a-propos`,
    images: [OG_IMAGE],
  },
  alternates: {
    canonical: `${SITE_URL}/a-propos`,
  },
};

export default function Apropos() {
  const valeurs = [
    "dévouement",
    "convivialité",
    "amitié",
    "motivation",
    "respect",
    "compétition",
  ];

  return (
    <div className="flex flex-col items-center ">
      <div className="lg:h-[650px] h-96 w-full relative ">
        <div className="absolute w-full h-full bg-spanish-bg/80 z-10" />
        {/* `relative` : une image `fill` se cale sur son parent direct, qui
            doit etre positionne. Sans cela elle se calait sur le bloc du
            dessus, de meme taille, ce qui passait inapercu mais que Next
            signale en developpement. */}
        <div className="relative w-full h-full mask-b-from-100%">
          <Image
            src="/assets/images/webp/comiteSpanish.webp"
            alt="Comité directeur d'UD Asturiana - Dirigeants du club de futsal"
            fill
            className="object-cover "
            priority
            sizes="100vw"
          />
        </div>
      </div>
      <div className="bg-spanish-bg-light z-10 lg:py-20 py-14 lg:px-0 px-10 rounded-2xl lg:container md:max-w-2xl sm:max-w-xl max-w-md mx-auto lg:-mt-20 -mt-30 mb-20">
        <div className="flex flex-col item-center max-w-4xl mx-auto gap-10">
          <h1 className="font-bold italic text-4xl text-center font-marjorie">
            À propos
          </h1>
          <Separator className="mx-auto bg-spanish-bg rounded-2xl" />
          <div className="flex flex-col gap-2">
            <h2 className="font-bold lg:text-2xl text-lg">
              Une histoire de famille, une passion commune
            </h2>
            <p className="lg:text-lg text-base">
              En 2024, deux clubs partageant la même passion, la même histoire
              et les mêmes ambitions ont décidé d’unir leurs forces : Spanish
              Futsal et Sporting Roja deviennent aujourd’hui une seule et même
              famille,{" "}
              <span className="font-bold text-spanish-accent-2">
                Union Deportiva Asturiana{" "}
              </span>{" "}
              (UD Asturiana).
            </p>
            <Image
              src="/assets/images/webp/oldPic.webp"
              alt="Ancienne photo des fondateurs du club - Génération précédente d'UD Asturiana"
              // Dimensions reelles du fichier : le navigateur reserve la hauteur
              // avant que la photo n arrive. En 0 x 0, elle poussait tout le
              // texte en dessous a son chargement (0,08 de CLS sur la page).
              width={960}
              height={748}
              className="w-full h-auto rounded-2xl my-6"
              // Colonne de texte bornee a max-w-4xl, soit 896 px : l image ne fait
              // jamais la largeur de la fenetre.
              sizes="(min-width: 1024px) 896px, 92vw"
              loading="lazy"
            />

            <p className="lg:text-lg text-base">
              De part et d’autre, l’histoire était similaire : trois cousins
              réunis autour d’un rêve commun, celui de recréer l’esprit
              d’équipe, la convivialité et l’intensité que leurs parents
              vivaient dans les salles de sport. Cette passion transmise de
              génération en génération a donné naissance à deux clubs
              indépendants, mais animés par les mêmes valeurs humaines et
              sportives.
            </p>
          </div>
          <Separator className="mx-auto bg-spanish-bg rounded-2xl" />

          <div className="flex flex-col gap-2">
            <h2 className="font-bold lg:text-2xl text-lg">
              Une identité aussi forte que nos ambitions
            </h2>
            <p className="lg:text-lg text-base">
              La fusion entre Spanish Futsal et Sporting Roja est née d’une
              volonté simple : aller plus loin, plus fort, et plus vite. En
              combinant nos effectifs, nos idées et notre énergie, nous posons
              les bases d’un projet ambitieux, structuré, et ancré dans une
              identité forte : celle des Asturies.
              <br />
              <br />
              Grâce à cette fusion, nos ambitions sont plus grandes que jamais.
              Après une première saison prometteuse conclue par une montée en P4
              pour nos deux clubs, nous visons désormais ensemble la P1 à
              court/moyen terme, avec pour objectif à long terme une accession
              aux divisions nationales. Au-delà des résultats, nous mettons tout
              en œuvre pour structurer le club de manière cohérente et durable,
              tant sur le plan sportif, que logistique et humain.
            </p>
            <Image
              src="/assets/images/webp/team.webp"
              alt="Équipe actuelle d'UD Asturiana - Joueurs et staff réunis"
              width={1920}
              height={1080}
              className="w-full h-auto rounded-2xl mt-6"
              // Colonne de texte bornee a max-w-4xl, soit 896 px : l image ne fait
              // jamais la largeur de la fenetre.
              sizes="(min-width: 1024px) 896px, 92vw"
              loading="lazy"
            />
          </div>
          <Separator className="mx-auto bg-spanish-bg rounded-2xl" />
          <div className="flex flex-col gap-2 ">
            <p className="lg:text-lg text-base">
              Aujourd’hui, UD Asturiana incarne cette nouvelle ère. Plus qu’un
              club, c’est une famille élargie, un collectif déterminé à faire
              rayonner notre vision du futsal à travers le respect, la
              fraternité, l’engagement et la performance.
              <br />
              <br />
              Ici, chacun trouve sa place dans un cadre bienveillant, structuré
              et exigeant, où le plaisir de jouer va de pair avec la volonté de
              progresser ensemble.
            </p>

            {/* Les valeurs en liste, chacune une etiquette doree. Elles gardent
                leur jaune plus clair, leur taille et leurs coins arrondis. */}
            <ul className="flex flex-wrap md:gap-4 gap-2 mt-2 uppercase italic font-bold">
              {valeurs.map((valeur, index) => (
                <Badge
                  key={index}
                  asChild
                  variant="spanishGold"
                  className="text-spanish-accent-2-light px-3 py-1.5 rounded-lg md:text-lg text-xs"
                >
                  <li>{valeur}</li>
                </Badge>
              ))}
            </ul>
            <Image
              src="/assets/images/webp/playing/11.webp"
              alt="Joueurs d'UD Asturiana en action sur le terrain - Match de futsal"
              width={0}
              height={0}
              className="w-full h-auto rounded-2xl mt-6"
              // Colonne de texte bornee a max-w-4xl, soit 896 px : l image ne fait
              // jamais la largeur de la fenetre.
              sizes="(min-width: 1024px) 896px, 92vw"
              loading="lazy"
            />
          </div>

          {/* <Separator className="mx-auto bg-spanish-bg rounded-2xl" />
          <div className="flex flex-col gap-4">
            <p className="font-bold lg:text-2xl text-lg">Palmarès</p>

            <div className="grid md:grid-cols-3 grid-cols-1 gap-4">
              <div className="p-4 w-full bg-spanish-accent text-spanish-bg rounded-lg flex flex-col items-center justify-center">
                <p className="text-4xl font-marjorie italic font-bold">24</p>
                <div className="lg:text-2xl font-bold uppercase flex lg:gap-2 gap-1 items-center justify-center">
                  <Icon
                    iconNode={soccerBall}
                    className="lg:w-6 lg:h-6 w-5 h-5"
                  />
                  <p>matchs</p>
                </div>
              </div>
              <div className="p-4 w-full bg-spanish-accent text-spanish-bg rounded-lg flex flex-col items-center justify-center">
                <p className="text-4xl font-marjorie italic font-bold">01</p>
                <div className="lg:text-2xl font-bold uppercase flex gap-2 items-center justify-center">
                  <ChevronsUp className="lg:w-6 lg:h-6 w-5 h-5" />
                  <p>montée</p>
                </div>
              </div>
              <div className="p-4 w-full bg-spanish-accent text-spanish-bg rounded-lg flex flex-col items-center justify-center">
                <p className="text-4xl font-marjorie italic font-bold">01</p>
                <div className="lg:text-2xl font-bold uppercase flex gap-2 items-center justify-center">
                  <Trophy className="lg:w-6 lg:h-6 w-5 h-5" />
                  <p>trophés</p>
                </div>
              </div>
            </div>
          </div> */}
        </div>
      </div>
    </div>
  );
}
