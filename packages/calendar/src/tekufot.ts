/** Tekufot, chapters 9–10, and the dates derived from them (SPEC-RAMBAM section 3). */
import { div, mod, requireInt } from "./arith.ts";
import { DAY, HOUR, JDN_OF_EDAY_0 } from "./fixed.ts";

export const REGAIM_PER_CHELEK = 76;
/** 365 days 6 hours (9:1). */
export const SHMUEL_YEAR = 365 * DAY + 6 * HOUR;
/** 91 days 7½ hours. */
export const SHMUEL_QUARTER = 91 * DAY + 7 * HOUR + 540;
/** 365 days 5 hours 997 chalakim 48 regaim (10:1), in regaim. */
export const ADA_YEAR_REGAIM = (365 * DAY + 5 * HOUR + 997) * REGAIM_PER_CHELEK + 48;
/** 91 days 7 hours 519 chalakim 31 regaim, in regaim. Four make a year exactly. */
export const ADA_QUARTER_REGAIM = (91 * DAY + 7 * HOUR + 519) * REGAIM_PER_CHELEK + 31;

/** 0 = Tishrei (autumn, at the start of year y), 1 = Tevet, 2 = Nisan, 3 = Tammuz. */
export type Quarter = 0 | 1 | 2 | 3;

function checkQuarter(q: number): void {
  if (q !== 0 && q !== 1 && q !== 2 && q !== 3) throw new RangeError(`tekufah index must be 0–3, got ${q}`);
}

/** Tekufat Shmuel, in chalakim since eday 0 (SPEC 3.1). */
export function tekufaShmuel(y: number, q: Quarter): number {
  requireInt(y, "year", 1);
  checkQuarter(q);
  return 171 * DAY + (y - 1) * SHMUEL_YEAR + (q - 2) * SHMUEL_QUARTER;
}

/** Tekufat Rav Ada, in regaim since eday 0 (SPEC 3.2). Divide by 76 for chalakim only at the last step. */
export function tekufaAda(y: number, q: Quarter): number {
  requireInt(y, "year", 1);
  checkQuarter(q);
  return 178 * DAY * REGAIM_PER_CHELEK + (y - 1) * ADA_YEAR_REGAIM + (q - 2) * ADA_QUARTER_REGAIM;
}

/** Split a Rav Ada moment into chalakim and leftover regaim. */
export function splitRegaim(r: number): { chalakim: number; regaim: number } {
  return { chalakim: div(r, REGAIM_PER_CHELEK), regaim: mod(r, REGAIM_PER_CHELEK) };
}

/**
 * Birkat HaChamah (SPEC 3.3, Berachot 59b): when tekufat Nisan of Shmuel falls at the start of
 * Wednesday night, once in 28 years. The blessing is said that Wednesday morning, on the returned eday.
 */
export function birkatHachamah(y: number): { eday: number } | null {
  requireInt(y, "year", 1);
  if (mod(y - 1, 28) !== 0) return null;
  return { eday: div(tekufaShmuel(y, 2), DAY) };
}

/**
 * Tal u'matar outside Israel (SPEC 3.3, Taanit 10a): the 60th day of Tekufat Tishrei, counting the
 * tekufah's day as day 1. The first request is at Maariv on the evening that begins that day.
 */
export function talUmatarStart(y: number): { eday: number; eveningJdn: number } {
  const e = div(tekufaShmuel(y, 0), DAY);
  return { eday: e + 59, eveningJdn: e + 59 + JDN_OF_EDAY_0 - 1 };
}
