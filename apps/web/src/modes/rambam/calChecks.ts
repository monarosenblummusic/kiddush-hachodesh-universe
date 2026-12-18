/**
 * The checks of Units B and C, the fixed calendar and the tekufot (RAMBAM-SECTION-PLAN 6, phase R5): every figure
 * a beat states, read from packages/calendar. The vectors of SPEC-RAMBAM section 8 (I, A, M, S, R) are computed
 * here from their inputs only; the expected values stay in the beats' checks, and unitBC.test.ts holds each against
 * docs/reference/rambam-vectors.json and the spec's table. Spread into RAMBAM_SECTION_CHECKS (checks.ts).
 */
import {
  ADA_QUARTER_REGAIM,
  ADA_YEAR_REGAIM,
  DAY,
  HOUR,
  MONTH,
  REGAIM_PER_CHELEK,
  SHMUEL_QUARTER,
  SHMUEL_YEAR,
  div,
  edayToHebrew,
  hebrewToEday,
  isLeap,
  mod,
  molad,
  monthLength,
  roshHashanah,
  tekufaAda,
  tekufaShmuel,
  yearLength,
  yearType,
  type Quarter,
} from "@khu/calendar";
import { CYCLE_LEAPS, WEEK, cycleOf, dhpOf, dhpSign, pointSign, weekPoint } from "./calLogic.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const num = (x: Scalar, name: string): number => {
  if (typeof x !== "number" || !Number.isInteger(x)) throw new Error(`${name} must be a whole number`);
  return x;
};
const quarter = (q: Scalar): Quarter => {
  const n = num(q, "q");
  if (n !== 0 && n !== 1 && n !== 2 && n !== 3) throw new Error(`no tekufah ${n}`);
  return n;
};

/** A span as the beats show it: its sign and its parts. */
const span = (x: number, regaim = false) => {
  const s = dhpOf(x, regaim);
  return { sign: dhpSign(s), days: s.d, h: s.h, p: s.p, r: s.r, hours: div(regaim ? div(x, REGAIM_PER_CHELEK) : x, HOUR), parts: regaim ? div(x, REGAIM_PER_CHELEK) : x };
};
const moment = (t: number) => {
  const w = weekPoint(t);
  return { sign: pointSign(w), weekday: w.weekday, h: w.h, p: w.p, t };
};

/** 6:7: a molad given as weekday, hours from the evening and parts, with a month's remainder added. */
function addMonth(w: number, h: number, p: number) {
  const t = (w - 1) * DAY + h * HOUR + p;
  return { from: pointSign(weekPoint(t)), to: pointSign(weekPoint(t + mod(MONTH, WEEK))) };
}

/** Named spans of chapters 6, 9 and 10. Rav Ada's are in moments. */
const DURATIONS: Record<string, () => ReturnType<typeof span>> = {
  hour: () => span(HOUR),
  day: () => span(DAY),
  month: () => span(MONTH),
  monthWeeks: () => span(mod(MONTH, WEEK)),
  twelve: () => span(12 * MONTH),
  thirteen: () => span(13 * MONTH),
  regularWeeks: () => span(mod(12 * MONTH, WEEK)),
  leapWeeks: () => span(mod(13 * MONTH, WEEK)),
  cycle: () => span(235 * MONTH),
  cycleWeeks: () => span(mod(235 * MONTH, WEEK)),
  shmuelYear: () => span(SHMUEL_YEAR),
  shmuelOverTwelve: () => span(SHMUEL_YEAR - 12 * MONTH),
  shmuelCycleExcess: () => span(19 * SHMUEL_YEAR - 235 * MONTH),
  shmuelQuarter: () => span(SHMUEL_QUARTER),
  adaYear: () => span(ADA_YEAR_REGAIM, true),
  adaYearOverTwelve: () => span(ADA_YEAR_REGAIM - 12 * MONTH * REGAIM_PER_CHELEK, true),
  adaCycleExcess: () => span(19 * ADA_YEAR_REGAIM - 235 * MONTH * REGAIM_PER_CHELEK, true),
  adaQuarter: () => span(ADA_QUARTER_REGAIM, true),
  shmuelOverAda: () => span(SHMUEL_YEAR * REGAIM_PER_CHELEK - ADA_YEAR_REGAIM, true),
};

