/**
 * The checks of the Rambam section's Unit D (RAMBAM-SECTION-PLAN 6, phase R2): every figure a beat states, read
 * from packages/calendar. The beats draw their numbers from the same functions (logic.ts), so a beat cannot say
 * what a check does not hold. CI runs every check of every beat (units.test.ts).
 */
import { CIRCUIT_FRACTION, DEG, EPOCH_EDAY, FOURTH_FRACTION, FULL, LATITUDE_PARALLAX, LIMITS, LONGITUDE_PARALLAX, MOON_EQ, apogeeThirds, daysFromEpoch, hebrewToEday, meanPositions, mod, visibilityForN, type Fraction } from "@khu/calendar";
import { formatAngle, formatThirds } from "../calculator/format.ts";
import { CAL_SECTION_CHECKS } from "./calChecks.ts";
import { ARC_RULE, MOON_FIELDS, apogeeRow, quickRuleOf, courseAddOf, latitudeOf, mazalOf, moonEquationOf, moonRow, seasonalOf, sunEquationOf, sunRow, trueSunTenDays, type MoonRow } from "./logic.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const num = (x: Scalar, name: string): number => {
  if (typeof x !== "number") throw new Error(`${name} must be a number`);
  return x;
};
const dms = (d: Scalar, m: Scalar, s: Scalar) => num(d, "d") * DEG + num(m, "m") * 60 + num(s, "s");

/** Thirds as the Rambam writes them: "86°45′23″", with the thirds only when there are any. */
export const formatApogee = (thirds: number) => (thirds % 60 === 0 ? formatAngle(thirds / 60) : formatThirds(thirds));

/** The Rambam's example of 13:9–10 for evening N, as text. */
export function sunExample(n: number) {
  const v = visibilityForN(n);
  const m = mazalOf(v.trueSun);
  return {
    meanSun: formatAngle(v.meanSun),
    apogee: formatApogee(v.apogee),
    course: formatApogee(v.sunCourse),
    courseDeg: v.sunCourseDeg,
    equation: formatAngle(v.sunEq, { seconds: false }),
    trueSun: formatAngle(v.trueSun),
    sign: m.sign,
    within: formatAngle(m.within),
  };
}

const row = (x: Scalar): MoonRow => {
  if (x !== "moon" && x !== "course" && x !== "node") throw new Error(`${String(x)} is not moon, course or node`);
  return x;
};
const minutes = (a: number) => formatAngle(a, { seconds: false });
/** Signed whole minutes as the beat writes them: "+15′", "−30′", "0′". */
const signedMinutes = (m: number) => `${m > 0 ? "+" : m < 0 ? "−" : ""}${Math.abs(m)}′`;
const dir = (a: number) => (a > 0 ? "north" : a < 0 ? "south" : "none");

/** The Rambam's Moon of 15:8–9 and 16:4–5, 16:19 for evening N, as text. Only the figures he computes that evening. */
export function moonExample(n: number) {
  const v = visibilityForN(n);
  const m0 = mazalOf(v.meanMoon);
  const base = {
    status: v.status,
    meanSun: formatAngle(v.meanSun),
    meanMoonSunset: formatAngle(v.meanMoonSunset),
    seasonal: signedMinutes(v.seasonalAdj / 60),
    meanMoon: formatAngle(v.meanMoon),
    meanMoonSign: m0.sign,
    meanCourse: formatAngle(v.meanCourse),
    elong: formatAngle(v.elong),
  };
  if (v.status !== "OK") return { ...base, dblElong: v.dblElong === undefined ? null : formatAngle(v.dblElong), dblElongDeg: v.dblElongDeg ?? null };
  const t = mazalOf(v.trueMoonMin!);
  const h = mazalOf(v.nodeMin!);
  const tail = mazalOf(v.nodeMin! + 180 * DEG);
  return {
    ...base,
    dblElong: formatAngle(v.dblElong!),
    dblElongDeg: v.dblElongDeg!,
    courseAdd: v.courseAdd!,
    correctCourse: formatAngle(v.correctCourse!),
    correctCourseDeg: v.correctCourseDeg!,
    equation: minutes(Math.abs(v.moonEq!)),
    equationSign: v.moonEq! < 0 ? "subtract" : v.moonEq! > 0 ? "add" : "none",
    trueMoon: formatAngle(v.trueMoon!),
    sign: t.sign,
    within: minutes(t.within),
    meanNode: formatAngle(v.meanNode!),
    head: formatAngle(v.node!),
    headSign: h.sign,
    headWithin: minutes(h.within),
    tailSign: tail.sign,
    tailWithin: minutes(tail.within),
    latCourse: minutes(v.latCourse!),
    latCourseDeg: v.latCourseDeg!,
    latitude: minutes(Math.abs(v.lat1!)),
    latitudeDir: dir(v.lat1!),
  };
}

