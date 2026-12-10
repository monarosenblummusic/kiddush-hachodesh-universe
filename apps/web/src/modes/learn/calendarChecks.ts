/**
 * The checks of Lessons 4–10 (Phase 4; STORYBOARDS 3): the fixed calendar's gates, the keviyot, the jar, the
 * tekufot and Birkat HaChamah from packages/calendar (integers), and the Sun's year from packages/ephemeris.
 * The panels of those lessons draw from the same functions, so a panel cannot say what a check does not hold.
 */
import {
  ADA_YEAR_REGAIM,
  DAY,
  DEG,
  HOUR,
  MONTH,
  REGAIM_PER_CHELEK,
  SHMUEL_QUARTER,
  SHMUEL_YEAR,
  birkatHachamah,
  div,
  hebrewToEday,
  isLeap,
  mod,
  molad,
  roshHashanah,
  talUmatarStart,
  tekufaShmuel,
  visibility,
  yearLength,
  type Quarter,
} from "@khu/calendar";
import { JERUSALEM, dayLengthHours, equinox, perihelion, sunNoon } from "@khu/ephemeris";
import { calendarLab } from "@khu/physics";
import { civilFromJd, formatMoladSign, jdFromChalakim, jdFromCivil, jdnFromEday } from "@khu/time";
import { worldCalendar } from "../../world/calendarHere.ts";
import { ribbonFacts } from "../../world/calendarRibbon.ts";
import type { MoonName } from "@khu/sky";
import { REF_STARS, declinationOfDateDeg, starPosition, starStateFromRow } from "@khu/sky";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const num = (x: Scalar, name: string): number => {
  if (typeof x !== "number") throw new Error(`${name} must be a number`);
  return x;
};
const str = (x: Scalar, name: string): string => {
  if (typeof x !== "string") throw new Error(`${name} must be text`);
  return x;
};
const p2 = (n: number) => String(n).padStart(2, "0");
/** "2026-09-12": the civil date (Gregorian from 1582) of a Julian Day Number. */
export const civilOfJdn = (jdn: number) => {
  const c = civilFromJd(jdn);
  return `${c.year}-${p2(c.month)}-${p2(c.day)}`;
};
const jdOfIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return jdFromCivil({ year: y, month: m, day: d });
};

/* ---------- the sky's year and month ---------- */

/**
 * The mean tropical year in days at a Gregorian year (Laskar 1986, as Meeus, Astronomical Algorithms, gives it:
 * 365.2421896698 − 6.15359e-6 T − 7.29e-10 T² + 2.64e-10 T³, T in Julian centuries from J2000). 365 d 5 h 48¾ min.
 */
export function tropicalYear(year: number): number {
  const T = (year - 2000) / 100;
  return 365.2421896698 - 6.15359e-6 * T - 7.29e-10 * T * T + 2.64e-10 * T * T * T;
}
/** The mean synodic month, days (Meeus, Astronomical Algorithms ch. 49; SPEC-SKY CYC-01 gives 29.530589). */
export const SYNODIC_MONTH = 29.530588853;
/** The calendar's years in days: Shmuel's (9:1), Rav Ada's (10:1), the Gregorian civil year. */
export const YEAR_DAYS: Readonly<Record<string, number>> = {
  shmuel: SHMUEL_YEAR / DAY,
  ada: ADA_YEAR_REGAIM / REGAIM_PER_CHELEK / DAY,
  civil: 365.2425,
};
const yearOf = (system: string) => {
  const y = YEAR_DAYS[system];
  if (y === undefined) throw new Error(`no year called ${system}`);
  return y;
};

/** Regaim as days-hours-chalakim-regaim: "365-5-997-48". */
function dhpr(regaim: number): string {
  const r = mod(regaim, REGAIM_PER_CHELEK);
  const c = div(regaim, REGAIM_PER_CHELEK);
  return `${div(c, DAY)}-${div(mod(c, DAY), HOUR)}-${mod(c, HOUR)}-${r}`;
}
/** Chalakim as days-hours-chalakim: "354-8-876". */
const dhp = (c: number) => `${div(c, DAY)}-${div(mod(c, DAY), HOUR)}-${mod(c, HOUR)}`;

/* ---------- the gates of Rosh Hashanah (7:1–6) ---------- */

export type Gate = "ZAKEN" | "GATRAD" | "BETUTAKPAT" | "ADU";
export const GATES: readonly Gate[] = ["ADU", "ZAKEN", "GATRAD", "BETUTAKPAT"];