/** The inputs of the vectors of SPEC-RAMBAM 8.2 (A), 8.3 (M) and 8.4 (S, R); their results are computed. */
const A_YEARS: Record<string, number> = {
  A1: 1, A2: 2, A3: 3, A4: 2995, A5: 4280, A6: 4938, A7: 5745, A8: 5765,
  A9: 5766, A10: 5785, A11: 5786, A12: 5787, A13: 5788, A14: 5789, A15: 5790, A16: 6000,
};
const M_INPUTS: Record<string, [number, number]> = { M1: [5787, 0], M2: [5787, 2], M3: [5787, 7], M4: [5788, 6], M5: [1, 6] };
const S_INPUTS: Record<string, [number, Quarter]> = {
  S1: [1, 2], S2: [4930, 2], S3: [4930, 3], S4: [4931, 0], S5: [4931, 1], S6: [4931, 2],
  S7: [5769, 2], S8: [5797, 2], S9: [5787, 0], S10: [5788, 0], S11: [5787, 2],
};
const R_INPUTS: Record<string, [number, Quarter]> = { R1: [1, 2], R2: [4930, 2], R3: [5787, 0], R4: [5787, 2], R5: [5788, 2] };
/** The I vectors of SPEC-RAMBAM 8.1, each the span or molad it names. */
const I_VECTORS: Record<string, () => string> = {
  I1: () => DURATIONS.monthWeeks!().sign,
  I2: () => DURATIONS.twelve!().sign,
  I3: () => DURATIONS.thirteen!().sign,
  I4: () => DURATIONS.cycleWeeks!().sign,
  I5: () => DURATIONS.shmuelOverTwelve!().sign,
  I6: () => DURATIONS.shmuelCycleExcess!().sign,
  I7: () => DURATIONS.adaCycleExcess!().sign,
  I8: () => DURATIONS.adaYearOverTwelve!().sign,
  I9: () => addMonth(1, 17, 107).to,
};

function rhYear(y: number) {
  const rh = roshHashanah(y);
  const next = roshHashanah(y + 1);
  return {
    year: y,
    leap: isLeap(y),
    molad: pointSign(weekPoint(molad(y, 0))),
    rules: rh.rules.join(","),
    eday: rh.eday,
    weekday: mod(rh.eday, 7) + 1,
    nextWeekday: mod(next.eday, 7) + 1,
    length: yearLength(y),
    type: yearType(y),
    /** 8:7: the days between the two Rosh Hashanahs, counting neither. */
    gap: mod(next.eday - rh.eday - 1, 7),
  };
}

function fixedVector(id: string): Record<string, unknown> {
  if (I_VECTORS[id]) return { sign: I_VECTORS[id]!() };
  const a = A_YEARS[id];
  if (a !== undefined) {
    const r = rhYear(a);
    return { molad: r.molad, t: molad(a, 0), rules: r.rules, rhEday: r.eday, rhWeekday: r.weekday, length: r.length, leap: r.leap };
  }
  const m = M_INPUTS[id];
  if (m) return { molad: pointSign(weekPoint(molad(m[0], m[1]))), t: molad(m[0], m[1]) };
  const s = S_INPUTS[id];
  if (s) return { ...moment(tekufaShmuel(s[0], s[1])), eday: div(tekufaShmuel(s[0], s[1]), DAY) };
  const rr = R_INPUTS[id];
  if (rr) {
    const t = tekufaAda(rr[0], rr[1]);
    return { ...moment(div(t, REGAIM_PER_CHELEK)), t, r: mod(t, REGAIM_PER_CHELEK), eday: div(t, REGAIM_PER_CHELEK * DAY) };
  }
  throw new Error(`no vector ${id}`);
}