/** A fraction as the beat writes it: "1/4", "2/5", "0"; with `signed`, "+1/5", "−1/3", "0". */
export const fractionText = (f: Fraction, signed = false): string =>
  f.num === 0 ? "0" : `${signed ? (f.num < 0 ? "−" : "+") : ""}${Math.abs(f.num)}/${f.den}`;

/** Whether the Moon is in the half from Capricorn to Gemini, where the quick rules are 9° and 15° (17:3–4). */
export const northHalf = (sign: number) => sign >= 9 || sign <= 2;

/** The Rambam's steps of chapter 17 for evening N, as text. Only the figures he computes that evening. */
export function visibilityExample(n: number) {
  const v = visibilityForN(n);
  if (v.status !== "OK") return { status: v.status, stage: v.stage, verdict: v.verdict };
  const signed = (a: number) => `${a < 0 ? "−" : ""}${minutes(Math.abs(a))}`;
  return {
    status: v.status,
    trueSun: minutes(v.trueSunMin),
    trueMoon: minutes(v.trueMoonMin!),
    long1: signed(v.long1!),
    lat1: minutes(Math.abs(v.lat1!)),
    latDir: dir(v.lat1!),
    moonSign: v.moonSign!,
    /** How far into its mazal the true Moon is: 18°36′ into Shor on 2 Iyar 4938. */
    moonWithin: minutes(mod(v.trueMoonMin!, 30 * DEG)),
    half: northHalf(v.moonSign!) ? "north" : "south",
    longParallax: minutes(LONGITUDE_PARALLAX[v.moonSign!]! * 60),
    latParallax: minutes(LATITUDE_PARALLAX[v.moonSign!]! * 60),
    long2: signed(v.long2!),
    lat2: minutes(Math.abs(v.lat2!)),
    lat2Dir: dir(v.lat2!),
    circuitFraction: fractionText(v.circuitFraction!),
    circuit: minutes(v.circuit!),
    long3: signed(v.long3!),
    fourthFraction: fractionText(v.fourthFraction!, true),
    adj4: minutes(Math.abs(v.adj4!)),
    long4: signed(v.long4!),
    geo: minutes(Math.abs(v.geo!)),
    arc: signed(v.arc!),
    stage: v.stage,
    verdict: v.verdict,
  };
}

/**
 * The two readings of chapter 17 that the transcription prints and SPEC-RAMBAM section 7 corrects, as the printed
 * text has them: the longitude's change of sight in Sartan (17:5) and the latitude's in Deli (17:8). unitF.test.ts
 * holds each against the Hebrew; the calendar uses the corrected readings.
 */
export const PRINTED_17 = { sartanLongitude: 43, deliLatitude: 24 } as const;

