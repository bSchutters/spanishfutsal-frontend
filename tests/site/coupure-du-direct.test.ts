import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ATTENTE_IMAGE_MS } from "@/lib/fenetreDuMatch";
import { useLiveStore, type Lecture, type Live } from "@/store/useLiveStore";

const COUP_D_ENVOI = Date.parse("2026-12-23T21:00:00Z");
const MINUTE = 60 * 1000;
const direct: Live = {
  attendreJusqua: COUP_D_ENVOI + ATTENTE_IMAGE_MS,
  url: "x",
  videoId: null,
  hlsUrl: "https://flux/a.m3u8",
  viewers: 3,
  match: null,
};
const lecture = (mode: Lecture["mode"]): Lecture => ({
  mode,
  videoId: "",
  url: "x",
  affiche: "A - B",
  contexte: null,
  viewers: null,
});

/** Le lecteur face a une diffusion que le reseau de la salle interrompt. */
describe("la coupure du direct", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(COUP_D_ENVOI + 30 * MINUTE);
    useLiveStore.setState({
      live: null,
      attente: null,
      lecture: null,
      coupeeDepuis: null,
    });
    useLiveStore.getState().setLive(direct);
  });
  afterEach(() => vi.useRealTimers());

  it("garde le lecteur ouvert, et repart au retour du flux", () => {
    const { ouvrir, setLive } = useLiveStore.getState();
    ouvrir(lecture("hls"));

    setLive(null);
    expect(useLiveStore.getState().lecture).not.toBeNull();
    expect(useLiveStore.getState().coupeeDepuis).not.toBeNull();

    vi.advanceTimersByTime(15 * 60 * 1000);
    setLive(null);
    expect(useLiveStore.getState().lecture).not.toBeNull();

    setLive(direct);
    expect(useLiveStore.getState().lecture).not.toBeNull();
    expect(useLiveStore.getState().coupeeDepuis).toBeNull();
  });

  it("se referme a la fin prevue du match plus cinq minutes, meme deja en attente", () => {
    const { ouvrir, setLive } = useLiveStore.getState();
    ouvrir(lecture("hls"));

    vi.setSystemTime(COUP_D_ENVOI + 58 * MINUTE);
    setLive(null);
    vi.setSystemTime(COUP_D_ENVOI + 64 * MINUTE);
    setLive(null);
    expect(useLiveStore.getState().lecture).not.toBeNull();

    vi.setSystemTime(COUP_D_ENVOI + 65 * MINUTE);
    setLive(null);
    expect(useLiveStore.getState().lecture).toBeNull();
    expect(useLiveStore.getState().coupeeDepuis).toBeNull();
  });

  it("se referme aussitot si la diffusion s'arrete apres cette heure", () => {
    const { ouvrir, setLive } = useLiveStore.getState();
    ouvrir(lecture("hls"));
    vi.setSystemTime(COUP_D_ENVOI + 66 * MINUTE);
    setLive(direct);
    expect(useLiveStore.getState().lecture).not.toBeNull();
    setLive(null);
    expect(useLiveStore.getState().lecture).toBeNull();
  });

  it("ne change rien pour YouTube, ni pour un replay", () => {
    const { ouvrir, setLive } = useLiveStore.getState();
    ouvrir(lecture("direct"));
    setLive(null);
    expect(useLiveStore.getState().lecture).toBeNull();

    ouvrir(lecture("replay"));
    setLive(null);
    expect(useLiveStore.getState().lecture?.mode).toBe("replay");
    expect(useLiveStore.getState().coupeeDepuis).toBeNull();
  });
});
