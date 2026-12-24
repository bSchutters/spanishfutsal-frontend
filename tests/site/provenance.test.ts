import { describe, expect, it } from "vitest";

import { familleDeProvenance } from "@/lib/provenance";

const SITE = "www.udasturiana.be";
const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 360.0.0.30.109 (iPhone15,2)";
const FACEBOOK =
  "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.0;]";

describe("la provenance d'une visite", () => {
  it("lit d'abord le referent", () => {
    expect(familleDeProvenance("https://l.instagram.com/", SITE, SAFARI)).toBe("instagram");
    expect(familleDeProvenance("https://m.facebook.com/", SITE, SAFARI)).toBe("facebook");
    expect(familleDeProvenance("https://www.google.be/", SITE, SAFARI)).toBe("recherche");
    expect(familleDeProvenance("https://www.lffs.eu/", SITE, SAFARI)).toBe("autre");
    expect(familleDeProvenance(`https://${SITE}/matchs`, SITE, INSTAGRAM)).toBe("interne");
  });

  it("reconnait une application qui n'envoie pas de referent", () => {
    expect(familleDeProvenance("", SITE, INSTAGRAM)).toBe("instagram");
    expect(familleDeProvenance("", SITE, FACEBOOK)).toBe("facebook");
  });

  it("dit lien direct quand rien ne renseigne", () => {
    expect(familleDeProvenance("", SITE, SAFARI)).toBe("direct");
  });
});