/** The eday of 1 Tishrei of year y with one gate taken out ("NONE": all four, as packages/calendar). */
export function roshHashanahWithout(y: number, without: Gate | "NONE"): number {
  const t = molad(y, 0);
  let d = div(t, DAY);
  const p = mod(t, DAY);
  const wd = mod(d, 7);
  if (p >= 18 * HOUR) {
    if (without !== "ZAKEN") d += 1;
  } else if (wd === 2 && p >= 9 * HOUR + 204 && !isLeap(y)) {
    if (without !== "GATRAD") d += 1;
  } else if (wd === 1 && p >= 15 * HOUR + 589 && isLeap(y - 1)) {
    if (without !== "BETUTAKPAT") d += 1;
  }
  const w = mod(d, 7);
  if (without !== "ADU" && (w === 0 || w === 3 || w === 5)) d += 1;
  return d;
}

/** Day of the week of an eday: 1 Sunday … 7 Shabbat. */
export const weekdayOf = (eday: number) => mod(eday, 7) + 1;

/** Years y0…y1 with one gate removed: how many of each length, and where Yom Kippur and Hoshana Rabbah land. */
export function withoutGate(gate: Gate | "NONE", y0: number, y1: number) {
  const lengths: Record<number, number> = {};
  let ykFriday = 0;
  let ykSunday = 0;
  let hoshanaShabbat = 0;
  for (let y = y0; y <= y1; y++) {
    const rh = roshHashanahWithout(y, gate);
    const len = roshHashanahWithout(y + 1, gate) - rh;
    lengths[len] = (lengths[len] ?? 0) + 1;
    const yk = weekdayOf(rh + 9);
    if (yk === 6) ykFriday++;
    if (yk === 1) ykSunday++;
    if (weekdayOf(rh + 20) === 7) hoshanaShabbat++;
  }
  return { lengths, y356: lengths[356] ?? 0, y382: lengths[382] ?? 0, y352: lengths[352] ?? 0, ykFriday, ykSunday, hoshanaShabbat };
}

/* ---------- the shape of a year (8:5–10) ---------- */

export type YearShape = { length: number; leap: boolean; kind: "chaser" | "kesidran" | "shalem"; cheshvan: number; kislev: number };
/** A year's length, and how Cheshvan and Kislev fit it: chaser 29 + 29, kesidran 29 + 30, shalem 30 + 30. */
export function yearShape(y: number): YearShape {
  const length = yearLength(y);
  const extra = length - (isLeap(y) ? 383 : 353);
  const kind = (["chaser", "kesidran", "shalem"] as const)[extra]!;
  return { length, leap: isLeap(y), kind, cheshvan: extra === 2 ? 30 : 29, kislev: extra === 0 ? 29 : 30 };
}
const WEEKDAY_LETTERS = "אבגדהוז";
/** The keviyah's siman: Rosh Hashanah's weekday, ח/כ/ש for the year's shape, Pesach's weekday (Tur OC 428). */
export function keviyah(y: number): string {
  const rh = weekdayOf(roshHashanah(y).eday);
  const pesach = weekdayOf(hebrewToEday(y, 1, 15));
  return WEEKDAY_LETTERS[rh - 1]! + { chaser: "ח", kesidran: "כ", shalem: "ש" }[yearShape(y).kind] + WEEKDAY_LETTERS[pesach - 1]!;
}

/* ---------- the pole's circle (Lesson 10, bridge 2a) ---------- */

/** Where a star the vectors name points in year y (J2000 ecliptic, unit), from its row as the vectors read it. */
export function refStarDirection(name: string, y: number): [number, number, number] {
  const row = REF_STARS[name];
  if (!row) throw new Error(`no reference star ${name}`);
  const s = starStateFromRow(row);
  const p = starPosition(s.r0, s.v, 2000, y);
  const r = Math.hypot(p[0], p[1], p[2]);
  return [p[0] / r, p[1] / r, p[2] / r];
}
/** A star's declination on the mean equator of year y (SPEC-SKY 7). */
export const starDeclinationOf = (name: string, y: number): number => declinationOfDateDeg(refStarDirection(name, y), y);
export function poleNearest(name: string, y0: number, y1: number, step: number): { year: number; polarDistance: number; declination: number } {
  let best = { year: y0, declination: -90 };
  for (let y = y0; y <= y1; y += step) {
    const d = starDeclinationOf(name, y);
    if (d > best.declination) best = { year: y, declination: d };
  }
  return { ...best, polarDistance: 90 - best.declination };
}

/* ---------- the jar (Lesson 7) ---------- */