let memo: { weekdays: string; types: Record<string, { regular: string; leap: string }>; gaps: Record<string, number>; months: Record<string, string> } | null = null;
/** Scans of years 1–6000 for chapters 7 and 8, once. */
function scans() {
  if (memo) return memo;
  const wd = new Set<number>();
  const types: Record<string, { regular: Set<string>; leap: Set<string> }> = {};
  const gaps: Record<string, Set<number>> = {};
  const months: Record<string, Set<number>> = {};
  const MONTH_KEYS: Record<number, string> = { 7: "tishrei", 8: "cheshvan", 9: "kislev", 10: "tevet", 11: "shevat", 1: "nisan", 2: "iyar", 3: "sivan", 4: "tammuz", 5: "av", 6: "elul" };
  for (let y = 1; y <= 6000; y++) {
    const r = rhYear(y);
    wd.add(r.weekday);
    const k = String(r.weekday);
    types[k] ??= { regular: new Set(), leap: new Set() };
    types[k][r.leap ? "leap" : "regular"].add(r.type);
    (gaps[String(r.length)] ??= new Set()).add(r.gap);
    for (const [m, key] of Object.entries(MONTH_KEYS)) (months[key] ??= new Set()).add(monthLength(y, Number(m)));
    (months[r.leap ? "adarI" : "adar"] ??= new Set()).add(monthLength(y, 12));
    if (r.leap) (months.adarII ??= new Set()).add(monthLength(y, 13));
  }
  const list = (s: Set<string | number>) => [...s].sort((x, y) => (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)))).join(", ");
  memo = {
    weekdays: list(wd),
    types: Object.fromEntries(Object.entries(types).map(([k, v]) => [k, { regular: list(v.regular), leap: list(v.leap) }])),
    gaps: Object.fromEntries(Object.entries(gaps).map(([k, v]) => [k, v.size === 1 ? [...v][0]! : -1])),
    months: Object.fromEntries(Object.entries(months).map(([k, v]) => [k, list(v)])),
  };
  return memo;
}

/** The hours (from the evening or the morning, so mod 12) at which a tekufah of Shmuel can fall: 9:4. */
function tekufahHours(q: Quarter): number[] {
  const out = new Set<number>();
  for (let y = 1; y <= 56; y++) {
    const w = weekPoint(tekufaShmuel(y, q));
    out.add(mod(w.h + w.p / HOUR, 12));
  }
  return [...out].sort((a, b) => a - b);
}

/** 9:4: the weekday rule. Whole years since the creation, less 28s; a day and six hours for each; add three. */
function weekdayRule(y: number) {
  const rem = mod(y - 1, 28);
  const t = rem * (DAY + 6 * HOUR) + 3 * DAY;
  return { rem, sign: pointSign(weekPoint(t)) };
}

/**
 * 9:6–7: the day of the month of Shmuel's tekufah of Nisan, by his method. "If the year is a leap year, count from
 * Adar II" is read as applying when the thirties cast out have not yet taken in that year's added month: in years
 * 3, 8, 11 and 19 of the cycle the remainder is large (29, 24, 27, 25) and the tekufah falls in Adar II. In years
 * 6, 14 and 17 the thirties have already cast out the added month (remainders 2, 0, 3) and the count runs from
 * Nisan, as in an ordinary year; counted from Adar II there it lands a whole month early. With this reading the
 * days added are never more than three over 4800–5100, as 9:8 says (R5 audit S1; HALACHIC-REVIEW-R5 point 4).
 */
function dayRule(y: number) {
  const cy = cycleOf(y).year;
  const done = cy - 1;
  const days = done * 11;
  const total = days + 7;
  const rem = mod(total, 30);
  const leapsBefore = CYCLE_LEAPS.filter((l) => l < cy).length;
  const fromAdarII = isLeap(y) && div(total, 30) <= leapsBefore;
  const start = hebrewToEday(y, fromAdarII ? 13 : 1, 1);
  const tek = div(tekufaShmuel(y, 2), DAY);
  const reached = start + rem - 1;
  const added = mod(mod(tek, 7) - mod(reached, 7), 7);
  const landed = edayToHebrew(reached + added);
  return { done, days, total, rem, start: fromAdarII ? "adarII" : "nisan", added, day: landed.d, month: landed.m, agrees: reached + added === tek };
}