export const RAMBAM_SECTION_CHECKS: Record<string, Fn> = {
  /** 11:7: the circle is 360 degrees; a degree is 60 minutes of 60 seconds (the calendar's unit is the second). */
  "calendar.circleDegrees": () => FULL / DEG,
  "calendar.degreeSeconds": () => DEG,
  /** 11:8–9: the mazal of a longitude (0 Taleh … 11 Dagim) and how far into it. */
  "calendar.mazalOf": (d, m, s) => {
    const r = mazalOf(dms(d, m, s));
    return { sign: r.sign, within: formatAngle(r.within) };
  },
  /** 11:11–12: subtract one angle from another, adding 360° when needed. */
  "calendar.subtractAngles": (d1, m1, s1, d2, m2, s2) => formatAngle(mod(dms(d1, m1, s1) - dms(d2, m2, s2), FULL)),
  /** 11:16: the epoch is the evening that begins 3 Nisan 4938 (Nisan is month 1). */
  "calendar.epochEday": () => EPOCH_EDAY,
  "calendar.daysFromEpoch": (y, m, d) => daysFromEpoch(num(y, "y"), num(m, "m"), num(d, "d")),
  /** The weekday of a Hebrew date's day: 0 Sunday … 4 Thursday … 6 Shabbat. */
  "calendar.weekdayOf": (y, m, d) => mod(hebrewToEday(num(y, "y"), num(m, "m"), num(d, "d")), 7),
  /**
   * 11:16: which cycle of 19 years a year is in, and which year of it: cycle 260, year 17 for 4938. Arithmetic done
   * here (a division by 19), not a function of packages/calendar; the name keeps the runner's namespace.
   */
  "calendar.cycleOf": (y) => {
    const k = num(y, "y") - 1;
    return { cycle: Math.floor(k / 19) + 1, year: (k % 19) + 1 };
  },
  /** 12:1: the mean Sun's row for 1, 10, 100, 1,000, 10,000 and 29 days. */
  "calendar.sunRow": (days) => formatAngle(sunRow(num(days, "days"))),
  /** 12:2: the mean Sun and the govah at the epoch. */
  "calendar.sunEpoch": () => formatAngle(meanPositions(0).meanSun),
  "calendar.apogeeEpoch": () => formatApogee(apogeeThirds(0)),
  /** 12:2: the govah's row in thirds-aware text: 1″30‴ in 10 days, 15″ in 100, 2′30″ in 1,000, 25′ in 10,000. */
  "calendar.apogeeRow": (days) => formatApogee(apogeeRow(num(days, "days"))),
  /** 12:2: the govah's motion in one day, in thirds: 9 (the "9‴" of the govah's arithmetic line). */
  "calendar.apogeeDailyThirds": () => apogeeRow(1),
  /**
   * 12:2: at the rows' rate the govah moves one degree in this many years of 365¼ days. Arithmetic done here on the
   * calendar's row, not a function of packages/calendar.
   */
  "calendar.apogeeDegreeYears": () => (DEG * 60) / apogeeRow(1) / 365.25,
  /** 13:4–8: the equation for a course in whole degrees, as the calendar reads the table: "1°46′". */
  "calendar.sunEquation": (c) => formatAngle(sunEquationOf(num(c, "course")), { seconds: false }),
  /** 13:9–10: the Sun's figures for evening N. */
  "calendar.sunExample": (n) => sunExample(num(n, "N")),
  /** The true Sun's motion over ten evenings around a course: slowest near the govah (0°), fastest opposite (180°). */
  "calendar.trueSunTenDays": (c) => formatAngle(trueSunTenDays(num(c, "course"))),
  /** 14:1–3, 16:2: the mean Moon's, the mean course's and the head's rows ("moon", "course", "node") for N days. */
  "calendar.moonRow": (which, days) => formatAngle(moonRow(row(which), num(days, "days"))),
  /** 14:4, 16:2: where each stood at the epoch. */
  "calendar.moonEpoch": (which) => formatAngle(meanPositions(0)[MOON_FIELDS[row(which)]]),
  /** 14:5: the minutes added to the mean Moon (negative: subtracted) for a mean Sun at `deg` degrees. */
  "calendar.seasonalAdj": (deg) => signedMinutes(seasonalOf(num(deg, "deg"))),
  /** 15:3: the degrees added to the mean course for a double elongation of whole degrees; "none" past 63°. */
  "calendar.courseAdd": (d) => courseAddOf(num(d, "dblElongDeg")) ?? "none",
  /** 15:6–7: the Moon's equation for a correct course in whole degrees: "5°01′". */
  "calendar.moonEquation": (c) => minutes(moonEquationOf(num(c, "course"))),
  /** 15:6: the course at which the table's equation is greatest, and that equation. */
  "calendar.moonEquationGreatest": () => {
    const i = MOON_EQ.indexOf(Math.max(...MOON_EQ) as (typeof MOON_EQ)[number]);
    return { at: 10 * i, value: minutes(MOON_EQ[i]! * 60) };
  },
  /** 16:10–18: the latitude for a latitude course in whole degrees: { value: "3°53′", dir: "south" }. */
  "calendar.latitudeOf": (c) => {
    const a = latitudeOf(num(c, "course"));
    return { value: minutes(Math.abs(a)), dir: dir(a) };
  },
  /** 15:8–9, 16:4–5, 16:19: the Moon's figures for evening N. */
  "calendar.moonExample": (n) => moonExample(num(n, "N")),
  /** 17:1–14, 17:22: every step of the sighting for evening N. */
  "calendar.visibilityExample": (n) => visibilityExample(num(n, "N")),
  /** 17:5: the longitude's change of sight for the Moon in mazal `sign` (0 Taleh … 11 Dagim), corrected reading. */
  "calendar.longitudeParallax": (sign) => minutes(LONGITUDE_PARALLAX[num(sign, "sign")]! * 60),
  /** 17:8: the latitude's change of sight for the Moon in mazal `sign`, corrected reading. */
  "calendar.latitudeParallax": (sign) => minutes(LATITUDE_PARALLAX[num(sign, "sign")]! * 60),
  /** 17:5, 17:8: the printed readings that SPEC-RAMBAM section 7 corrects, as minutes: "0°43′". */
  "calendar.printedParallax": (which) => {
    const k = String(which);
    if (k !== "sartanLongitude" && k !== "deliLatitude") throw new Error(`${k} is not a printed reading`);
    return minutes(PRINTED_17[k] * 60);
  },
  /** 17:10: the share of the second latitude taken for the Moon's circuit, for the Moon at `deg` whole degrees. */
  "calendar.circuitFraction": (deg) => {
    const p = mod(num(deg, "deg"), 180);
    return fractionText(CIRCUIT_FRACTION.find(([hi]) => p < hi)![1]);
  },
  /** 17:12: the share of the third longitude added (+) or taken (−) for the Moon in mazal `sign` (decision D6). */
  "calendar.fourthFraction": (sign) => fractionText(FOURTH_FRACTION[num(sign, "sign")]!, true),
  /** 17:3–4: the quick rules, in whole degrees, for the Moon in mazal `sign`: below `lo` never, above `hi` always. */
  "calendar.quickRule": (sign) => quickRuleOf(northHalf(num(sign, "sign"))),
  /** 17:15: an arc of vision of `never`° or less is not seen, one above `always`° is seen. */
  "calendar.arcRule": () => ({ never: ARC_RULE.never, always: ARC_RULE.always }),
  /** 17:17–21: the k-th limit (0 … 4): an arc above `arcAbove`° is seen with a first longitude of `long1AtLeast`° or more. */
  "calendar.limit": (k) => {
    const l = LIMITS[num(k, "k")];
    if (!l) throw new Error(`no limit ${String(k)}`);
    return { arcAbove: l.arcAbove, long1AtLeast: l.long1AtLeast };
  },
  /**
   * 17:17–21 for evening N: the limit whose band holds the arc (above `arcAbove`°, not above `notAbove`°), the first
   * longitude it asks, and whether the evening's first longitude meets it. Only for an evening the limits decide.
   */
  "calendar.limitBand": (n) => {
    const v = visibilityForN(num(n, "N"));
    if (v.stage !== "LIMITS") throw new Error(`evening ${String(n)} is not decided by the limits (${v.stage})`);
    const k = LIMITS.findIndex((l) => v.arc! > l.arcAbove * DEG && v.arc! <= (l.arcAbove + 1) * DEG);
    const l = LIMITS[k]!;
    return { k, arcAbove: l.arcAbove, notAbove: l.arcAbove + 1, long1AtLeast: l.long1AtLeast, meets: v.long1! >= l.long1AtLeast * DEG };
  },
  /** Units B and C, chapters 6–10 (phase R5). */
  ...CAL_SECTION_CHECKS,
};