/** Pour 7/19 of a month a year into a jar that holds `start`/19; when it holds a month, pour it out: a leap year. */
export function jarYears(start: number): { leaps: number[]; level: number[] } {
  const leaps: number[] = [];
  const level: number[] = [];
  let j = start;
  for (let y = 1; y <= 19; y++) {
    j += 7;
    if (j >= 19) {
      j -= 19;
      leaps.push(y);
    }
    level.push(j);
  }
  return { leaps, level };
}

/** Pesach's first day (15 Nisan) as a civil date, for a Hebrew year. */
export const pesachCivil = (y: number) => civilOfJdn(jdnFromEday(hebrewToEday(y, 1, 15)));

/** Days from the March equinox of the same civil year to Pesach of Hebrew year y. */
export function pesachDayOfYear(y: number): number {
  const jdn = jdnFromEday(hebrewToEday(y, 1, 15));
  return jdn + 0.5 - equinox(civilFromJd(jdn).year, "march");
}

/** Shmuel's tekufat Nisan minus the March equinox of the same spring, days. */
export function shmuelAfterEquinox(year: number): number {
  return jdFromChalakim(tekufaShmuel(year + 3760, 2)) - equinox(year, "march");
}

/**
 * Lesson 5's tilt Model (P4-A4): for an Earth tilted `tiltDeg`, Jerusalem's noon Sun at midwinter and midsummer
 * (geometric, 90° − latitude ∓ tilt) and the day's length there (sunrise to sunset of the Sun's centre, no air).
 */
export function tiltModel(tiltDeg: number, latDeg = JERUSALEM.lat) {
  const r = Math.PI / 180;
  const noon = (dec: number) => {
    const a = 90 - latDeg + dec;
    return a > 90 ? 180 - a : a;
  };
  const day = (dec: number) => {
    const x = -Math.tan(latDeg * r) * Math.tan(dec * r);
    return x <= -1 ? 24 : x >= 1 ? 0 : (2 * Math.acos(x)) / r / 15;
  };
  return { noonWinter: noon(-tiltDeg), noonSummer: noon(tiltDeg), dayWinter: day(-tiltDeg), daySummer: day(tiltDeg) };
}

