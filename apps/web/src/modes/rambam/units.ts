/**
 * The Rambam section's units (RAMBAM-SECTION-PLAN 6, with the corrections of section 11), held in their own
 * registry, not in LESSONS. Phase R2 builds Unit D, the Sun (chapters 11–13); the others show as coming.
 *
 * Each beat names its halachot (ids of content/sources), what it lights on the diagram, the arithmetic lines it
 * shows for the evening on the dial, and its checks. A number in a beat's words is never typed into the words: it
 * is a placeholder whose value the beat's `values` reads from the check runner's functions, and CI asserts each
 * value (units.test.ts). Text-only beats say so.
 */
import type { Assertion } from "@khu/lessons";
import type { RambamUnit } from "../../url.ts";

/** Parts of the Sun's diagram a beat can light (SunDiagram.tsx). */
export type Part = "mazalot" | "earth" | "taleh" | "eccentric" | "centre" | "govah" | "sunBody" | "meanSun" | "trueSun" | "course" | "equation" | "apogeeArc" | "meanArc";
/** Arithmetic lines for the evening on the dial (UnitPlayer.tsx). */
export type LineId = "mazal" | "meanTrue" | "dayCount" | "rows" | "apogee" | "course";

/** A value in a beat's words: an assertion whose function's result is shown, formatted, and which CI holds. */
export type Value = { a: Assertion; format?: "fixed0" | "fixed2" | "arcminDms" };

export type Beat = {
  id: string;
  /** Chapter and halacha, as shown: "11:1–6". */
  ref: string;
  /** Ids in content/sources/rambam/kiddush-hachodesh.he.json. */
  halachot: string[];
  light: Part[];
  lines: LineId[];
  values: Record<string, Value>;
  checks: Assertion[];
  /** A beat that asks for a guess first (plan 5.5): the choices, the answer, and the reveal's values. */
  predict?: { choices: string[]; answer: string };
  /**
   * Figures the words quote from the Rambam (R2 audit S3): [halacha id, a phrase of its Hebrew]. units.test.ts holds
   * each against content/sources. Kept out of the check runner so the main bundle does not carry the halachot.
   */
  quotes?: [string, string][];
  /** A beat whose words state no figure (plan 6: "Text only"). */
  textOnly?: true;
};

export type UnitInfo = { id: RambamUnit; chapters: string; beats: Beat[] };

const v = (fn: string, args: (number | string)[], equals: number | string | boolean, path?: string): Value => ({ a: { fn, args, equals, ...(path ? { path } : {}) } });
const near = (fn: string, args: (number | string)[], value: number, tol: number, path: string | undefined, format: Value["format"]): Value => ({
  a: { fn, args, near: value, tol, ...(path ? { path } : {}) },
  ...(format ? { format } : {}),
});
const eq = (fn: string, args: (number | string)[], equals: number | string | boolean, path?: string): Assertion => ({ fn, args, equals, ...(path ? { path } : {}) });
const range = (ch: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `kh.${ch}.${from + i}`);

/** The Sun's example: the night of Shabbat, 14 Tammuz 4938 (13:9–10), day 100. */
export const SUN_EXAMPLE_N = 100;

