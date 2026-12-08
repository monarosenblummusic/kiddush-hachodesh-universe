/**
 * The Calculator's content (STORYBOARDS, PLAN: "the molad, the Rambam's visibility calculation step by step,
 * and the full year structure"). Pure: no React, no i18n strings, only keys and formatted numbers.
 */
import {
  DAY,
  JDN_OF_EDAY_0,
  birkatHachamah,
  daysFromEpoch,
  edayToHebrew,
  hebrewToEday,
  molad,
  monthOrder,
  splitChalakim,
  splitRegaim,
  talUmatarStart,
  tekufaAda,
  tekufaShmuel,
  visibilityForN,
  yearStructure,
  type Month,
  type Quarter,
  type VisibilityResult,
  type YearStructure,
} from "@khu/calendar";
import { civilFromJdn, jdFromChalakim, jdnFromCivil, type CivilDate } from "@khu/time";
import { formatAngle, formatChalakimTime, formatFraction, formatThirds } from "./format.ts";

export type HebrewDate = { y: number; m: number; d: number };

export type Step = {
  /** The name in SPEC-RAMBAM 4.10; also the i18n key under calc.step. */
  id: string;
  value: string;
  /** A second form of the value: the full-precision number behind a rounded one. */
  detail?: string;
  /** Chapter (and halacha) of Hilchot Kiddush HaChodesh. */
  source: string;
};

/** `hebrew` is null for a tekufah before 1 Tishrei of year 1 (tekufat Tishrei of year 1 is one). */
export type Tekufah = { q: Quarter; sign: string; eday: number; hebrew: HebrewDate | null; jd: number; regaim?: number };

export type CalculatorModel = {
  input: HebrewDate;
  date: { eday: number; weekday: number; jdn: number };
  molad: { k: number; t: number; sign: string; jd: number };
  year: YearStructure;
  tekufot: { shmuel: Tekufah[]; ada: Tekufah[] };
  talUmatar: { eday: number; eveningJdn: number };
  birkatHachamah: { eday: number } | null;
  visibility: { kind: "computed"; result: VisibilityResult; steps: Step[] } | { kind: "beforeEpoch" };
};

const ang = (a: number) => formatAngle(a);
const min = (a: number) => formatAngle(a, { seconds: false });
const adj = (a: number) => formatAngle(a, { seconds: false, plus: true });
const deg = (n: number) => `${n}°`;

/** Each step: how to format it, and where it is in the Rambam. Order is the order of the calculation. */
const STEPS: readonly [keyof VisibilityResult, (r: VisibilityResult) => Omit<Step, "id" | "source">, string][] = [
  ["N", (r) => ({ value: String(r.N) }), "11"],
  ["meanSun", (r) => ({ value: ang(r.meanSun) }), "12:1"],
  ["apogee", (r) => ({ value: formatThirds(r.apogee) }), "12:2"],
  ["sunCourse", (r) => ({ value: deg(r.sunCourseDeg), detail: formatThirds(r.sunCourse) }), "13:1"],
  ["sunEq", (r) => ({ value: adj(r.sunEq) }), "13:3"],
  ["trueSun", (r) => ({ value: ang(r.trueSun), detail: min(r.trueSunMin) }), "13"],
  ["meanMoonSunset", (r) => ({ value: ang(r.meanMoonSunset) }), "14:1"],
  ["seasonalAdj", (r) => ({ value: adj(r.seasonalAdj) }), "14:5"],
  ["meanMoon", (r) => ({ value: ang(r.meanMoon) }), "14:6"],
  ["meanCourse", (r) => ({ value: ang(r.meanCourse) }), "14:1"],
  ["elong", (r) => ({ value: ang(r.elong) }), "15:1"],
  ["dblElong", (r) => ({ value: ang(r.dblElong!), detail: deg(r.dblElongDeg!) }), "15:1"],
  ["courseAdd", (r) => ({ value: deg(r.courseAdd!) }), "15:3"],
  ["correctCourse", (r) => ({ value: deg(r.correctCourseDeg!), detail: ang(r.correctCourse!) }), "15:3"],
  ["moonEq", (r) => ({ value: adj(r.moonEq!) }), "15:6"],
  ["trueMoon", (r) => ({ value: ang(r.trueMoon!), detail: min(r.trueMoonMin!) }), "15:4"],
  ["meanNode", (r) => ({ value: ang(r.meanNode!) }), "16:2"],
  ["node", (r) => ({ value: ang(r.node!), detail: min(r.nodeMin!) }), "16:3"],
  ["latCourse", (r) => ({ value: deg(r.latCourseDeg!), detail: min(r.latCourse!) }), "16:10"],
  ["lat1", (r) => ({ value: min(r.lat1!) }), "16:10"],
  ["long1", (r) => ({ value: min(r.long1!) }), "17"],
  ["moonSign", (r) => ({ value: String(r.moonSign!) }), "17"],
  ["long2", (r) => ({ value: min(r.long2!) }), "17"],
  ["lat2", (r) => ({ value: min(r.lat2!) }), "17"],
  ["circuitFraction", (r) => ({ value: formatFraction(r.circuitFraction!) }), "17"],
  ["circuit", (r) => ({ value: min(r.circuit!) }), "17"],
  ["long3", (r) => ({ value: min(r.long3!) }), "17"],
  ["fourthFraction", (r) => ({ value: formatFraction(r.fourthFraction!) }), "17"],
  ["adj4", (r) => ({ value: adj(r.adj4!) }), "17"],
  ["long4", (r) => ({ value: min(r.long4!) }), "17"],
  ["geo", (r) => ({ value: adj(r.geo!) }), "17"],
  ["arc", (r) => ({ value: min(r.arc!) }), "17"],
  ["stage", (r) => ({ value: r.stage }), "17"],
  ["verdict", (r) => ({ value: r.verdict }), "17"],
];

