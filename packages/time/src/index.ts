/**
 * packages/time — Julian Dates, civil calendars, calendar time in chalakim,
 * and Hebrew numerals. Pure functions, no dependencies (ARCHITECTURE 3, 7.1).
 */

export const J2000 = 2451545.0;
export const CHALAKIM_PER_HOUR = 1080;
export const CHALAKIM_PER_DAY = 25920;
/** Jerusalem's longitude, east positive. Calendar time is Jerusalem mean solar time (ARCHITECTURE 3). */
export const JER_LON_DEG = 35.2354;
/** JDN = eday + JDN_OF_EDAY_0 (SPEC-RAMBAM 1.2). */
export const JDN_OF_EDAY_0 = 347997;
/** Local (Jerusalem mean time) JD of t = 0: 6:00 pm on the evening before JDN 347997. */
const JD_LOCAL_OF_T0 = 347996.25;
/** First JDN of the Gregorian calendar: 15 October 1582. */
const GREGORIAN_START_JDN = 2299161;

export type Calendar = "gregorian" | "julian";
export type CalendarChoice = Calendar | "auto";

/** A civil date. `year` is astronomical: 0 = 1 BCE, −1 = 2 BCE. */
export type CivilDate = {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
};

export type CivilDateTime = Required<CivilDate> & { calendar: Calendar };

const fdiv = (a: number, b: number) => Math.floor(a / b);

function assertInt(n: number, what: string): void {
  if (!Number.isInteger(n)) throw new RangeError(`${what} must be an integer, got ${n}`);
}

