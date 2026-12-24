import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { COUPURE_MAX_MS, useLiveStore, type Lecture, type Live } from "@/store/useLiveStore";

const direct: Live = { url: "x", videoId: null, hlsUrl: "https://flux/a.m3u8", viewers: 3, match: null };
const lecture = (mode: Lecture["mode"]): Lecture => ({
  mode,
  videoId: "",
  url: "x",
  affiche: "A - B",
  contexte: null,
  viewers: null,
});

/** Le lecteur face a une diffusion que le club coupe, a la mi-temps par exemple. */
describe("la coupure du direct", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useLiveStore.setState({ live: direct, attente: null, lecture: null, coupeeDepuis: null });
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

  it("referme le lecteur quand la coupure dure : c'etait la fin du match", () => {
    const { ouvrir, setLive } = useLiveStore.getState();
    ouvrir(lecture("hls"));
    setLive(null);

    vi.advanceTimersByTime(COUPURE_MAX_MS + 1);
    setLive(null);
    expect(useLiveStore.getState().lecture).toBeNull();
    expect(useLiveStore.getState().coupeeDepuis).toBeNull();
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