export function visibilitySteps(r: VisibilityResult): Step[] {
  return STEPS.filter(([id]) => r[id] !== undefined).map(([id, fmt, source]) => ({ id, source, ...fmt(r) }));
}

function tekufah(q: Quarter, t: number, regaim?: number): Tekufah {
  const eday = Math.floor(t / DAY);
  return { q, sign: formatChalakimTime(t), eday, hebrew: eday >= 1 ? edayToHebrew(eday) : null, jd: jdFromChalakim(t), ...(regaim === undefined ? {} : { regaim }) };
}

export function calculatorModel(input: HebrewDate): CalculatorModel {
  const { y, m, d } = input;
  const eday = hebrewToEday(y, m, d);
  const k = monthOrder(y).indexOf(m as Month);
  const t = molad(y, k);
  const quarters: Quarter[] = [0, 1, 2, 3];
  let visibility: CalculatorModel["visibility"];
  try {
    const result = visibilityForN(daysFromEpoch(y, m, d));
    visibility = { kind: "computed", result, steps: visibilitySteps(result) };
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    visibility = { kind: "beforeEpoch" };
  }
  return {
    input,
    date: { eday, weekday: splitChalakim(eday * DAY).weekday, jdn: eday + JDN_OF_EDAY_0 },
    molad: { k, t, sign: formatChalakimTime(t), jd: jdFromChalakim(t) },
    year: yearStructure(y),
    tekufot: {
      shmuel: quarters.map((q) => tekufah(q, tekufaShmuel(y, q))),
      ada: quarters.map((q) => {
        const s = splitRegaim(tekufaAda(y, q));
        return tekufah(q, s.chalakim, s.regaim);
      }),
    },
    talUmatar: talUmatarStart(y),
    birkatHachamah: birkatHachamah(y),
    visibility,
  };
}

/** The Hebrew date whose daytime falls on a civil date (Julian before 15 October 1582). */
export function hebrewFromCivil(c: CivilDate): HebrewDate {
  return edayToHebrew(jdnFromCivil(c) - JDN_OF_EDAY_0);
}

/** A Hebrew day begins on the evening of the civil day before. Search for its sunset from 06:00 UT that day. */
export function eveningSearchStartJd(eday: number): number {
  return eday + JDN_OF_EDAY_0 - 1 - 0.25;
}

/** Sign of the zodiac (0 = Aries) and the position within it, for a longitude in arcseconds. */
export function signOf(arcsec: number): { sign: number; within: number } {
  const sign = Math.floor(arcsec / (30 * 3600));
  return { sign, within: arcsec - sign * 30 * 3600 };
}

export const civilOfJdn = (jdn: number) => civilFromJdn(jdn);
