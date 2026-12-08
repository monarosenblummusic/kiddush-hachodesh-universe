/** Part A: the fixed calendar, chapters 6–8 (SPEC-RAMBAM section 2). */
import { div, mod, requireInt } from "./arith.ts";

export const HOUR = 1080;
export const DAY = 24 * HOUR; // 25,920
export const MONTH = 29 * DAY + 12 * HOUR + 793; // 765,433 (6:3)
export const BAHARAD = 1 * DAY + 5 * HOUR + 204; // 31,524 (6:8)
/** The daytime of Hebrew day `eday` falls on JDN = eday + 347,997 (SPEC 1.2). */
export const JDN_OF_EDAY_0 = 347997;

export type Dechiyah = "ZAKEN" | "GATRAD" | "BETUTAKPAT" | "ADU";
export type YearLength = 353 | 354 | 355 | 383 | 384 | 385;
export type YearType = "chaser" | "kesidran" | "shalem";
/** Nisan = 1 … Adar = 12 (Adar I in a leap year), Adar II = 13 (SPEC 1.3). */
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

/** 6:10–11: years 3, 6, 8, 11, 14, 17, 19 of the cycle. */
export function isLeap(y: number): boolean {
  return mod(7 * y + 1, 19) < 7;
}

/** Months from BaHaRaD to Tishrei of year y. */
export function monthsBefore(y: number): number {
  requireInt(y, "year", 1);
  return div(235 * y - 234, 19);
}

/** Molad of the k-th month counted from Tishrei of year y, in chalakim since eday 0 (6:6–15). */
export function molad(y: number, k: number): number {
  requireInt(k, "k", 0);
  return BAHARAD + MONTH * (monthsBefore(y) + k);
}

/** Day, Rambam weekday (1 = Sunday … 7 = Shabbat), hours and chalakim of a moment (SPEC 2.3). */
export function splitChalakim(t: number): { day: number; weekday: number; hours: number; chalakim: number } {
  const day = div(t, DAY);
  const p = mod(t, DAY);
  return { day, weekday: mod(day, 7) + 1, hours: div(p, HOUR), chalakim: mod(p, HOUR) };
}

const rhCache = new Map<number, { eday: number; rules: Dechiyah[] }>();

/** eday of 1 Tishrei of year y, and the postponements that produced it (7:1–6, SPEC 2.4). */
export function roshHashanah(y: number): { eday: number; rules: Dechiyah[] } {
  const hit = rhCache.get(y);
  if (hit) return { eday: hit.eday, rules: [...hit.rules] };
  const t = molad(y, 0);
  let d = div(t, DAY);
  const p = mod(t, DAY);
  const wd = mod(d, 7);
  const rules: Dechiyah[] = [];
  if (p >= 18 * HOUR) {
    d += 1;
    rules.push("ZAKEN");
  } else if (wd === 2 && p >= 9 * HOUR + 204 && !isLeap(y)) {
    d += 1;
    rules.push("GATRAD");
  } else if (wd === 1 && p >= 15 * HOUR + 589 && isLeap(y - 1)) {
    d += 1;
    rules.push("BETUTAKPAT");
  }
  const w = mod(d, 7);
  if (w === 0 || w === 3 || w === 5) {
    d += 1;
    rules.push("ADU");
  }
  rhCache.set(y, { eday: d, rules });
  return { eday: d, rules: [...rules] };
}

/** SPEC 2.5. Any value outside the six legal lengths is a bug. */
export function yearLength(y: number): YearLength {
  const n = roshHashanah(y + 1).eday - roshHashanah(y).eday;
  if (n !== 353 && n !== 354 && n !== 355 && n !== 383 && n !== 384 && n !== 385) {
    throw new Error(`year ${y} has illegal length ${n}`);
  }
  return n;
}

export function yearType(y: number): YearType {
  const base = yearLength(y) - (isLeap(y) ? 30 : 0);
  return base === 353 ? "chaser" : base === 354 ? "kesidran" : "shalem";
}

/** Order of months within year y: Tishrei … Adar, (Adar II), Nisan … Elul (SPEC 1.3). */
export function monthOrder(y: number): Month[] {
  return isLeap(y) ? [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
}

/** SPEC 2.5 table. */
export function monthLength(y: number, m: number): 29 | 30 {
  requireInt(y, "year", 1);
  if (!Number.isInteger(m) || m < 1 || m > 13 || (m === 13 && !isLeap(y))) {
    throw new RangeError(`month ${m} does not exist in year ${y}`);
  }
  switch (m) {
    case 8:
      return yearType(y) === "shalem" ? 30 : 29;
    case 9:
      return yearType(y) === "chaser" ? 29 : 30;
    case 12:
      return isLeap(y) ? 30 : 29;
    case 2:
    case 4:
    case 6:
    case 10:
    case 13:
      return 29;
    default:
      return 30;
  }
}

/** SPEC 2.6. Throws RangeError for a date that does not exist. */
export function hebrewToEday(y: number, m: number, d: number): number {
  requireInt(y, "year", 1);
  const len = monthLength(y, m);
  if (!Number.isInteger(d) || d < 1 || d > len) throw new RangeError(`day ${d} does not exist in month ${m} of year ${y}`);
  let e = roshHashanah(y).eday;
  for (const mm of monthOrder(y)) {
    if (mm === m) return e + d - 1;
    e += monthLength(y, mm);
  }
  throw new RangeError(`month ${m} does not exist in year ${y}`);
}

/** SPEC 2.6, inverse. eday ≥ 1 (1 Tishrei of year 1). */
export function edayToHebrew(e: number): { y: number; m: Month; d: number } {
  requireInt(e, "eday", 1);
  // Estimate with the mean year (235 months per 19 years), then step to the exact year.
  let y = Math.max(1, div(e * 19 * DAY, 235 * MONTH) + 1);
  while (y > 1 && roshHashanah(y).eday > e) y--;
  while (roshHashanah(y + 1).eday <= e) y++;
  let r = e - roshHashanah(y).eday;
  for (const m of monthOrder(y)) {
    const len = monthLength(y, m);
    if (r < len) return { y, m, d: r + 1 };
    r -= len;
  }
  throw new Error(`unreachable: eday ${e}`);
}

export type YearStructure = {
  year: number;
  leap: boolean;
  length: YearLength;
  type: YearType;
  roshHashanah: { eday: number; rules: Dechiyah[] };
  /** In the order of the year, with k = months since Tishrei, the first day and the molad. */
  months: { m: Month; k: number; firstEday: number; length: 29 | 30; molad: number }[];
};

export function yearStructure(y: number): YearStructure {
  const rh = roshHashanah(y);
  let e = rh.eday;
  const months = monthOrder(y).map((m, k) => {
    const length = monthLength(y, m);
    const row = { m, k, firstEday: e, length, molad: molad(y, k) };
    e += length;
    return row;
  });
  return { year: y, leap: isLeap(y), length: yearLength(y), type: yearType(y), roshHashanah: rh, months };
}
