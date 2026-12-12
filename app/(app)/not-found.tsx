import { Button } from "@/components/ui/button";
import Link from "next/link";

/**
 * La 404 du site public, rendue dans son gabarit. `min-h-[60svh]` et non
 * `min-h-screen` : la barre et le pied de page sont deja la, et `svh` ne
 * depasse pas quand la barre d'adresse du telephone est visible.
 */
export default function NotFound() {
  return (
    <div className="my-30 container mx-auto flex min-h-[60svh] flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-marjorie text-4xl font-bold italic">
        Page introuvable
      </h1>
      <p className="text-lg">
        Cette adresse ne mène nulle part : la page a peut-être été déplacée.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
        <Button asChild>
          <Link href="/matchs">Voir les matchs</Link>
        </Button>
      </div>
    </div>
  );
}
