/**
 * Deep time (ARCHITECTURE 3.2): `world.deepYears`, years added to the epoch only where SPEC-SKY allows long spans,
 * the stars' straight lines (section 3) and the long-term precession (section 7). Its own writer gate; forced to
 * zero while the Calculator holds the clock (3.1). Planets and moons are hidden while it is not zero.
 */
import { EPS0_DEG, PRECESSION_VALID_YEARS, STAR_MOTION_MODEL_YEARS, precessionMatrixEqu, type Mat3 } from "@khu/sky";
import { clockLock, type Writer } from "./clock.ts";

/** The dial's reach: as far as the precession formula is valid (SPEC-SKY 7, Vondrák et al. 2011). */
export const DEEP_MAX_YEARS = PRECESSION_VALID_YEARS;
let years = 0;

/** Years of deep time now; zero while the Calculator holds the clock. */
export function deepYears(): number {
  if (clockLock() !== null) years = 0;
  return years;
}

/** Set deep time. False, and nothing changes, while the clock is locked by another writer. */
export function writeDeepYears(y: number, by: Writer): boolean {
  const lock = clockLock();
  if (lock !== null && by !== lock) return false;
  if (!Number.isFinite(y)) return true;
  years = Math.max(-DEEP_MAX_YEARS, Math.min(DEEP_MAX_YEARS, y));
  return true;
}

/** The honesty tag deep time adds: Model to ±100,000 years, Illustration beyond (SPEC-SKY decision S10); none at zero. */
export function deepTag(y: number): "model" | "illustration" | null {
  if (y === 0) return null;
  return Math.abs(y) <= STAR_MOTION_MODEL_YEARS ? "model" : "illustration";
}

/** SPEC-SKY 7 works in J2000 equatorial axes with its own obliquity (EPS0_DEG), so the turn uses the same. */
const OBL0 = (EPS0_DEG * Math.PI) / 180;
/** J2000 ecliptic to J2000 equatorial, as rows. */
const E: Mat3 = [
  [1, 0, 0],
  [0, Math.cos(OBL0), -Math.sin(OBL0)],
  [0, Math.sin(OBL0), Math.cos(OBL0)],
];
const T = (m: Mat3): Mat3 => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];
const mul = (a: Mat3, b: Mat3): Mat3 =>
  [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i]![0] * b[0]![j]! + a[i]![1] * b[1]![j]! + a[i]![2] * b[2]![j]!)) as unknown as Mat3;

/**
 * The turn that shows, through today's Earth (its sites turn with today's precession), the sky of the deep date:
 * J2000 ecliptic in and out. u = Eᵀ · M(now)ᵀ · M(deep) · E · v, with M SPEC-SKY 7's equatorial precession.
 */
export function deepTurn(nowYear: number, deepYear: number): Mat3 {
  return mul(T(E), mul(T(precessionMatrixEqu(nowYear)), mul(precessionMatrixEqu(deepYear), E)));
}
