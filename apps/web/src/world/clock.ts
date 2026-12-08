/** The simulation clock (ARCHITECTURE 3). A plain object outside React. */
import { jdFromCivil } from "@khu/time";

export type Clock = { jd: number; /** simulated days per real second; negative runs backwards */ rate: number; playing: boolean };

export type RateId = "realtime" | "minute" | "hour" | "day" | "week" | "month" | "year" | "century";
export const RATES: readonly { id: RateId; daysPerSecond: number }[] = [
  { id: "realtime", daysPerSecond: 1 / 86400 },
  { id: "minute", daysPerSecond: 1 / 1440 },
  { id: "hour", daysPerSecond: 1 / 24 },
  { id: "day", daysPerSecond: 1 },
  { id: "week", daysPerSecond: 7 },
  { id: "month", daysPerSecond: 29.530589 },
  { id: "year", daysPerSecond: 365.25 },
  { id: "century", daysPerSecond: 36525 },
];

/** Where the app's real data stops (ARCHITECTURE 3, "How far the real data reaches"). */
export const JD_MIN = jdFromCivil({ year: -2999, month: 1, day: 1 });
export const JD_MAX = jdFromCivil({ year: 3000, month: 12, day: 31 });
const JD_1600 = jdFromCivil({ year: 1600, month: 1, day: 1 });
const JD_2200 = jdFromCivil({ year: 2200, month: 12, day: 31 });

/** Longest real-time step taken at once, so a hidden tab does not jump the clock. */
const MAX_STEP_S = 0.1;

export const createClock = (jd: number): Clock => ({ jd, rate: 1 / 24, playing: false });

export function advance(c: Clock, realSeconds: number): Clock {
  if (!c.playing) return c;
  const jd = c.jd + c.rate * Math.min(Math.max(realSeconds, 0), MAX_STEP_S);
  if (jd >= JD_MAX) return { ...c, jd: JD_MAX, playing: false };
  if (jd <= JD_MIN) return { ...c, jd: JD_MIN, playing: false };
  return { ...c, jd };
}

export const setRate = (c: Clock, daysPerSecond: number): Clock => ({ ...c, rate: (c.rate < 0 ? -1 : 1) * Math.abs(daysPerSecond) });
export const clampJd = (jd: number) => Math.min(JD_MAX, Math.max(JD_MIN, jd));

export type DataQuality = "real" | "approximate" | "illustration";
export function dataQuality(jd: number): DataQuality {
  if (jd >= JD_1600 && jd <= JD_2200) return "real";
  if (jd >= JD_MIN && jd <= JD_MAX) return "approximate";
  return "illustration";
}

/* ---------- the gate (ARCHITECTURE 3.1) ---------- */

/** Who asks to change the clock. */
export type Writer = "loop" | "panel" | "url" | "lesson" | "journey" | "observer" | "calculator";
type LockOwner = "calculator";

let holder: { clock: Clock } | null = null;
let lockOwner: LockOwner | null = null;

/**
 * world.ts hands its world over once; from then on only this gate assigns its clock. A second call is refused,
 * so nothing can reset the lock by binding again (audit S5).
 */
export function bindClock(world: { clock: Clock }): void {
  if (holder) throw new Error("the clock is already bound to a world");
  holder = world;
  holder.clock = Object.freeze({ ...world.clock });
}

function bound(): { clock: Clock } {
  if (!holder) throw new Error("the clock is not bound to a world");
  return holder;
}

/** Change the clock. False, and nothing changes, if another writer holds the lock. */
export function writeClock(patch: Partial<Clock>, by: Writer): boolean {
  const h = bound();
  if (lockOwner !== null && by !== lockOwner) return false;
  // Each clock object is frozen, so it cannot be changed in place through an alias (audit S5).
  h.clock = Object.freeze({ ...h.clock, ...patch });
  return true;
}

/** Set jd, stop play, and refuse every other writer until unlockClock. Time is locked; place is free. */
export function lockClock(owner: LockOwner, jd: number): void {
  const h = bound();
  h.clock = Object.freeze({ ...h.clock, jd, playing: false });
  lockOwner = owner;
}

export function unlockClock(owner: LockOwner): void {
  if (lockOwner === owner) lockOwner = null;
}

/** Who holds the lock, if anyone. */
export const clockLock = (): LockOwner | null => lockOwner;
