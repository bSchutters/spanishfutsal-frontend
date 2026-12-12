import { describe, expect, it } from "vitest";

import { lesDocs, premierDoc, sousDocs, unDoc } from "@/hub/source";

describe("la frontiere avec la base", () => {
  it("rend les documents d'une lecture tels quels", () => {
    const docs = [{ id: 1, nom: "a" }, { id: 2 }];
    expect(lesDocs(docs)).toBe(docs);
    expect(unDoc(docs[0]).nom).toBe("a");
  });

  it("donne le premier document, ou undefined pour une lecture vide", () => {
    expect(premierDoc([{ id: 7 }])?.id).toBe(7);
    expect(premierDoc([])).toBeUndefined();
  });

  it("lit un tableau imbrique, et rend un tableau vide pour tout le reste", () => {
    expect(sousDocs([{ id: "x" }])).toHaveLength(1);
    expect(sousDocs(null)).toEqual([]);
    expect(sousDocs(undefined)).toEqual([]);
    expect(sousDocs("texte")).toEqual([]);
  });
});
