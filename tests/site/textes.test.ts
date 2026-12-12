import { describe, expect, it } from "vitest";

import { accorder } from "@/lib/pluriel";
import { formSchema, LONGUEUR_MESSAGE } from "@/lib/schemas";

describe("accorder", () => {
  it("met le singulier à zéro et à un", () => {
    expect(accorder(0, "match joué", "matchs joués")).toBe("match joué");
    expect(accorder(1, "match joué", "matchs joués")).toBe("match joué");
    expect(accorder(undefined, "goal", "goals")).toBe("goal");
  });

  it("met le pluriel à partir de deux", () => {
    expect(accorder(2, "carton jaune", "cartons jaunes")).toBe("cartons jaunes");
    expect(accorder(14, "goal", "goals")).toBe("goals");
  });
});

describe("formulaire de contact", () => {
  const valide = {
    firstName: "Ana",
    lastName: "Lopez",
    email: "ana@example.com",
    topic: "Autre",
    message: "Bonjour, une question sur le club.",
  };

  it("retire les espaces de bord avant de juger", () => {
    const lu = formSchema.safeParse({ ...valide, email: " ana@example.com ", firstName: " Ana " });
    expect(lu.success).toBe(true);
    if (lu.success) {
      expect(lu.data.email).toBe("ana@example.com");
      expect(lu.data.firstName).toBe("Ana");
    }
  });

  it("accepte un prénom d'une lettre, refuse un prénom vide", () => {
    expect(formSchema.safeParse({ ...valide, firstName: "A" }).success).toBe(true);
    expect(formSchema.safeParse({ ...valide, firstName: "   " }).success).toBe(false);
  });

  it("borne le message à sa longueur annoncée", () => {
    expect(formSchema.safeParse({ ...valide, message: "a".repeat(LONGUEUR_MESSAGE) }).success).toBe(true);
    expect(formSchema.safeParse({ ...valide, message: "a".repeat(LONGUEUR_MESSAGE + 1) }).success).toBe(false);
  });
});
