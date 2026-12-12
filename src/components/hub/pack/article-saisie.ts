import { COULEURS_FLOCAGE_DEFAUT, type CouleursFlocage, type VersionLogo } from "@/hub/pack/schema";

export type PhotoDeposee = { id: number; url: string };

export type Photo = PhotoDeposee | null;

export type VarianteFormulaire = {
  cle: string;
  id: string | null;
  couleur: string;
  codeCouleur: string;
  photos: PhotoDeposee[];
  photoDosId: number | null;
  couleursFlocage: CouleursFlocage;
  logo: VersionLogo;
};

export const nombreSaisi = (texte: string) => (texte.trim() === "" ? NaN : Number(texte.replace(",", ".")));

let compteur = 0;

export const nouvelleVariante = (): VarianteFormulaire => ({
  cle: `v${++compteur}`,
  id: null,
  couleur: "",
  codeCouleur: "",
  photos: [],
  photoDosId: null,
  couleursFlocage: { ...COULEURS_FLOCAGE_DEFAUT },
  logo: "club",
});

export const nouvelleCle = () => `v${++compteur}`;
