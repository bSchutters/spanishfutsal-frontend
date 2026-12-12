import { afterEach, describe, expect, it, vi } from "vitest";

import { messageDErreur } from "@/hub/erreurs";

/**
 * Ce que le Hub affiche quand une ecriture echoue : jamais une phrase en
 * anglais de Payload, jamais une requete SQL.
 */

afterEach(() => vi.restoreAllMocks());

describe("messageDErreur", () => {
  it("garde un message ecrit en francais par nos regles", () => {
    const erreur = Object.assign(new Error("Vous ne pouvez pas supprimer votre propre compte."), { name: "APIError" });
    expect(messageDErreur(erreur)).toBe("Vous ne pouvez pas supprimer votre propre compte.");
  });

  it("traduit un refus de droit", () => {
    const erreur = Object.assign(new Error("You are not allowed to perform this action."), { name: "Forbidden", status: 403 });
    expect(messageDErreur(erreur)).toBe("Vous n'avez pas le droit de faire cela.");
  });

  it("nomme le champ invalide sans la phrase anglaise", () => {
    const erreur = Object.assign(new Error("The following field is invalid: Titre"), {
      name: "ValidationError",
      data: { errors: [{ label: "Titre", path: "title", message: "This field is required." }] },
    });
    expect(messageDErreur(erreur)).toBe("Le champ « Titre » n'est pas valide.");
  });

  it("reprend une regle de validation ecrite en francais", () => {
    const erreur = Object.assign(new Error("x"), {
      name: "ValidationError",
      data: { errors: [{ path: "feeds", message: "Choisissez au moins un flux." }] },
    });
    expect(messageDErreur(erreur)).toBe("Choisissez au moins un flux.");
  });

  it("ne montre jamais une erreur de la base", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const erreur = Object.assign(new Error('Failed query: select "id" from "matches"'), { name: "DrizzleQueryError" });
    expect(messageDErreur(erreur)).toBe("L'enregistrement a échoué.");
    expect(messageDErreur(erreur, "L'opération a échoué.")).toBe("L'opération a échoué.");
    expect(messageDErreur(null)).toBe("L'enregistrement a échoué.");
  });
});