/** Julian Day Number of a civil date (noon of that day). */
export function jdnFromCivil(c: CivilDate, calendar: CalendarChoice = "auto"): number {
  const { year, month, day } = c;
  assertInt(year, "year");
  assertInt(month, "month");
  assertInt(day, "day");
  if (month < 1 || month > 12 || day < 1 || day > 31) throw new RangeError(`invalid date ${year}-${month}-${day}`);
  const a = fdiv(14 - month, 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const base = day + fdiv(153 * m + 2, 5) + 365 * y + fdiv(y, 4);
  const greg = base + -fdiv(y, 100) + fdiv(y, 400) - 32045;
  const jul = base - 32083;
  if (calendar === "gregorian") return greg;
  if (calendar === "julian") return jul;
  if (greg >= GREGORIAN_START_JDN) return greg;
  if (jul < GREGORIAN_START_JDN) return jul;
  throw new RangeError(`${year}-${month}-${day} does not exist: the Gregorian calendar starts on 1582-10-15`);
}

/** Civil date of a Julian Day Number (the calendar day containing that noon). */
export function civilFromJdn(jdn: number, calendar: CalendarChoice = "auto"): CivilDateTime {
  assertInt(jdn, "jdn");
  const cal: Calendar = calendar === "auto" ? (jdn >= GREGORIAN_START_JDN ? "gregorian" : "julian") : calendar;
  let b: number;
  let c: number;
  if (cal === "gregorian") {
    const a = jdn + 32044;
    b = fdiv(4 * a + 3, 146097);
    c = a - fdiv(146097 * b, 4);
  } else {
    b = 0;
    c = jdn + 32082;
  }
  const d = fdiv(4 * c + 3, 1461);
  const e = c - fdiv(1461 * d, 4);
  const m = fdiv(5 * e + 2, 153);
  return {
    year: 100 * b + d - 4800 + fdiv(m, 10),
    month: m + 3 - 12 * fdiv(m, 10),
    day: e - fdiv(153 * m + 2, 5) + 1,
    hour: 0,
    minute: 0,
    second: 0,
    calendar: cal,
  };
}

/** Julian Date (UT) of a civil date and time (UT). */
export function jdFromCivil(c: CivilDate, calendar: CalendarChoice = "auto"): number {
  const jdn = jdnFromCivil(c, calendar);
  const dayFraction = ((c.hour ?? 0) - 12) / 24 + (c.minute ?? 0) / 1440 + (c.second ?? 0) / 86400;
  return jdn + dayFraction;
}

/** Civil date and time (UT) of a Julian Date. "auto" uses the Gregorian calendar from 15 Oct 1582. */
export function civilFromJd(jd: number, calendar: CalendarChoice = "auto"): CivilDateTime {
  const shifted = jd + 0.5;
  let jdn = Math.floor(shifted);
  let ms = Math.round((shifted - jdn) * 86_400_000);
  if (ms >= 86_400_000) {
    jdn += 1;
    ms -= 86_400_000;
  }
  const date = civilFromJdn(jdn, calendar);
  const hour = Math.floor(ms / 3_600_000);
  const minute = Math.floor((ms % 3_600_000) / 60_000);
  const second = (ms % 60_000) / 1000;
  return { ...date, hour, minute, second };
}

const JD_UNIX_EPOCH = 2440587.5;
export function jdFromDate(d: Date): number {
  return d.getTime() / 86_400_000 + JD_UNIX_EPOCH;
}
export function dateFromJd(jd: number): Date {
  return new Date(Math.round((jd - JD_UNIX_EPOCH) * 86_400_000));
}

const pad = (n: number, w: number) => (n < 0 ? "-" + String(-n).padStart(w, "0") : String(n).padStart(w, "0"));

/** "2026-12-08", or "0333-01-27 (Julian)" for Julian-calendar dates. */
export function formatCivilDate(c: CivilDateTime): string {
  const s = `${pad(c.year, 4)}-${pad(c.month, 2)}-${pad(c.day, 2)}`;
  return c.calendar === "julian" ? `${s} (Julian)` : s;
}

/* ---------- calendar time ---------- */

/** JD (UT) of calendar moment t, in chalakim since the night of eday 0 (ARCHITECTURE 3). */
export function jdFromChalakim(t: number): number {
  return JD_LOCAL_OF_T0 + t / CHALAKIM_PER_DAY - JER_LON_DEG / 360;
}

/** Calendar moment of a JD (UT), in chalakim. Not rounded. */
export function chalakimFromJd(jd: number): number {
  return (jd + JER_LON_DEG / 360 - JD_LOCAL_OF_T0) * CHALAKIM_PER_DAY;
}

/** The Hebrew day (eday) a JD (UT) falls in, with nightfall at a nominal 6:00 pm Jerusalem mean time. */
export function edayFromJd(jd: number): number {
  return Math.floor(chalakimFromJd(jd) / CHALAKIM_PER_DAY);
}

/** JDN of the civil day on which the daytime of Hebrew day `eday` falls. */
export function jdnFromEday(eday: number): number {
  return eday + JDN_OF_EDAY_0;
}

export type MoladParts = { weekday: number; hours: number; chalakim: number };

/** Split a calendar moment into the Rambam's weekday (1 = Sunday … 7 = Shabbat), hours and chalakim. */
export function moladParts(t: number): MoladParts {
  assertInt(t, "t");
  if (t < 0) throw new RangeError(`t must be non-negative, got ${t}`);
  const day = Math.floor(t / CHALAKIM_PER_DAY);
  const rem = t - day * CHALAKIM_PER_DAY;
  return {
    weekday: (day % 7) + 1,
    hours: Math.floor(rem / CHALAKIM_PER_HOUR),
    chalakim: rem % CHALAKIM_PER_HOUR,
  };
}

/** The siman of a molad: "weekday-hours-chalakim", e.g. BaHaRaD is "2-5-204". */
export function formatMoladSign(t: number): string {
  const p = moladParts(t);
  return `${p.weekday}-${p.hours}-${p.chalakim}`;
}

/* ---------- Hebrew numerals ---------- */

const ONES = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
const TENS = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
const HUNDREDS = ["", "ק", "ר", "ש", "ת"];
const GERESH = "'";
const GERSHAYIM = '"';

function lettersBelow1000(n: number): string {
  let s = "";
  let h = Math.floor(n / 100);
  while (h >= 4) {
    s += "ת";
    h -= 4;
  }
  s += HUNDREDS[h];
  const rest = n % 100;
  if (rest === 15) return s + "טו";
  if (rest === 16) return s + "טז";
  return s + TENS[Math.floor(rest / 10)] + ONES[rest % 10];
}

function punctuate(letters: string): string {
  if (letters.length === 1) return letters + GERESH;
  return letters.slice(0, -1) + GERSHAYIM + letters.slice(-1);
}

/**
 * Write a positive integer in Hebrew letters: 15 → ט"ו, 5787 → תשפ"ז.
 * Thousands are dropped unless `thousands` is set (5787 → ה'תשפ"ז).
 * Punctuation follows ARCHITECTURE 7.1 (ASCII ' and ").
 */
export function formatHebrewNumber(n: number, opts: { thousands?: boolean } = {}): string {
  assertInt(n, "n");
  if (n < 1) throw new RangeError(`cannot write ${n} in Hebrew letters`);
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  const prefix = opts.thousands && thousands > 0 ? lettersBelow1000(thousands) + GERESH : "";
  if (rest === 0) {
    if (!prefix) throw new RangeError(`${n} has no letters below the thousands; pass { thousands: true }`);
    return prefix;
  }
  return prefix + punctuate(lettersBelow1000(rest));
}
