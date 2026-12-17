/**
 * Units B and C, the fixed calendar and the tekufot (RAMBAM-SECTION-PLAN 5.4; SPEC-RAMBAM 2–3), pure: a moment on
 * the week ring, a span as days-hours-parts, the place of a year in its cycle of 19, the year's molad and Rosh
 * Hashanah, and the year ring of the tekufot of Shmuel and Rav Ada. Every figure is read from packages/calendar;
 * this file only arranges it for the drawings and the checks. It imports nothing that draws, so the check runner
 * can carry it.
 */
import {
  DAY,
  HOUR,
  MONTH,
  REGAIM_PER_CHELEK,
  SHMUEL_YEAR,
  div,
  edayToHebrew,
  isLeap,
  mod,
  molad,
  monthOrder,
  roshHashanah,
  splitChalakim,
  tekufaAda,
  tekufaShmuel,
  yearLength,
  yearStructure,
  yearType,
  type Dechiyah,
  type Quarter,
  type YearType,
} from "@khu/calendar";
import type { TagItem } from "./logic.ts";

export const WEEK = 7 * DAY;
/** The last year the drawings reach: the tekufah ring reads the year after, and the calendar runs to 9999. */
export const CAL_MAX_YEAR = 9998;

/* ---------- spans and moments ---------- */

/** A span as days, hours, parts and (for Rav Ada's figures) moments, 76 to a part (10:1). */
export type Dhp = { d: number; h: number; p: number; r: number; regaim: boolean };

/** Split a span in parts, or with `regaim` a span in moments, into days, hours, parts and moments. */
export function dhpOf(x: number, regaim = false): Dhp {
  const r = regaim ? mod(x, REGAIM_PER_CHELEK) : 0;
  const c = regaim ? div(x, REGAIM_PER_CHELEK) : x;
  return { d: div(c, DAY), h: div(mod(c, DAY), HOUR), p: mod(c, HOUR), r, regaim };
}

/** "29-12-793"; with moments, "10-21-121-48" (the moments only when there are any). */
export const dhpSign = (x: Dhp) => `${x.d}-${x.h}-${x.p}${x.regaim && x.r !== 0 ? `-${x.r}` : ""}`;

/** A moment on the week ring: the Rambam's weekday (1 Sunday … 7 Shabbat), hours from the evening, parts. */
export type WeekPoint = { weekday: number; h: number; p: number; frac: number };

export function weekPoint(t: number): WeekPoint {
  const s = splitChalakim(t);
  return { weekday: s.weekday, h: s.hours, p: s.chalakim, frac: mod(t, WEEK) / WEEK };
}

/** "2-5-204": the sign the Rambam gives a molad (BaHaRaD, 6:8). */
export const pointSign = (w: Pick<WeekPoint, "weekday" | "h" | "p">) => `${w.weekday}-${w.h}-${w.p}`;

/* ---------- the cycle of 19 years ---------- */

/** Which cycle of 19 a year is in, and which year of it (6:10–11): year 4930 is the 9th of cycle 260 (9:7). */
export function cycleOf(y: number): { cycle: number; year: number } {
  return { cycle: div(y - 1, 19) + 1, year: mod(y - 1, 19) + 1 };
}

/** The leap years of a cycle, read from packages/calendar's rule (6:11). */
export const CYCLE_LEAPS: readonly number[] = Array.from({ length: 19 }, (_, i) => i + 1).filter((y) => isLeap(y));

/* ---------- Unit B: the year on the week ring ---------- */

export type CalView = {
  year: number;
  /** Months since Tishrei. */
  k: number;
  /** The month's number in the calendar's order (7 Tishrei … 6 Elul; 13 Adar II). */
  month: number;
  months: number;
  leap: boolean;
  moladT: number;
  molad: WeekPoint;
  /** The molad of Tishrei of `year`: the one the gates of Rosh Hashanah are worked from (R5 re-check N1). */
  tishrei: WeekPoint;
  /** True when the ring shows a beat's own example (6:7), which belongs to no year (R5 re-check N2). */
  example: boolean;
  /** The molad a month before, or null before the first molad (BaHaRaD). */
  prevT: number | null;
  prev: WeekPoint | null;
  cycle: { cycle: number; year: number };
  rh: { eday: number; rules: Dechiyah[]; weekday: number };
  length: number;
  type: YearType;
};