export const UNIT_D: Beat[] = [
  {
    id: "d1",
    ref: "11:1–6",
    halachot: range(11, 1, 6),
    light: [],
    lines: [],
    values: {},
    checks: [],
    textOnly: true,
  },
  {
    id: "d2",
    ref: "11:7–12",
    halachot: range(11, 7, 12),
    light: ["mazalot", "taleh", "earth"],
    lines: ["mazal"],
    values: {
      circle: v("calendar.circleDegrees", [], 360),
      degree: v("calendar.degreeSeconds", [], 3600),
      example: v("calendar.mazalOf", [70, 30, 40], "10°30′40″", "within"),
      deli: v("calendar.mazalOf", [320, 0, 0], "20°00′00″", "within"),
      subtract: v("calendar.subtractAngles", [100, 20, 30, 200, 50, 40], "259°29′50″"),
    },
    checks: [eq("calendar.mazalOf", [70, 30, 40], 2, "sign"), eq("calendar.mazalOf", [320, 0, 0], 10, "sign")],
  },
  {
    id: "d3",
    ref: "11:13–15",
    halachot: range(11, 13, 15),
    light: ["eccentric", "centre", "earth", "meanSun", "trueSun", "sunBody"],
    lines: ["meanTrue"],
    values: {
      fit: near("model.sunEquationFit", [], 0.54, 0.005, "max", "fixed2"),
      greatest: near("model.sunEquationFit", [], 119.15, 0.005, "greatestEquationOfConstruction", "arcminDms"),
      table: v("calendar.sunEquation", [90], "1°59′"),
    },
    checks: [eq("model.sunEquationFit", [], true, "ok"), { fn: "model.sunEquationFit", args: [], path: "tolerance", equals: 1 }],
  },
  {
    id: "d4",
    ref: "11:16–17",
    halachot: range(11, 16, 17),
    light: ["earth"],
    lines: ["dayCount"],
    values: {
      cycle: v("calendar.cycleOf", [4938], 260, "cycle"),
      cycleYear: v("calendar.cycleOf", [4938], 17, "year"),
      epochN: v("calendar.daysFromEpoch", [4938, 1, 3], 0),
      eday: v("calendar.epochEday", [], 1803407),
      exampleN: v("calendar.daysFromEpoch", [4938, 4, 14], 100),
    },
    checks: [eq("calendar.weekdayOf", [4938, 1, 3], 4), eq("calendar.weekdayOf", [4938, 4, 14], 6)],
    quotes: [["kh.11.17", "בכמו ששה או שבעה ימים"], ["kh.11.17", "בכמו ל\"ב מעלות"]],
  },
  {
    id: "d5",
    ref: "12:1",
    halachot: ["kh.12.1"],
    light: ["meanSun", "meanArc", "sunBody"],
    lines: ["rows"],
    values: {
      day: v("calendar.sunRow", [1], "0°59′08″"),
      ten: v("calendar.sunRow", [10], "9°51′23″"),
      hundred: v("calendar.sunRow", [100], "98°33′53″"),
      thousand: v("calendar.sunRow", [1000], "265°38′50″"),
      tenThousand: v("calendar.sunRow", [10000], "136°28′20″"),
      month: v("calendar.sunRow", [29], "28°35′01″"),
    },
    checks: [],
  },
  {
    id: "d6",
    ref: "12:2",
    halachot: ["kh.12.2"],
    light: ["govah", "apogeeArc", "centre"],
    lines: ["apogee"],
    values: {
      ten: v("calendar.apogeeRow", [10], "0°00′01″30‴"),
      hundred: v("calendar.apogeeRow", [100], "0°00′15″"),
      thousand: v("calendar.apogeeRow", [1000], "0°02′30″"),
      tenThousand: v("calendar.apogeeRow", [10000], "0°25′00″"),
      years: near("calendar.apogeeDegreeYears", [], 65.7, 0.05, undefined, "fixed0"),
      sunEpoch: v("calendar.sunEpoch", [], "7°03′32″"),
      apogeeEpoch: v("calendar.apogeeEpoch", [], "86°45′08″"),
      apogeeWithin: v("calendar.mazalOf", [86, 45, 8], "26°45′08″", "within"),
      exampleMean: v("calendar.sunExample", [SUN_EXAMPLE_N], "105°37′25″", "meanSun"),
    },
    checks: [eq("calendar.mazalOf", [86, 45, 8], 2, "sign"), eq("calendar.apogeeDailyThirds", [], 9)],
    quotes: [["kh.12.2", "ומהלכה בכל שבעים שנה בקירוב מעלה אחת"]],
  },
  {
    id: "d7",
    ref: "13:1–8",
    halachot: range(13, 1, 8),
    light: ["course", "equation", "trueSun", "meanSun", "govah", "centre"],
    lines: ["course"],
    values: {
      eq65: v("calendar.sunEquation", [65], "1°46′"),
      eq67: v("calendar.sunEquation", [67], "1°48′"),
      eq200: v("calendar.sunEquation", [200], "0°42′"),
      eq300: v("calendar.sunEquation", [300], "1°41′"),
      slow: v("calendar.trueSunTenDays", [0], "9°31′23″"),
      fast: v("calendar.trueSunTenDays", [180], "10°13′23″"),
      ten: v("calendar.sunRow", [10], "9°51′23″"),
    },
    checks: [eq("calendar.sunEquation", [180], "0°00′"), eq("calendar.sunEquation", [10], "0°20′")],
    predict: { choices: ["govah", "opposite", "same"], answer: "opposite" },
  },
  {
    id: "d8",
    ref: "13:9–11",
    halachot: range(13, 9, 11),
    light: ["course", "equation", "trueSun", "meanSun", "govah", "centre", "sunBody", "apogeeArc"],
    lines: ["course", "mazal"],
    values: {
      n: v("calendar.daysFromEpoch", [4938, 4, 14], 100),
      meanSun: v("calendar.sunExample", [SUN_EXAMPLE_N], "105°37′25″", "meanSun"),
      apogee: v("calendar.sunExample", [SUN_EXAMPLE_N], "86°45′23″", "apogee"),
      course: v("calendar.sunExample", [SUN_EXAMPLE_N], "18°52′02″", "course"),
      courseDeg: v("calendar.sunExample", [SUN_EXAMPLE_N], 19, "courseDeg"),
      equation: v("calendar.sunEquation", [19], "0°38′"),
      trueSun: v("calendar.sunExample", [SUN_EXAMPLE_N], "104°59′25″", "trueSun"),
      within: v("calendar.sunExample", [SUN_EXAMPLE_N], "14°59′25″", "within"),
    },
    checks: [eq("calendar.sunExample", [SUN_EXAMPLE_N], 3, "sign"), eq("calendar.sunExample", [SUN_EXAMPLE_N], "−0°38′", "equation")],
    quotes: [["kh.13.10", "בט\"ו מעלות בו פחות ל\"ה שניות"], ["kh.13.9", "וסימנו ק\"ה ל\"ז כ\"ח"]],
  },
];

/** Units A–G in the learner's order (plan 6). Only Unit D has beats in R2. */
export const UNITS: UnitInfo[] = [
  { id: "a", chapters: "1–5", beats: [] },
  { id: "b", chapters: "6–8", beats: [] },
  { id: "c", chapters: "9–10", beats: [] },
  { id: "d", chapters: "11–13", beats: UNIT_D },
  { id: "e", chapters: "14–16", beats: [] },
  { id: "f", chapters: "17", beats: [] },
  { id: "g", chapters: "18–19", beats: [] },
];

export const unitBeats = (u: RambamUnit | null): Beat[] => UNITS.find((x) => x.id === u)?.beats ?? [];