export const CAL_SECTION_CHECKS: Record<string, Fn> = {
  /** SPEC-RAMBAM 8.1–8.4: a vector by its id, computed from its inputs. */
  "calendar.fixedVector": (id) => fixedVector(String(id)),
  /** A named span of chapters 6, 9 and 10, with its sign "days-hours-parts[-moments]". */
  "calendar.duration": (name) => {
    const f = DURATIONS[String(name)];
    if (!f) throw new Error(`no span ${String(name)}`);
    return f();
  },
  /** 10:1: moments in a part. */
  "calendar.regaimPerPart": () => REGAIM_PER_CHELEK,
  /** 6:6–7: a molad plus a month's remainder. */
  "calendar.moladAddMonth": (w, h, p) => addMonth(num(w, "weekday"), num(h, "hours"), num(p, "parts")),
  /** 6:14–15: the molad of the k-th month from Tishrei of year y. */
  "calendar.moladOfYear": (y, k) => pointSign(weekPoint(molad(num(y, "y"), num(k, "k")))),
  /** 6:11: the leap years of the cycle. */
  "calendar.cycleLeaps": () => CYCLE_LEAPS.join(", "),
  /** 6:10: the months of a cycle. */
  "calendar.cycleMonthsCount": () => CYCLE_LEAPS.length * 13 + (19 - CYCLE_LEAPS.length) * 12,
  /** 7:1–8, 8:7: a year's molad, gates, Rosh Hashanah, length, kind and the gap to the next Rosh Hashanah. */
  "calendar.rhYear": (y) => rhYear(num(y, "y")),
  /** 7:1: the weekdays Rosh Hashanah falls on, years 1–6000. */
  "calendar.rhWeekdays": () => scans().weekdays,
  /** 8:10: for each weekday of Rosh Hashanah, the kinds of year found, regular and leap, years 1–6000. */
  "calendar.typesByWeekday": () => scans().types,
  /** 8:7–8: for each length of year, the gap between its Rosh Hashanah and the next (−1 if it varied). */
  "calendar.gapsByLength": () => scans().gaps,
  /** 8:5–6: each month's lengths over years 1–6000: "30", "29", or "29, 30" for Cheshvan and Kislev. */
  "calendar.fixedMonths": () => scans().months,
  /** 9:3–7, 10:3–5: a tekufah of `system` (shmuel, ada) for year y and quarter q, with its Hebrew date. */
  "calendar.tekufahAt": (system, y, q) => {
    const yy = num(y, "y");
    const qq = quarter(q);
    const sys = String(system);
    if (sys !== "shmuel" && sys !== "ada") throw new Error(`${sys} is not shmuel or ada`);
    const t = sys === "shmuel" ? tekufaShmuel(yy, qq) : div(tekufaAda(yy, qq), REGAIM_PER_CHELEK);
    const h = edayToHebrew(div(t, DAY));
    return { ...moment(t), d: h.d, m: h.m, y: h.y };
  },
  /** 9:4: the hours, mod 12, at which Shmuel's tekufah of quarter q can fall. */
  "calendar.tekufahHours": (q) => tekufahHours(quarter(q)),
  /** 9:4: after how many years Shmuel's tekufah of Nisan returns to the same weekday and hour. */
  "calendar.tekufahRepeat": () => {
    for (let n = 1; n <= 100; n++) if (mod(n * SHMUEL_YEAR, WEEK) === 0) return n;
    return -1;
  },
  /** 9:4–5: the weekday rule for year y. */
  "calendar.tekufahWeekdayRule": (y) => weekdayRule(num(y, "y")),
  /** 9:6–7: the day-of-month rule for year y, and whether it lands on the calendar's day. */
  "calendar.tekufahDayRule": (y) => dayRule(num(y, "y")),
  /** 9:3, 10:3: how long before the molad of Nisan of year 1 the first tekufah of Nisan was. */
  "calendar.firstTekufahBefore": (system) => {
    const sys = String(system);
    if (sys === "shmuel") return dhpSign(dhpOf(molad(1, 6) - tekufaShmuel(1, 2)));
    if (sys === "ada") return dhpSign(dhpOf(molad(1, 6) * REGAIM_PER_CHELEK - tekufaAda(1, 2), true));
    throw new Error(`${sys} is not shmuel or ada`);
  },
  /** 10:3: in the first year of any cycle, Rav Ada's tekufah of Nisan before the molad of Nisan. */
  "calendar.adaFirstYearGap": (y) => {
    const yy = num(y, "y");
    if (cycleOf(yy).year !== 1) throw new Error(`${yy} is not the first year of a cycle`);
    return dhpSign(dhpOf(molad(yy, 6) * REGAIM_PER_CHELEK - tekufaAda(yy, 2), true));
  },
  /** 10:6–7: Shmuel's tekufah of Nisan against Rav Ada's for year y: which is earlier, by how much. */
  "calendar.tekufahGap": (y) => {
    const yy = num(y, "y");
    const g = tekufaShmuel(yy, 2) * REGAIM_PER_CHELEK - tekufaAda(yy, 2);
    return { earlier: g > 0 ? "ada" : g < 0 ? "shmuel" : "none", days: g / REGAIM_PER_CHELEK / DAY, sign: dhpSign(dhpOf(Math.abs(g), true)) };
  },
};