export function calView(year: number, k: number): CalView {
  const order = monthOrder(year);
  const kk = Math.max(0, Math.min(order.length - 1, k));
  const moladT = molad(year, kk);
  const prevT = year === 1 && kk === 0 ? null : moladT - MONTH;
  const rh = roshHashanah(year);
  return {
    year,
    k: kk,
    month: order[kk]!,
    months: order.length,
    leap: isLeap(year),
    moladT,
    molad: weekPoint(moladT),
    tishrei: weekPoint(molad(year, 0)),
    example: false,
    prevT,
    prev: prevT === null ? null : weekPoint(prevT),
    cycle: cycleOf(year),
    rh: { ...rh, weekday: mod(rh.eday, 7) + 1 },
    length: yearLength(year),
    type: yearType(year),
  };
}

/** A moment of the week by the Rambam's sign: weekday (1 Sunday … 7 Shabbat), hours from the evening, parts. */
export type WeekSign = { weekday: number; h: number; p: number };
/**
 * A beat's example on the week ring: the molad it starts from, and the month (calendar's order) of the molad a
 * month after it. His example of 6:7 starts from a molad of Nisan, so the month after is Iyar (2), the default.
 */
export type CalExample = WeekSign & { month?: number };

const signT = (w: WeekSign) => (w.weekday - 1) * DAY + w.h * HOUR + w.p;
/** The month after `m` in the order of a year with no Adar II (Nisan 1 … Adar 12). */
const nextMonth = (m: number, dk: number) => mod(m - 1 + dk, 12) + 1;

/**
 * His example of 6:7 on the week ring: a molad at `from` and the molad a month after it (R5 audit S9). The year,
 * cycle and gates stay those of `base`; only the ring's two points are his example's, and `example` says so.
 */
export function exampleView(from: CalExample, base: CalView): CalView {
  const prevT = signT(from);
  const moladT = prevT + MONTH;
  const month = from.month ?? 2;
  const order = monthOrder(base.year);
  const k = Math.max(0, order.indexOf(month as (typeof order)[number]));
  return { ...base, k, month, leap: false, example: true, moladT, molad: weekPoint(moladT), prevT, prev: weekPoint(prevT) };
}

/** Step a beat's example by `dk` months: each step is the month's remainder, as 6:6–7 says (R5 re-check N3). */
export function stepExample(from: CalExample, dk: number): CalExample {
  const t = mod(signT(from) + dk * MONTH, WEEK);
  const w = weekPoint(t);
  return { weekday: w.weekday, h: w.h, p: w.p, month: nextMonth(from.month ?? 2, dk) };
}

/** Step a (year, month) by `dk` months, across the years' ends. */
export function stepMonth(year: number, k: number, dk: number): { year: number; k: number } {
  let y = year;
  let kk = k + dk;
  while (kk < 0 && y > 1) {
    y -= 1;
    kk += monthOrder(y).length;
  }
  while (kk >= monthOrder(y).length && y < CAL_MAX_YEAR) {
    kk -= monthOrder(y).length;
    y += 1;
  }
  return { year: y, k: Math.max(0, Math.min(monthOrder(y).length - 1, kk)) };
}

/* ---------- Unit C: the year ring of the tekufot ---------- */

/** `years`: the year the calendar computes each quarter for (tekufaShmuel(year, q)); a card names it by that year. */
export type TekHand = { t: number[]; angles: number[]; signs: string[]; dates: { y: number; m: number; d: number }[]; years: number[] };
export type TekufahView = {
  year: number;
  /** Shmuel's tekufah of Nisan, in parts: the top of the ring. */
  t0: number;
  /** Nisan, Tammuz, Tishrei, Tevet from the year's Nisan. */
  shmuel: TekHand;
  ada: TekHand;
  /** The starts of the Hebrew months within the year from Shmuel's Nisan, in order. */
  months: { y: number; m: number; angle: number }[];
  /** Shmuel's Nisan less Rav Ada's, in parts (may carry a fraction of a part). */
  gapParts: number;
  /**
   * About two days before the earlier of the two (10:7), only in the years of the Rambam's own time
   * (TRUE_TEKUFAH_YEARS); null in any other year, since he said it of "these times" only (R5 audit B2).
   */
  trueAngle: number | null;
};

