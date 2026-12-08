/** Zustand stores for React (ARCHITECTURE 6.1). The render loop never waits on these. */
import { create } from "zustand";
import type { DataQuality } from "../world/clock.ts";
import type { FocusId, HebrewDate, Lang, Mode } from "../url.ts";

export const useUi = create<{ mode: Mode; lang: Lang; setLang: (l: Lang) => void; setMode: (m: Mode) => void }>((set) => ({
  mode: "explore",
  lang: "en",
  setLang: (lang) => set({ lang }),
  setMode: (mode) => set({ mode }),
}));

/** The Calculator's date: the Hebrew date whose evening is calculated. */
export type PinState = "pinned" | "outOfRange" | "noSunset" | null;
export const useCalculator = create<{ hdate: HebrewDate | null; pin: PinState; setDate: (d: HebrewDate) => void; setPin: (p: PinState) => void }>((set) => ({
  hdate: null,
  pin: null,
  setDate: (hdate) => set({ hdate }),
  setPin: (pin) => set({ pin }),
}));

export const useSettings = create<{
  trueScale: boolean;
  reduceMotion: boolean;
  set: (p: Partial<{ trueScale: boolean; reduceMotion: boolean }>) => void;
}>((set) => ({
  trueScale: false,
  reduceMotion: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  set: (p) => set(p),
}));

/** A snapshot of the world for the interface, refreshed at most 10 times a second. */
export type WorldView = {
  jd: number;
  rate: number;
  playing: boolean;
  focus: FocusId;
  distanceMeters: number;
  quality: DataQuality;
  enlargement: number;
};

export const useWorldView = create<WorldView & { publish: (v: WorldView) => void }>((set) => ({
  jd: 0,
  rate: 1 / 24,
  playing: false,
  focus: "Earth",
  distanceMeters: 1.6e9,
  quality: "real",
  enlargement: 1,
  publish: (v) => set(v),
}));
