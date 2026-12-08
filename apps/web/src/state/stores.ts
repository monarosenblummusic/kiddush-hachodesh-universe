/** Zustand stores for React (ARCHITECTURE 6.1). The render loop never waits on these. */
import { create } from "zustand";
import type { MenuTarget } from "../world/menu.ts";
import type { HonestyTag, Hud } from "../world/hud.ts";
import type { DataQuality } from "../world/clock.ts";
import { observerSwitch, type ObserverSwitch } from "../world/observer.ts";
import type { FocusId, HebrewDate, Lang, Mode, ViewV2 } from "../url.ts";
import type { Units } from "../ui/format.ts";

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

/** The build's choice (VITE_KHU_OBSERVER), overridden by localStorage "khu.observer" for trying both on a preview. */
function initialObserverSwitch(): ObserverSwitch {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const stored = (() => {
    try {
      return typeof localStorage === "undefined" ? null : localStorage.getItem("khu.observer");
    } catch {
      return null;
    }
  })();
  return observerSwitch(env?.VITE_KHU_OBSERVER, stored);
}

/** The distance unit: a stored choice ("khu.units"), else kilometres. */
export function initialUnits(stored: string | null): Units {
  return stored === "mi" ? "mi" : "km";
}
const storedUnits = (): string | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem("khu.units");
  } catch {
    return null;
  }
};

export const useSettings = create<{
  trueScale: boolean;
  reduceMotion: boolean;
  /** ARCHITECTURE 12.3 rule 3: the old camera rig or the Observer. */
  observer: ObserverSwitch;
  /** Kilometres or miles, for every distance shown (the owner's request, 8 December 2026). */
  units: Units;
  setUnits: (u: Units) => void;
  set: (p: Partial<{ trueScale: boolean; reduceMotion: boolean }>) => void;
}>((set) => ({
  units: initialUnits(storedUnits()),
  setUnits: (units) => {
    try {
      localStorage.setItem("khu.units", units);
    } catch {
      // private mode: the choice lasts for this page only
    }
    set({ units });
  },
  observer: initialObserverSwitch(),
  trueScale: false,
  reduceMotion: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  set: (p) => set(p),
}));

/** A snapshot of the world for the interface, refreshed at most 10 times a second. */
export type WorldView = {
  jd: number;
  rate: number;
  playing: boolean;
  /** The body the observer is at or flying to; null at a free point. */
  focus: FocusId | null;
  distanceMeters: number;
  quality: DataQuality;
  enlargement: number;
  /** The observer's version 2 link fields (ARCHITECTURE 6.5); null while the old rig runs. */
  link: ViewV2 | null;
  /** The HUD's values (ARCHITECTURE 6.6), once a frame has been drawn. */
  hud?: HudView;
};

export type HudView = Hud & { tag: HonestyTag };

export const useWorldView = create<WorldView & { publish: (v: WorldView) => void }>((set) => ({
  jd: 0,
  rate: 1 / 24,
  playing: false,
  focus: "Earth",
  distanceMeters: 1.6e9,
  quality: "real",
  enlargement: 1,
  link: null,
  publish: (v) => set(v),
}));

/** The open tap menu (JOURNEYS 2), or null. x and y are where the tap was, in CSS pixels from the canvas's top-left. */
export type TapState = { target: MenuTarget; distanceM: number; x: number; y: number };
export const useTap = create<{ tap: TapState | null; open: (t: TapState) => void; close: () => void }>((set) => ({
  tap: null,
  open: (tap) => set({ tap }),
  close: () => set({ tap: null }),
}));
