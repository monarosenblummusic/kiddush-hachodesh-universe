/** Zustand stores for React (ARCHITECTURE 6.1). The render loop never waits on these. */
import { create } from "zustand";
import type { MenuTarget } from "../world/menu.ts";
import type { Position } from "@khu/frames";
import type { HonestyTag, Hud } from "../world/hud.ts";
import type { DataQuality } from "../world/clock.ts";
import type { HebrewDate, Lang, Mode, ViewV2 } from "../url.ts";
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
  /** Kilometres or miles, for every distance shown (the owner's request, 8 December 2026). */
  units: Units;
  setUnits: (u: Units) => void;
  /** U3: the constellations' stick figures, in Explore (on by default). */
  lines: boolean;
  set: (p: Partial<{ trueScale: boolean; reduceMotion: boolean; lines: boolean }>) => void;
}>((set) => ({
  lines: true,
  units: initialUnits(storedUnits()),
  setUnits: (units) => {
    try {
      localStorage.setItem("khu.units", units);
    } catch {
      // private mode: the choice lasts for this page only
    }
    set({ units });
  },
  trueScale: false,
  reduceMotion: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  set: (p) => set(p),
}));

/** A snapshot of the world for the interface, refreshed at most 10 times a second. */
export type WorldView = {
  jd: number;
  rate: number;
  playing: boolean;
  /** The body the observer is at or flying to (any body of the table, U2); null at a free point. */
  focus: string | null;
  distanceMeters: number;
  quality: DataQuality;
  enlargement: number;
  /** From the ground the Moon is drawn this many times larger (ARCHITECTURE 4.5); 1 otherwise. */
  moonGround?: number;
  /** The observer's version 2 link fields (ARCHITECTURE 6.5); null before the first frame. */
  link: ViewV2 | null;
  /** The HUD's values (ARCHITECTURE 6.6), once a frame has been drawn. */
  hud?: HudView;
  /** Deep time, years (ARCHITECTURE 3.2); 0 by default. */
  deepYears?: number;
};

/** `speedC`: in Fly, the speed in units of the speed of light (JOURNEYS 3.1); null otherwise. */
export type HudView = Hud & { tag: HonestyTag; speedC?: number | null };

export const useWorldView = create<WorldView & { publish: (v: WorldView) => void }>((set) => ({
  jd: 0,
  rate: 1 / 24,
  playing: false,
  focus: "Earth",
  distanceMeters: 1.6e9,
  quality: "real",
  enlargement: 1,
  moonGround: 1,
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

/**
 * The lesson being played (ARCHITECTURE 6.1 `lesson`): which lesson and step, the player's phase, the overlays
 * it shows, and what the learner has done in this step. `refJd` is the moment the step's goals count from
 * (where the flags were planted).
 */
export type LessonPlay = {
  id: string | null;
  phase: "idle" | "entering" | "waiting" | "leaving" | "done";
  index: number;
  overlays: string[];
  refJd: number | null;
  presses: number;
  choice: string | null;
  /** The step's goal is met; for a choice, the reveal is showing and Next moves on. */
  met: boolean;
  hint: boolean;
};
export const LESSON_IDLE: LessonPlay = { id: null, phase: "idle", index: 0, overlays: [], refJd: null, presses: 0, choice: null, met: false, hint: false };
export const useLesson = create<LessonPlay>(() => LESSON_IDLE);

/**
 * The instruments switched on in Explore (ARCHITECTURE 6.3, U2 item 9): the ruler's two ends (each a thing's name
 * and where it is), the bodies with a trail, the shadow cones. Not in a link: an instrument is a tool, not a view.
 */
/** A ruler end: a body (it moves with the clock) or a fixed point in space. `name` is an i18n key. */
export type RulerEnd = { name: string; body: string | null; point: Position | null };
export type Instruments = {
  ruler: { a: RulerEnd; b: RulerEnd | null } | null;
  trails: string[];
  cones: boolean;
  /** U5: the asteroids (with the Trojans, Hildas and Kuiper belt) and the comets, off by default (U5-A4). */
  belt: boolean;
  comets: boolean;
  /** V3: the Earth's clouds, off by default (owner, V-A4). */
  clouds: boolean;
  card: string | null;
  /** The world whose "Months and years here" panel is open (JOURNEYS 5.2). */
  calendar: string | null;
  set: (p: Partial<Omit<Instruments, "set">>) => void;
};
export const useInstruments = create<Instruments>((set) => ({ ruler: null, trails: [], cones: false, belt: false, comets: false, clouds: false, card: null, calendar: null, set: (p) => set(p) }));

/**
 * The eye (ARCHITECTURE 5.5): what it is set for and the faintest star shown, published at most 10 times a second
 * by the frame loop; and "Shade your eyes", which the frame loop reads.
 */
export type EyeSetBy = { kind: "dark" | "sky" | "ground" | "source"; id?: string; day?: boolean };
export type Eye = { by: EyeSetBy; limitMag: number; adapting: boolean; shade: boolean; set: (p: Partial<Omit<Eye, "set">>) => void };
export const useEye = create<Eye>((set) => ({ by: { kind: "dark" }, limitMag: 6.5, adapting: false, shade: false, set: (p) => set(p) }));

/**
 * The picture tier (ARCHITECTURE 5.4, 11): the user's choice (stored as "khu.tier"), and the tier in use, which the
 * frame loop sets once it knows what the device can draw.
 */
export type TierName = "low" | "mid" | "high";
export type TierPick = TierName | "auto";
const storedTier = (): TierPick => {
  try {
    const s = typeof localStorage === "undefined" ? null : localStorage.getItem("khu.tier");
    return s === "low" || s === "mid" || s === "high" ? s : "auto";
  } catch {
    return "auto";
  }
};
export const useTier = create<{ choice: TierPick; inUse: TierName | null; setChoice: (c: TierPick) => void; setInUse: (t: TierName) => void }>((set) => ({
  choice: storedTier(),
  inUse: null,
  setChoice: (choice) => {
    try {
      localStorage.setItem("khu.tier", choice);
    } catch {
      // private mode: the choice lasts for this page only
    }
    set({ choice });
  },
  setInUse: (inUse) => set({ inUse }),
}));

/**
 * Play the calendar (U6): whether its panel is open, the scene, the moment the scene's lines were planted (`ref`),
 * where the counters count from (`origin`), "Stop at each event", the last event passed, and the scene's guess.
 * Not in a link.
 */
export type PlayPanel = {
  open: boolean;
  scene: 1 | 2 | 3 | 4 | 5 | null;
  ref: number | null;
  origin: number | null;
  stop: boolean;
  last: { kind: string; jd: number; tag: "real" | "rambam"; which?: string; year?: number } | null;
  guess: string | null;
  /** The event that answers the guess has come. */
  answered: boolean;
  set: (p: Partial<Omit<PlayPanel, "set">>) => void;
};
export const PLAY_CLOSED = { open: false, scene: null, ref: null, origin: null, stop: true, last: null, guess: null, answered: false } as const;
export const usePlay = create<PlayPanel>((set) => ({ ...PLAY_CLOSED, set: (p) => set(p) }));