export const CALENDAR_CHECKS: Record<string, Fn> = {
  /** Lesson 10 beat 6 (Phase 4b): the calendar ribbon round the orbit, one machzor (world/calendarRibbon.ts). */
  "calendar.orbitRibbon": () => ribbonFacts(),
  "physics.tiltModel": (tilt) => tiltModel(num(tilt, "tilt")),
  /* ---------- Lesson 4 ---------- */
  /** The Rambam's first longitude (orech rishon) for the evening that begins (y, m, d), degrees. */
  "calendar.firstLongitude": (y, m, d) => {
    const r = visibility(num(y, "y"), num(m, "m"), num(d, "d"));
    if (r.long1 === undefined) throw new Error("no first longitude that evening");
    return r.long1 / DEG;
  },

  /* ---------- Lesson 5 ---------- */
  "ephemeris.noonAltitude": (iso) => sunNoon(jdOfIso(str(iso, "date")), JERUSALEM).altDeg,
  "ephemeris.dayLength": (iso) => dayLengthHours(jdOfIso(str(iso, "date")), JERUSALEM),
  "ephemeris.perihelion": (year) => civilOfJdn(Math.floor(perihelion(num(year, "year")) + 0.5)),
  "ephemeris.tropicalYear": (year) => tropicalYear(num(year, "year")),
  /** How much longer than the sky's year a calendar year is, minutes. */
  "ephemeris.yearMinutesOver": (system, year) => (yearOf(str(system, "system")) - tropicalYear(num(year, "year"))) * 1440,
  /** Years for that excess to make a whole day. */
  "ephemeris.yearsPerDay": (system, year) => 1 / (yearOf(str(system, "system")) - tropicalYear(num(year, "year"))),
  "calendar.yearSign": (system) => {
    const s = str(system, "system");
    if (s === "shmuel") return dhpr(SHMUEL_YEAR * REGAIM_PER_CHELEK);
    if (s === "ada") return dhpr(ADA_YEAR_REGAIM);
    throw new Error(`no year called ${s}`);
  },
  "calendar.tekufahStep": () => dhp(SHMUEL_QUARTER),
  /** Tekufat Shmuel as weekday-hours-chalakim: "5-6-0" (q: 0 Tishrei, 1 Tevet, 2 Nisan, 3 Tammuz). */
  "calendar.tekufah": (y, q) => formatMoladSign(tekufaShmuel(num(y, "y"), num(q, "q") as Quarter)),
  /** Shmuel's tekufah of year y, quarter q, as a civil date in Jerusalem (YYYY-MM-DD, proleptic Gregorian). */
  "calendar.tekufahCivil": (y, q) => {
    const c = civilFromJd(jdFromChalakim(tekufaShmuel(num(y, "y"), num(q, "q") as Quarter)) + JERUSALEM.lon / 360);
    return `${c.year}-${String(c.month).padStart(2, "0")}-${String(Math.floor(c.day)).padStart(2, "0")}`;
  },

  /* ---------- Lesson 6 ---------- */
  "calendar.twelveMonths": () => dhp(12 * MONTH),
  "calendar.shmuelOverTwelve": () => dhp(SHMUEL_YEAR - 12 * MONTH),
  /** Years for twelve-month years to lap the seasons: the sky's year over its shortfall. */
  "ephemeris.seasonLapYears": (year) => {
    const Y = tropicalYear(num(year, "year"));
    return Y / (Y - 12 * SYNODIC_MONTH);
  },

  /* ---------- Lesson 7 ---------- */
  "calendar.jar": (start) => jarYears(num(start, "start")).leaps.join(","),
  /** What the jar holds after nineteen years, in nineteenths. */
  "calendar.jarEnd": (start) => jarYears(num(start, "start")).level[18],
  /** The leap years of a cycle by the calendar's own rule (isLeap), years 1…19 of cycle 300. */
  "calendar.leapYearsOfCycle": () => Array.from({ length: 19 }, (_, i) => i + 1).filter((k) => isLeap(299 * 19 + k)).join(","),
  "calendar.cycleMonths": () => 12 * 19 + 7,
  /** Nineteen years less 235 months, days-hours-chalakim-regaim. */
  "calendar.cycleLeftover": (system) => {
    const s = str(system, "system");
    const year = s === "ada" ? ADA_YEAR_REGAIM : s === "shmuel" ? SHMUEL_YEAR * REGAIM_PER_CHELEK : NaN;
    if (Number.isNaN(year)) throw new Error(`no year called ${s}`);
    return dhpr(19 * year - 235 * MONTH * REGAIM_PER_CHELEK);
  },
  /** 235 of the sky's months less 19 of its years, hours. */
  "ephemeris.cycleMinusSkyHours": (year) => (235 * SYNODIC_MONTH - 19 * tropicalYear(num(year, "year"))) * 24,
  /** The calendar lab's best cycles for the sky's year and month: their lengths in years. */
  "physics.earthCycleYears": () => calendarLab(tropicalYear(2026), SYNODIC_MONTH, 7).map((c) => c.years).join(","),
  /** What a cycle of that many years leaves over against the sky, hours (absolute). */
  "physics.earthCycleHours": (years) => {
    const c = calendarLab(tropicalYear(2026), SYNODIC_MONTH, 7).find((x) => x.years === num(years, "years"));
    if (!c) throw new Error("not one of the best cycles");
    return Math.abs(c.leftOverDays) * 24;
  },
  /** "A calendar anywhere" (world/calendarHere.ts): a world with a moon, its best cycles as months/years. */
  "physics.worldCycles": (world, moon) => {
    const m = worldCalendar(str(world, "world"), str(moon, "moon") as MoonName).month;
    if (!m) throw new Error("no month there");
    return m.cycles.map((c) => `${c.months}/${c.years}`).join(",");
  },
  /** A world's day and its days in a year (the Moon's day is our synodic month). */
  "physics.worldDay": (world) => {
    const c = worldCalendar(str(world, "world"), null);
    return { dayDays: c.dayDays, daysInYear: c.daysInYear };
  },
  "physics.worldDayCycles": (world) => {
    const c = worldCalendar(str(world, "world"), null).dayCycles;
    return { cycles: c.map((x) => `${x.months}/${x.years}`).join(","), has235in19: c.some((x) => x.months === 235 && x.years === 19) };
  },

  /* ---------- Lesson 8 ---------- */
  "calendar.roshHashanah": (y) => {
    const yy = num(y, "y");
    const rh = roshHashanah(yy);
    return { molad: formatMoladSign(molad(yy, 0)), rules: rh.rules.join(","), weekday: weekdayOf(rh.eday), civil: civilOfJdn(jdnFromEday(rh.eday)) };
  },
  "calendar.gateYears": (gate, y0, y1) => {
    const out: number[] = [];
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) if (roshHashanah(y).rules.includes(str(gate, "gate") as Gate)) out.push(y);
    return out.join(",");
  },
  "calendar.withoutGate": (gate, y0, y1) => withoutGate(str(gate, "gate") as Gate | "NONE", num(y0, "y0"), num(y1, "y1")),
  "calendar.yearLengths": (y0, y1) => {
    const s = new Set<number>();
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) s.add(yearLength(y));
    return [...s].sort((a, b) => a - b).join(",");
  },
  /** How many shapes of year (weekday of Rosh Hashanah, length) occur. */
  "calendar.keviyot": (y0, y1) => {
    const s = new Set<string>();
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) s.add(`${weekdayOf(roshHashanah(y).eday)}-${yearLength(y)}`);
    return s.size;
  },

  "calendar.keviyah": (y) => keviyah(num(y, "y")),
  "calendar.keviyotList": (y0, y1) => {
    const s = new Set<string>();
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) s.add(keviyah(y));
    return [...s].sort().join(",");
  },
  "calendar.yearShape": (y) => yearShape(num(y, "y")),

  /* ---------- Lesson 9 ---------- */
  /** Shmuel's year less 52 weeks, days-hours: "1-6". */
  "calendar.shmuelWeekShift": () => {
    const r = SHMUEL_YEAR - 52 * 7 * DAY;
    return `${div(r, DAY)}-${div(mod(r, DAY), HOUR)}`;
  },
  /** Days that n of Shmuel's years move the tekufah through the week: n × 1¼. */
  "calendar.shmuelCycleDays": (n) => (num(n, "n") * (SHMUEL_YEAR - 52 * 7 * DAY)) / DAY,
  "calendar.birkatYears": (y0, y1) => {
    const out: number[] = [];
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) if (birkatHachamah(y)) out.push(y);
    return out.join(",");
  },
  /** The Wednesday morning of the blessing, civil. */
  "calendar.birkatMorning": (y) => {
    const b = birkatHachamah(num(y, "y"));
    if (!b) throw new Error("no Birkat HaChamah that year");
    return civilOfJdn(jdnFromEday(b.eday));
  },
  "ephemeris.marchEquinox": (year) => civilOfJdn(Math.floor(equinox(num(year, "year"), "march") + 0.5)),
  "ephemeris.shmuelAfterEquinox": (year) => shmuelAfterEquinox(num(year, "year")),
  /** How much the gap grows in 128 years, days (averaged over three spans of 128). */
  "ephemeris.shmuelGapPer128": (year) => (shmuelAfterEquinox(num(year, "year") + 384) - shmuelAfterEquinox(num(year, "year"))) / 3,
  /** The evening of the first request for rain outside Israel, civil (SPEC 3.3). */
  "calendar.talUmatar": (y) => civilOfJdn(talUmatarStart(num(y, "y")).eveningJdn),

  /* ---------- Lesson 10 ---------- */
  /** 15 Nisan of Hebrew year y, civil (YYYY-MM-DD). */
  "calendar.pesachCivil": (y) => pesachCivil(num(y, "y")),
  "calendar.pesachRange": (y0, y1) => {
    let first = "99-99";
    let last = "00-00";
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) {
      const md = pesachCivil(y).slice(-5);
      if (md < first) first = md;
      if (md > last) last = md;
    }
    return { first, last };
  },
  /** How many days Pesach's civil date spreads over in years y0…y1 (the Hebrew ribbon's swing). */
  "calendar.pesachSpreadDays": (y0, y1) => {
    const off: number[] = [];
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) off.push(pesachDayOfYear(y));
    return Math.max(...off) - Math.min(...off);
  },
  /** Days from the March equinox to Pesach, least and most over years y0…y1. */
  "ephemeris.pesachAfterEquinox": (y0, y1) => {
    const off: number[] = [];
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) off.push(pesachDayOfYear(y));
    return { min: Math.min(...off), max: Math.max(...off) };
  },
  /**
   * Bridge 2a (P4-A1): a star (HYG id) nearest the sky's pole over years y0…y1 (SPEC-SKY 7, vectors PRE-11…13):
   * the year, its distance from the pole and its declination then (degrees).
   */
  "sky.poleNearest": (star, y0, y1, step) => poleNearest(str(star, "star"), num(y0, "y0"), num(y1, "y1"), num(step, "step")),
  /** The molad's month less the sky's mean synodic month, seconds. */
  "ephemeris.moladMonthOverSkySeconds": () => (MONTH / DAY - SYNODIC_MONTH) * 86400,
};
