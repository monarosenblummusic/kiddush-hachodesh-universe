/**
 * Part B: the Rambam's calculation of the new crescent, chapters 11–17 (SPEC-RAMBAM section 4).
 * Angles are integers in arcseconds; the sun's apogee (and the sun's course) are in thirds.
 */
import { div, mod, requireInt, roundRatio, roundSigned, type Fraction } from "./arith.ts";
import { hebrewToEday } from "./fixed.ts";

export const MIN = 60;
export const DEG = 3600;
export const FULL = 360 * DEG;
const THIRDS_PER_SEC = 60;

const dms = (d: number, m = 0, s = 0) => d * DEG + m * MIN + s;

/** Start of the night of Thursday, 3 Nisan 4938 (chapter 11). Checked against hebrewToEday in the tests. */
export const EPOCH_EDAY = 1803407;

/** Whole days from the epoch evening to the evening that begins the date (SPEC 4.2). Requires N ≥ 0. */
export function daysFromEpoch(y: number, m: number, d: number): number {
  const n = hebrewToEday(y, m, d) - EPOCH_EDAY;
  if (n < 0) throw new RangeError("the Rambam's tables run forward from 3 Nisan 4938 only (SPEC 4.2)");
  return n;
}

/* ---------- 4.3 mean motions (12:1–2, 14:1–4, 16:2) ---------- */

type Motion = { epoch: number; per: readonly [number, number, number, number, number, number] };
/** Periods, largest first (decision D1): 10000, 1000, 100, 29, 10, 1 days. */
const PERIODS = [10000, 1000, 100, 29, 10, 1] as const;

const SUN: Motion = { epoch: dms(7, 3, 32), per: [dms(136, 28, 20), dms(265, 38, 50), dms(98, 33, 53), dms(28, 35, 1), dms(9, 51, 23), dms(0, 59, 8)] };
const MOON: Motion = { epoch: dms(31, 14, 43), per: [dms(3, 58, 20), dms(216, 23, 50), dms(237, 38, 23), dms(22, 6, 56), dms(131, 45, 50), dms(13, 10, 35)] };
const COURSE: Motion = { epoch: dms(84, 28, 42), per: [dms(329, 48, 20), dms(104, 58, 50), dms(226, 29, 53), dms(18, 53, 4), dms(130, 39, 0), dms(13, 3, 54)] };
const NODE: Motion = { epoch: dms(180, 57, 28), per: [dms(169, 31, 40), dms(52, 57, 10), dms(5, 17, 43), dms(1, 32, 9), dms(0, 31, 47), dms(0, 3, 11)] };

function meanPosition(b: Motion, n: number): number {
  let a = b.epoch;
  let rest = n;
  PERIODS.forEach((k, i) => {
    const q = div(rest, k);
    rest -= q * k;
    a += q * b.per[i]!;
  });
  return mod(a, FULL);
}

/** 26°45′08″ of Gemini at the epoch, 9 thirds a day (12:2). In thirds. */
export function apogeeThirds(n: number): number {
  return dms(86, 45, 8) * THIRDS_PER_SEC + 9 * n;
}

/** SPEC 8.5: the five mean values for N days (mean moon before the seasonal adjustment). */
export function meanPositions(n: number): { meanSun: number; apogee: number; meanMoon: number; meanCourse: number; meanNode: number } {
  requireInt(n, "N", 0);
  return {
    meanSun: meanPosition(SUN, n),
    apogee: apogeeThirds(n),
    meanMoon: meanPosition(MOON, n),
    meanCourse: meanPosition(COURSE, n),
    meanNode: meanPosition(NODE, n),
  };
}

/* ---------- tables, in whole minutes ---------- */

