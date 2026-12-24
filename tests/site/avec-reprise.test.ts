import { describe, expect, it, vi } from "vitest";

import { avecReprise } from "@/lib/avecReprise";

describe("le telechargement du lecteur", () => {
  it("insiste apres un echec", async () => {
    const telecharger = vi.fn().mockRejectedValueOnce(new Error("reseau")).mockResolvedValue("lecteur");
    await expect(avecReprise(telecharger, [0, 0])).resolves.toBe("lecteur");
    expect(telecharger).toHaveBeenCalledTimes(2);
  });

  it("finit par dire l'echec", async () => {
    const telecharger = vi.fn().mockRejectedValue(new Error("reseau"));
    await expect(avecReprise(telecharger, [0, 0])).rejects.toThrow("reseau");
    expect(telecharger).toHaveBeenCalledTimes(3);
  });
});
