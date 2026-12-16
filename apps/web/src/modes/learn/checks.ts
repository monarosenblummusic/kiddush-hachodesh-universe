/**
 * The check runner (ARCHITECTURE 7.6): the table from a lesson's check names to engine calls, and the code
 * that compares a result with what the lesson says. It lives in the app so packages/lessons imports nothing.
 * CI runs every check of every lesson (lessons.test.ts). Each function is small and says how it measures.
 */
import {
  DEG,
  EPOCH_EDAY,
  HOUR,
  MONTH,
  edayToHebrew,
  hebrewToEday,
  isLeap,
  meanPositions,
  molad,
  monthLength,
  monthOrder,
  monthsBefore,
  splitChalakim,
  visibility,
  type VisibilityResult,
} from "@khu/calendar";
import { JERUSALEM, bodyPosition, crescent, eclipticOfDate, moonGeocentric, nextNewMoon, refraction, sunset, topoRotation } from "@khu/ephemeris";
import { quatConjugate, quatRotate, vec3 } from "@khu/frames";
import { edayFromJd, formatMoladSign, jdFromChalakim, jdFromCivil } from "@khu/time";
import type { Assertion } from "@khu/lessons";
import { formatAngle } from "../calculator/format.ts";
import { pinTarget } from "../calculator/pin.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";
import { CALENDAR_CHECKS } from "./calendarChecks.ts";
import { MODEL_CHECKS } from "./modelChecks.ts";
import { RAMBAM_SECTION_CHECKS } from "../rambam/checks.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;

/** "2028-04-25" (or "-0500-03-01") → the Julian Date of 00:00 UT that day; Julian calendar before 1582. */
export function jdOfIso(iso: string): number {
  const m = /^(-?\d{1,4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`not a date: ${iso}`);
  return jdFromCivil({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) });
}

const num = (x: Scalar, name: string): number => {
  if (typeof x !== "number") throw new Error(`${name} must be a number`);
  return x;
};
const str = (x: Scalar, name: string): string => {
  if (typeof x !== "string") throw new Error(`${name} must be text`);
  return x;
};
const wrap = (deg: number) => ((deg + 540) % 360) - 180;
const stats = (xs: number[]) => ({ min: Math.min(...xs), max: Math.max(...xs), mean: xs.reduce((a, b) => a + b, 0) / xs.length });

/** Fields of the Rambam's calculation in arcseconds, written as he writes them: whole minutes where he rounds to them. */
const ARCSEC_FIELDS = ["meanSun", "meanMoonSunset", "meanMoon", "elong", "dblElong", "lat1", "geo", "arc", "long1", "long2", "lat2", "circuit", "long3", "adj4", "long4"] as const;
const MINUTE_FIELDS = ["trueSunMin", "trueMoonMin", "nodeMin"] as const;
function visibilityText(r: VisibilityResult): Record<string, Scalar> {
  const out: Record<string, Scalar> = { verdict: r.verdict, stage: r.stage, status: r.status };
  for (const k of ARCSEC_FIELDS) if (typeof r[k] === "number") out[k] = formatAngle(r[k]);
  for (const k of MINUTE_FIELDS) if (typeof r[k] === "number") out[k.replace(/Min$/, "")] = formatAngle(r[k], { seconds: false });
  if (r.correctCourseDeg !== undefined) out.correctCourseDeg = r.correctCourseDeg;
  return out;
}

/** The Moon's longitude in the J2000 ecliptic, degrees: against the stars, which is what a star flag marks. */
export function moonStarLon(jd: number): number {
  const v = moonGeocentric(jd);
  return ((Math.atan2(v.y, v.x) * 180) / Math.PI + 360) % 360;
}