/** 13:3, every 10° from 0° to 180°. */
export const SUN_EQ = Object.freeze([0, 20, 40, 58, 75, 89, 101, 111, 117, 119, 118, 113, 105, 93, 79, 61, 42, 21, 0] as const);
/** 15:6, every 10° from 0° to 180°, with the corrected readings of SPEC section 7 (120°, 150°, 170°). */
export const MOON_EQ = Object.freeze([0, 50, 98, 144, 186, 224, 256, 281, 300, 305, 308, 299, 280, 251, 213, 168, 116, 59, 0] as const);
/** 16:9, every 10° from 0° to 90°. */
export const LATITUDE = Object.freeze([0, 52, 103, 150, 193, 230, 260, 282, 295, 300] as const);
/** Chapter 17, by sign (0 = Aries). Cancer 52′ and Aquarius 27′ are the corrected readings (SPEC 7). */
export const LONGITUDE_PARALLAX = Object.freeze([59, 60, 58, 52, 43, 37, 34, 34, 36, 44, 53, 58] as const);
export const LATITUDE_PARALLAX = Object.freeze([9, 10, 16, 27, 38, 44, 46, 45, 44, 36, 27, 12] as const);
const f = (num: number, den: number): Fraction => Object.freeze({ num, den });
/** Freeze a table and each of its rows, so no caller can change the engine (Phase 2 audit F2). */
function frozen<T extends readonly unknown[]>(rows: T): T {
  for (const r of rows) if (typeof r === "object" && r !== null) Object.freeze(r);
  return Object.freeze(rows);
}
/** Chapter 17, by the sign the moon is in (decision D6). */
export const FOURTH_FRACTION: readonly Fraction[] = frozen([f(1, 6), f(1, 5), f(1, 6), f(0, 1), f(-1, 5), f(-1, 3), f(-1, 3), f(-1, 5), f(0, 1), f(1, 6), f(1, 5), f(1, 6)]);
/** Chapter 17: [upper bound in degrees (excluded), fraction], for p = moon mod 180°. */
export const CIRCUIT_FRACTION: readonly (readonly [number, Fraction])[] = frozen([
  [20, f(2, 5)], [40, f(1, 3)], [50, f(1, 4)], [60, f(1, 5)], [70, f(1, 6)], [80, f(1, 12)], [85, f(1, 24)], [95, f(0, 1)],
  [100, f(1, 24)], [110, f(1, 12)], [120, f(1, 6)], [130, f(1, 5)], [140, f(1, 4)], [160, f(1, 3)], [180, f(2, 5)],
] as const);
/** 15:3: [highest double elongation in whole degrees, degrees added to the course] (decision D4). */
export const COURSE_ADD = frozen([[5, 0], [11, 1], [18, 2], [24, 3], [31, 4], [38, 5], [45, 6], [51, 7], [59, 8], [63, 9]] as const);
/** 14:5–6: [upper bound of the mean sun in degrees (excluded), minutes added] (decision D3). */
export const SEASONAL = frozen([[15, 0], [60, 15], [120, 30], [165, 15], [195, 0], [240, -15], [300, -30], [345, -15], [360, 0]] as const);

/* ---------- rounding (SPEC 1.1, decision D2) ---------- */

/** Arcseconds → arcseconds rounded to a whole minute. */
export const toMinute = (a: number) => roundSigned(a, MIN) * MIN;
/** Arcseconds → whole degrees. */
export const toDegree = (a: number) => roundSigned(a, DEG);

/** Table lookup with the interpolation rule of chapters 13 and 15. c in whole degrees. Result in whole minutes. */
export function equation(table: readonly number[], c: number): number {
  const lo = div(c, 10);
  const u = mod(c, 10);
  if (u === 0) return table[lo]!;
  const a = table[lo]!;
  const b = table[lo + 1]!;
  return roundSigned(10 * a + (b - a) * u, 10);
}

/** Signed equation for a course in whole degrees: subtract up to 180°, add beyond (13:1, 15:4). Arcseconds. */
function signedEquation(table: readonly number[], c: number): number {
  return c <= 180 ? -equation(table, c) * MIN : equation(table, 360 - c) * MIN;
}

/** |a| × fraction, rounded to whole minutes, with a and the result in arcseconds (a a whole number of minutes). */
function fractionOfMinutes(a: number, fr: Fraction): number {
  return roundRatio(div(Math.abs(a), MIN) * Math.abs(fr.num), fr.den) * MIN;
}