/**
 * The years in which the ring marks the true Sun's tekufah of 10:7: the five cycles about his example year 4930
 * (cycles 258 to 262), the Rambam's own time. He gives the two days "in these times" only (10:7).
 */
export const TRUE_TEKUFAH_YEARS = { from: 257 * 19 + 1, to: 262 * 19 } as const;
export const inTrueTekufahYears = (y: number) => y >= TRUE_TEKUFAH_YEARS.from && y <= TRUE_TEKUFAH_YEARS.to;

/** The four tekufot from Nisan of year y: Nisan and Tammuz of y, Tishrei and Tevet of y + 1. */
const QUARTERS: [number, Quarter][] = [
  [0, 2],
  [0, 3],
  [1, 0],
  [1, 1],
];
const angleOf = (t: number, t0: number) => mod(((t - t0) / SHMUEL_YEAR) * 360, 360);

export function tekufahView(y: number): TekufahView {
  const t0 = tekufaShmuel(y, 2);
  const sT = QUARTERS.map(([dy, q]) => tekufaShmuel(y + dy, q));
  const aR = QUARTERS.map(([dy, q]) => tekufaAda(y + dy, q));
  const aT = aR.map((r) => r / REGAIM_PER_CHELEK);
  const shmuel: TekHand = {
    t: sT,
    angles: sT.map((t) => angleOf(t, t0)),
    signs: sT.map((t) => pointSign(weekPoint(t))),
    dates: sT.map((t) => edayToHebrew(div(t, DAY))),
    years: QUARTERS.map(([dy]) => y + dy),
  };
  const ada: TekHand = {
    t: aT,
    angles: aT.map((t) => angleOf(t, t0)),
    signs: aR.map((r) => pointSign(weekPoint(div(r, REGAIM_PER_CHELEK)))),
    dates: aR.map((r) => edayToHebrew(div(r, REGAIM_PER_CHELEK * DAY))),
    years: QUARTERS.map(([dy]) => y + dy),
  };
  const months: TekufahView["months"] = [];
  for (const yy of [y, y + 1]) {
    for (const m of yearStructure(yy).months) {
      const t = m.firstEday * DAY;
      if (t >= t0 && t < t0 + SHMUEL_YEAR) months.push({ y: yy, m: m.m, angle: angleOf(t, t0) });
    }
  }
  const gapParts = t0 - aT[0]!;
  const trueAngle = inTrueTekufahYears(y) ? angleOf(Math.min(t0, aT[0]!) - 2 * DAY, t0) : null;
  return { year: y, t0, shmuel, ada, months, gapParts, trueAngle };
}

/* ---------- layers and tags ---------- */

export type CalLayers = { labels: boolean; steps: boolean };
export const DEFAULT_CAL_LAYERS: CalLayers = { labels: true, steps: true };
export type TekLayers = { labels: boolean; months: boolean; ada: boolean; trueTekufah: boolean };
export const DEFAULT_TEK_LAYERS: TekLayers = { labels: true, months: true, ada: true, trueTekufah: false };

/**
 * What Units B and C have on screen, with each item's tag. The rings place every molad and tekufah at exactly the
 * calendar's figure, so all of it is the Rambam's calculation; the ring's size is only a size.
 */
export function calItems(layers: CalLayers | TekLayers, unit: "b" | "c", year: number): TagItem[] {
  if (unit === "b") return [{ tag: "rambam", why: "calFigures" }];
  const l = layers as TekLayers;
  const items: TagItem[] = [{ tag: "rambam", why: "tekFigures" }];
  if (l.months) items.push({ tag: "rambam", why: "monthTicks" });
  // Drawn, and so listed, only in his own time (R5 audit B2).
  if (l.trueTekufah && inTrueTekufahYears(year)) items.push({ tag: "rambam", why: "trueTekufah" });
  return items;
}