/** The first instant after jd + 20 days at which the Moon is back at the stars it was at on jd (a sidereal month). */
export function siderealReturn(jd: number): number {
  const target = moonStarLon(jd);
  const f = (t: number) => wrap(moonStarLon(t) - target);
  let a = jd + 20;
  let b = jd + 35;
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2;
    if (f(a) * f(m) <= 0) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

/** Each evening at 20 minutes after sunset in Jerusalem, from the evening of `iso`, `nights` of them. */
function evenings(iso: string, nights: number): number[] {
  const out: number[] = [];
  let from = jdOfIso(iso);
  for (let i = 0; i < nights; i++) {
    const s = sunset(from, JERUSALEM);
    if (s === null) throw new Error("no sunset");
    out.push(s + 20 / 1440);
    from = s + 0.5;
  }
  return out;
}

/**
 * The geometric altitude in Jerusalem at time jd of the point `elong` degrees east of the Sun along the
 * ecliptic and `lat` degrees off it; and whether that point is in Capricorn through Gemini (of date).
 */
export function eclipticPointAltitude(jd: number, elong: number, lat: number): { altDeg: number; northHalf: boolean } {
  const sun = bodyPosition("Sun", jd);
  const earth = bodyPosition("Earth", jd);
  const sunLon = (Math.atan2(sun.y - earth.y, sun.x - earth.x) * 180) / Math.PI;
  const lonOfDate = (eclipticOfDate("Sun", jd).lon + elong + 360) % 360;
  const L = ((sunLon + elong) * Math.PI) / 180;
  const B = (lat * Math.PI) / 180;
  const enu = quatRotate(quatConjugate(topoRotation(jd, JERUSALEM)), vec3(Math.cos(B) * Math.cos(L), Math.cos(B) * Math.sin(L), Math.sin(B)));
  return { altDeg: (Math.asin(enu.z) * 180) / Math.PI, northHalf: lonOfDate >= 270 || lonOfDate < 90 };
}

/** The Rambam's verdict for the evening that falls on a civil date: the Hebrew date it begins, then visibility(). */
export function verdictOf(iso: string): string {
  const h = edayToHebrew(edayFromJd(jdOfIso(iso) + 1));
  return visibility(h.y, h.m, h.d).verdict;
}

/** The Moon's mean distance and the Earth's mean radius, km. */
const MOON_MEAN_KM = 384_400;
const EARTH_RADIUS_KM = 6371;

/**
 * A Moon `elong` degrees east of the Sun along the ecliptic and `lat` degrees off it, at its mean distance, as a
 * witness in Jerusalem sees it: lowered by the parallax, lifted by the air (PHASE3-AUDIT S1).
 */
export function moonSeenAltitude(jd: number, elong: number, lat: number): { altDeg: number; northHalf: boolean } {
  const p = eclipticPointAltitude(jd, elong, lat);
  const h = (p.altDeg * Math.PI) / 180;
  const geometric = (Math.atan2(MOON_MEAN_KM * Math.sin(h) - EARTH_RADIUS_KM, MOON_MEAN_KM * Math.cos(h)) * 180) / Math.PI;
  return { altDeg: geometric + refraction(geometric), northHalf: p.northHalf };
}

/**
 * The altitude at sunset in Jerusalem of a point `elong` degrees east of the Sun along the ecliptic and `lat`
 * degrees off it, geometric (no refraction), on the 5th and the 20th of every month of a year. "spring" keeps
 * the evenings where that point is in Capricorn through Gemini, "autumn" those in Cancer through Sagittarius:
 * the two halves of the Rambam's quick rules (17:3–4).
 */
function eclipticAltitude(season: string, elong: number, lat: number, year: number, at = eclipticPointAltitude) {
  const alts: number[] = [];
  for (let month = 1; month <= 12; month++) {
    for (const day of [5, 20]) {
      const ss = sunset(jdFromCivil({ year, month, day }), JERUSALEM);
      if (ss === null) continue;
      const p = at(ss, elong, lat);
      if ((season === "spring") !== p.northHalf) continue;
      alts.push(p.altDeg);
    }
  }
  return stats(alts);
}

/** Every evening of Hebrew year y, the Rambam's true Sun and Moon minus the modern ones of date, degrees. */
function rambamGap(y: number) {
  const sun: number[] = [];
  const moon: number[] = [];
  for (const m of monthOrder(y)) {
    for (let d = 1; d <= monthLength(y, m); d++) {
      const eday = hebrewToEday(y, m, d);
      if (eday < EPOCH_EDAY) continue;
      const pin = pinTarget(eday);
      if (pin.kind !== "pinned") continue;
      const v = visibility(y, m, d);
      sun.push(wrap(v.trueSun / DEG - eclipticOfDate("Sun", pin.jd).lon));
      if (v.trueMoon !== undefined) moon.push(Math.abs(wrap(v.trueMoon / DEG - eclipticOfDate("Moon", pin.jd).lon)));
    }
  }
  const s = stats(sun);
  return { sunMean: s.mean, sunMin: s.min, sunMax: s.max, moonMax: Math.max(...moon), moonWithin1: moon.filter((x) => x < 1).length / moon.length };
}

const BASE_CHECKS: Record<string, Fn> = {
  /* ---------- calendar (the fixed calendar and the Rambam's visibility) ---------- */
  "calendar.hour": () => HOUR,
  "calendar.month": () => MONTH,
  /** The month as days-hours-chalakim: "29-12-793". */
  "calendar.monthSign": () => {
    const s = splitChalakim(MONTH);
    return `${s.day}-${s.hours}-${s.chalakim}`;
  },
  "calendar.chelekSeconds": () => 3600 / HOUR,
  /** Which of 2…10 divide the hour's 1,080 chalakim evenly: "2,3,4,5,6,8,9,10". */
  "calendar.divisors": () => [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((d) => HOUR % d === 0).join(","),
  "calendar.molad": (y, k) => molad(num(y, "y"), num(k, "k")),
  "calendar.moladSign": (y, k) => formatMoladSign(molad(num(y, "y"), num(k, "k"))),
  "calendar.monthsBefore": (y) => monthsBefore(num(y, "y")),
  /** The Rambam's mean daily motions (12:1, 14:1): one day of the mean Sun and the mean Moon, and what the Moon gains. */
  "calendar.dailyMotion": () => {
    const a = meanPositions(0);
    const b = meanPositions(1);
    const sun = b.meanSun - a.meanSun;
    const moon = b.meanMoon - a.meanMoon;
    return { sun: formatAngle(sun), moon: formatAngle(moon), gain: formatAngle(moon - sun), monthDays: (360 * DEG) / (moon - sun) };
  },
  /** Every value of the Rambam's calculation for the evening that begins (y, m, d), as text. */
  "calendar.visibility": (y, m, d) => visibilityText(visibility(num(y, "y"), num(m, "m"), num(d, "d"))),
  /** The Hebrew date that begins on the evening of a civil date: "5788-1-30". */
  /** A month with its whole weeks dropped, as days-hours-chalakim: "1-12-793" (SPEC-RAMBAM I1). */
  "calendar.monthSignWeeksDropped": () => {
    const s = splitChalakim(MONTH);
    return `${s.day % 7}-${s.hours}-${s.chalakim}`;
  },
  /** The Rambam's verdict for the evening that begins on a civil date (PHASE3-AUDIT S8). */
  "calendar.verdictOf": (iso) => verdictOf(str(iso, "date")),
  "calendar.eveningOf": (iso) => {
    const h = edayToHebrew(edayFromJd(jdOfIso(str(iso, "date")) + 1));
    return `${h.y}-${h.m}-${h.d}`;
  },
  /**
   * The quick rules (17:3–4), read off the engine: over the evenings of days 29, 30, 1 and 2 of every month of
   * 5780–5790, the largest first longitude the quick rule calls not seen, and the smallest it calls seen, in
   * degrees, for the Moon in Capricorn through Gemini ("north") or Cancer through Sagittarius ("south").
   */
  "calendar.quickWindow": (half) => {
    const north = str(half, "half") === "north";
    let notSeen = -Infinity;
    let seen = Infinity;
    for (let y = 5780; y <= 5790; y++) {
      for (const m of monthOrder(y)) {
        for (const d of [1, 2, 29, 30]) {
          if (d > monthLength(y, m)) continue;
          const r = visibility(y, m, d);
          if (r.stage !== "QUICK_RULE" || r.moonSign === undefined || r.long1 === undefined) continue;
          if ((r.moonSign >= 9 || r.moonSign <= 2) !== north) continue;
          if (r.verdict === "NOT_VISIBLE") notSeen = Math.max(notSeen, r.long1 / DEG);
          else seen = Math.min(seen, r.long1 / DEG);
        }
      }
    }
    return { notSeenUpTo: notSeen, seenFrom: seen };
  },

  /* ---------- ephemeris (the modern sky) ---------- */
  /** The crescent on the evening of a civil date, seen from Jerusalem (Yallop; ephemeris.crescent). */
  "ephemeris.crescent": (iso) => crescent(jdOfIso(str(iso, "date")), JERUSALEM),
  /** How far east the Moon steps from one evening to the next (ecliptic of date, degrees). */
  "ephemeris.moonSteps": (iso, nights) => {
    const e = evenings(str(iso, "date"), num(nights, "nights"));
    const lon = e.map((jd) => eclipticOfDate("Moon", jd).lon);
    return stats(lon.slice(1).map((l, i) => (l - lon[i]! + 360) % 360));
  },
  /**
   * The mean sidereal and synodic months, in days, over `years` years from 1 January of `year`: new Moon to new
   * Moon, and Moon back to the same stars. A single year's average wanders by a few hundredths of a day.
   */
  "ephemeris.months": (year, years) => {
    const start = jdFromCivil({ year: num(year, "year"), month: 1, day: 1 });
    const end = start + num(years, "years") * 365.25;
    const syn: number[] = [nextNewMoon(start)];
    while (syn[syn.length - 1]! < end) syn.push(nextNewMoon(syn[syn.length - 1]! + 1));
    const sid: number[] = [start];
    while (sid[sid.length - 1]! < end) sid.push(siderealReturn(sid[sid.length - 1]!));
    const synodic = (syn[syn.length - 1]! - syn[0]!) / (syn.length - 1);
    const sidereal = (sid[sid.length - 1]! - sid[0]!) / (sid.length - 1);
    return { synodic, sidereal, gap: synodic - sidereal };
  },
  /** How far the Sun's direction moves along the ecliptic in `days` days from a civil date, degrees. */
  "ephemeris.sunArc": (iso, days) => {
    const jd = jdOfIso(str(iso, "date"));
    return (eclipticOfDate("Sun", jd + num(days, "days")).lon - eclipticOfDate("Sun", jd).lon + 360) % 360;
  },
  /**
   * The true new Moon minus the molad, hours, for every month of Hebrew years y0…y1. The molad is placed on the
   * timeline by the convention of ARCHITECTURE 3 (Jerusalem mean time).
   */
  "ephemeris.newMoonMinusMolad": (y0, y1) => {
    const gaps: number[] = [];
    for (let y = num(y0, "y0"); y <= num(y1, "y1"); y++) {
      for (let k = 0; k < (isLeap(y) ? 13 : 12); k++) {
        const jd = jdFromChalakim(molad(y, k));
        gaps.push((nextNewMoon(jd - 3) - jd) * 24);
      }
    }
    return stats(gaps);
  },
  "ephemeris.eclipticAltitude": (season, elong, lat, year) => eclipticAltitude(str(season, "season"), num(elong, "elong"), num(lat, "lat"), num(year, "year")),
  /** The same evenings, for a Moon at its mean distance as a witness in Jerusalem sees it (PHASE3-AUDIT S1). */
  "ephemeris.moonAltitude": (season, elong, lat, year) =>
    eclipticAltitude(str(season, "season"), num(elong, "elong"), num(lat, "lat"), num(year, "year"), moonSeenAltitude),
  /** The Rambam against the modern sky over one Hebrew year (the bridge of ARCHITECTURE 8, for one year). */
  "ephemeris.rambamGap": (y) => rambamGap(num(y, "y")),
};

/** Follow "a.b" into a result. */
function at(value: unknown, path: string | undefined): unknown {
  if (!path) return value;
  return path.split(".").reduce<unknown>((v, k) => (v !== null && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined), value);
}

export type CheckResult = { ok: boolean; actual: unknown; message: string };

/** Every check a lesson or a Journey may call: the lessons' table and the Journeys' (journeyChecks.ts). */
/**
 * Every check a lesson may use: Phase 3's, the calendar's of Phase 4 (calendarChecks.ts), and the Journeys' (a
 * bridge beat in a lesson uses them, as Lesson 5's Mars beat does), and the Rambam section's model.* (modelChecks.ts).
 */
/** And the Rambam section's Unit D figures (rambam/checks.ts, phase R2). */
export const CHECKS: Record<string, Fn> = { ...BASE_CHECKS, ...CALENDAR_CHECKS, ...JOURNEY_CHECKS, ...MODEL_CHECKS, ...RAMBAM_SECTION_CHECKS };
const ALL_CHECKS: Record<string, Fn> = CHECKS;

export function runCheck(a: Assertion): CheckResult {
  const fn = ALL_CHECKS[a.fn];
  if (!fn) return { ok: false, actual: undefined, message: `${a.fn} is not in the check runner` };
  let actual: unknown;
  try {
    actual = at(fn(...a.args), a.path);
  } catch (e) {
    return { ok: false, actual: undefined, message: `${a.fn} threw: ${(e as Error).message}` };
  }
  const where = `${a.fn}(${a.args.map((x) => JSON.stringify(x)).join(", ")})${a.path ? `.${a.path}` : ""}`;
  if (a.equals !== undefined) {
    const ok = actual === a.equals;
    return { ok, actual, message: `${where} = ${JSON.stringify(actual)}, the lesson says ${JSON.stringify(a.equals)}` };
  }
  if (typeof actual !== "number") return { ok: false, actual, message: `${where} is not a number: ${JSON.stringify(actual)}` };
  if (a.near !== undefined) {
    const ok = Math.abs(actual - a.near) <= a.tol!;
    return { ok, actual, message: `${where} = ${actual}, the lesson says ${a.near} ± ${a.tol}` };
  }
  const ok = (a.min === undefined || actual >= a.min) && (a.max === undefined || actual <= a.max);
  return { ok, actual, message: `${where} = ${actual}, the lesson says between ${a.min ?? "−∞"} and ${a.max ?? "∞"}` };
}