const sgn = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);

/* ---------- 4.4 – 4.10 ---------- */

export type Status = "OK" | "MOON_BEHIND_SUN" | "ELONGATION_TOO_LARGE";
export type Stage = "QUICK_RULE" | "ARC" | "LIMITS" | "MOON_BEHIND_SUN" | "ELONGATION_TOO_LARGE";
export type Verdict = "VISIBLE" | "NOT_VISIBLE" | "NOT_APPLICABLE";

/**
 * Every named value of SPEC 4.10, plus the rounded forms each later step uses (…Deg, …Min).
 * Values after the step where the procedure stops are absent.
 */
export type VisibilityResult = {
  N: number;
  status: Status;
  stage: Stage;
  verdict: Verdict;
  /* 4.4 sun */
  meanSun: number;
  /** thirds */
  apogee: number;
  /** thirds: mean sun − apogee */
  sunCourse: number;
  sunCourseDeg: number;
  sunEq: number;
  trueSun: number;
  trueSunMin: number;
  /* 4.5 mean moon */
  meanMoonSunset: number;
  seasonalAdj: number;
  meanMoon: number;
  meanCourse: number;
  /* 4.6 true moon */
  elong: number;
  dblElong?: number;
  dblElongDeg?: number;
  courseAdd?: number;
  correctCourse?: number;
  correctCourseDeg?: number;
  moonEq?: number;
  trueMoon?: number;
  trueMoonMin?: number;
  /* 4.7 node and latitude */
  meanNode?: number;
  node?: number;
  nodeMin?: number;
  latCourse?: number;
  latCourseDeg?: number;
  lat1?: number;
  /* 4.8 visibility */
  long1?: number;
  moonSign?: number;
  long2?: number;
  lat2?: number;
  circuitFraction?: Fraction;
  circuit?: number;
  long3?: number;
  fourthFraction?: Fraction;
  adj4?: number;
  long4?: number;
  geo?: number;
  arc?: number;
};

/** The Rambam's calculation for the evening that begins Hebrew date (y, m, d), every step (SPEC 4). */
export function visibility(y: number, m: number, d: number): VisibilityResult {
  return visibilityForN(daysFromEpoch(y, m, d));
}

