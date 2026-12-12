import { describe, expect, it } from "vitest";

import { estAdressePush } from "@/hub/rappels/adresse-push";
import { destinataireDepuisUtilisateur } from "@/hub/rappels/regles";
import { jsonPourScript } from "@/lib/jsonPourScript";

describe("jsonPourScript", () => {
  it("ne laisse aucune balise fermer le script", () => {
    const sortie = jsonPourScript({ name: "</script><script>alert(1)</script> & co" });
    expect(sortie).not.toMatch(/[<>&]/);
    expect(JSON.parse(sortie)).toEqual({ name: "</script><script>alert(1)</script> & co" });
  });
});

describe("estAdressePush", () => {
  it("accepte les services push des navigateurs", () => {
    expect(estAdressePush("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(estAdressePush("https://web.push.apple.com/QGx")).toBe(true);
    expect(estAdressePush("https://updates.push.services.mozilla.com/wpush/v2/x")).toBe(true);
    expect(estAdressePush("https://db5p.notify.windows.com/w/?token=x")).toBe(true);
  });

  it("refuse tout autre hote, le http et les ruses", () => {
    expect(estAdressePush("http://fcm.googleapis.com/x")).toBe(false);
    expect(estAdressePush("https://localhost/x")).toBe(false);
    expect(estAdressePush("https://169.254.169.254/latest")).toBe(false);
    expect(estAdressePush("https://fcm.googleapis.com.exemple.be/x")).toBe(false);
    expect(estAdressePush("https://exemple.be/?h=.push.apple.com")).toBe(false);
    expect(estAdressePush("https://user@web.push.apple.com/x")).toBe(false);
    expect(estAdressePush("pas une adresse")).toBe(false);
  });
});

describe("destinataireDepuisUtilisateur", () => {
  it("ne garde que les flux notifies que le membre a le droit de voir", () => {
    const membre = destinataireDepuisUtilisateur(
      { id: 7, role: "manager", hub: { access: true, push_enabled: true, feeds: [1, { id: 2 }], notified_feeds: [2, 3, 9] } },
      1,
    );
    expect(membre.fluxNotifiesIds).toEqual([2]);
  });

  it("laisse tous ses flux notifies a un administrateur", () => {
    const admin = destinataireDepuisUtilisateur({ id: 1, role: "admin", hub: { push_enabled: true, notified_feeds: [2, 3] } }, 1);
    expect(admin.fluxNotifiesIds).toEqual([2, 3]);
  });
});