export function visibilityForN(n: number): VisibilityResult {
  const mp = meanPositions(n);

  // 4.4 true sun
  const meanSun = mp.meanSun;
  const apogee = mp.apogee;
  const sunCourse = mod(meanSun * THIRDS_PER_SEC - apogee, FULL * THIRDS_PER_SEC);
  const sunCourseDeg = mod(roundRatio(sunCourse, DEG * THIRDS_PER_SEC), 360);
  const sunEq = signedEquation(SUN_EQ, sunCourseDeg);
  const trueSun = mod(meanSun + sunEq, FULL);
  const trueSunMin = mod(toMinute(trueSun), FULL);

  // 4.5 mean moon at the time of sighting
  const meanMoonSunset = mp.meanMoon;
  const seasonalAdj = SEASONAL.find(([hi]) => meanSun < hi * DEG)![1] * MIN;
  const meanMoon = mod(meanMoonSunset + seasonalAdj, FULL);
  const meanCourse = mp.meanCourse;

  // 4.6 true moon
  const elong = mod(meanMoon - meanSun, FULL);
  const base = {
    N: n, meanSun, apogee, sunCourse, sunCourseDeg, sunEq, trueSun, trueSunMin,
    meanMoonSunset, seasonalAdj, meanMoon, meanCourse, elong,
  };
  if (elong >= 180 * DEG) {
    return { ...base, status: "MOON_BEHIND_SUN", stage: "MOON_BEHIND_SUN", verdict: "NOT_APPLICABLE" };
  }
  const dblElong = 2 * elong;
  const dblElongDeg = toDegree(dblElong);
  const row = COURSE_ADD.find(([hi]) => dblElongDeg <= hi);
  if (!row) {
    return { ...base, dblElong, dblElongDeg, status: "ELONGATION_TOO_LARGE", stage: "ELONGATION_TOO_LARGE", verdict: "NOT_APPLICABLE" };
  }
  const courseAdd = row[1];
  const correctCourse = mod(meanCourse + courseAdd * DEG, FULL);
  const correctCourseDeg = mod(toDegree(correctCourse), 360);
  const moonEq = signedEquation(MOON_EQ, correctCourseDeg);
  const trueMoon = mod(meanMoon + moonEq, FULL);
  const trueMoonMin = mod(toMinute(trueMoon), FULL);

  // 4.7 node and latitude
  const meanNode = mp.meanNode;
  const node = mod(FULL - meanNode, FULL);
  const nodeMin = mod(toMinute(node), FULL);
  const latCourse = mod(trueMoonMin - nodeMin, FULL);
  const c = mod(toDegree(latCourse), 360);
  const [r, dir] = c <= 90 ? [c, 1] : c <= 180 ? [180 - c, 1] : c <= 270 ? [c - 180, -1] : [360 - c, -1];
  const lat1 = dir * equation(LATITUDE, r) * MIN;

  // 4.8 visibility, all in whole minutes
  let long1 = mod(trueMoonMin - trueSunMin, FULL);
  if (long1 >= 180 * DEG) long1 -= FULL;
  const moonSign = div(trueMoonMin, 30 * DEG);
  const northHalf = moonSign >= 9 || moonSign <= 2; // Capricorn … Gemini
  const long2 = long1 - LONGITUDE_PARALLAX[moonSign]! * MIN;
  const lat2 = lat1 - LATITUDE_PARALLAX[moonSign]! * MIN;
  const p = mod(trueMoonMin, 180 * DEG);
  const circuitFraction = CIRCUIT_FRACTION.find(([hi]) => p < hi * DEG)![1];
  const circuit = fractionOfMinutes(lat2, circuitFraction);
  // Decision D5: the direction follows the sign of the second latitude.
  const long3 = northHalf ? long2 - sgn(lat2) * circuit : long2 + sgn(lat2) * circuit;
  const fourthFraction = FOURTH_FRACTION[moonSign]!;
  const adj4 = sgn(long3) * sgn(fourthFraction.num) * fractionOfMinutes(long3, fourthFraction);
  const long4 = long3 + adj4;
  const geo = sgn(lat1) * fractionOfMinutes(lat1, f(2, 3));
  const arc = long4 + geo;

  // 4.9 verdict
  const [lo, hi] = northHalf ? [9, 15] : [10, 24];
  let stage: Stage;
  let verdict: Verdict;
  if (long1 <= lo * DEG) [stage, verdict] = ["QUICK_RULE", "NOT_VISIBLE"];
  else if (long1 > hi * DEG) [stage, verdict] = ["QUICK_RULE", "VISIBLE"];
  else if (arc <= 9 * DEG) [stage, verdict] = ["ARC", "NOT_VISIBLE"];
  else if (arc > 14 * DEG) [stage, verdict] = ["ARC", "VISIBLE"];
  else {
    const seen = [0, 1, 2, 3, 4].some((k) => arc > (9 + k) * DEG && long1 >= (13 - k) * DEG);
    [stage, verdict] = ["LIMITS", seen ? "VISIBLE" : "NOT_VISIBLE"];
  }

  return {
    ...base, status: "OK", stage, verdict,
    dblElong, dblElongDeg, courseAdd, correctCourse, correctCourseDeg, moonEq, trueMoon, trueMoonMin,
    meanNode, node, nodeMin, latCourse, latCourseDeg: c, lat1,
    long1, moonSign, long2, lat2, circuitFraction: { ...circuitFraction }, circuit, long3, fourthFraction: { ...fourthFraction }, adj4, long4, geo, arc,
  };
}

/** The limits of kitzei hare'iyah (chapter 17), for display: arc above `arcAbove`° needs long1 ≥ `long1AtLeast`°. */
export const LIMITS = frozen([0, 1, 2, 3, 4].map((k) => ({ arcAbove: 9 + k, long1AtLeast: 13 - k })));

