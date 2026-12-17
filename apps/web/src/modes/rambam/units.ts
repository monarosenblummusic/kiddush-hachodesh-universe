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
export type Part =
  | "mazalot"
  | "earth"
  | "taleh"
  | "eccentric"
  | "centre"
  | "govah"
  | "sunBody"
  | "meanSun"
  | "trueSun"
  | "course"
  | "equation"
  | "apogeeArc"
  | "meanArc"
  // The Moon's diagrams (MoonDiagram.tsx, InclinedDiagram.tsx).
  | "meanSunDir"
  | "elong"
  | "dblElong"
  | "carrier"
  | "epicycle"
  | "meanMoon"
  | "moonBody"
  | "courseAdd"
  | "correctCourse"
  | "moonEquation"
  | "trueMoon"
  | "head"
  | "tail"
  | "latitude"
  | "inclined"
  // The sighting's diagram (VisibilityDiagram.tsx).
  | "horizon"
  | "visSun"
  | "moonTrue"
  | "moonSeen"
  | "long1"
  | "lat1"
  | "long2"
  | "lat2"
  | "long3"
  | "long4"
  | "geo"
  | "arc"
  | "quick"
  | "limits"
  | "tonight";
/** Arithmetic lines for the evening on the dial (UnitPlayer.tsx). */
export type LineId =
  | "mazal"
  | "meanTrue"
  | "dayCount"
  | "rows"
  | "apogee"
  | "course"
  | "moonRows"
  | "moonMean"
  | "elong"
  | "moonCourse"
  | "moonTrue"
  | "head"
  | "latitude"
  // Chapter 17 (Unit F).
  | "long1"
  | "parallax"
  | "circuit"
  | "long4"
  | "arc"
  | "verdict";

/** A value in a beat's words: an assertion whose function's result is shown, formatted, and which CI holds. */
export type Value = { a: Assertion; format?: "fixed0" | "fixed2" | "arcminDms" | "parts" };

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
  predict?: { choices: string[]; answer: string; key?: string };
  /**
   * Figures the words quote from the Rambam (R2 audit S3): [halacha id, a phrase of its Hebrew]. units.test.ts holds
   * each against content/sources. Kept out of the check runner so the main bundle does not carry the halachot.
   */
  quotes?: [string, string][];
  /** A beat whose words state no figure (plan 6: "Text only"). */
  textOnly?: true;
};

/** `example`: the evening a unit opens on when none other was chosen (Unit E: 2 Iyar 4938, 15:8). */
export type UnitInfo = { id: RambamUnit; chapters: string; beats: Beat[]; example?: number };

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
      fit: near("model.sunEquationFit", [], 0.5, 0.005, "max", "fixed2"),
      greatest: near("model.sunEquationFit", [], 119.29, 0.005, "greatestEquationOfConstruction", "arcminDms"),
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

/** The Moon's example: the night that begins Friday (the eve of Shabbat), 2 Iyar 4938 (15:8, 16:4, 16:19), day 29 (SPEC-RAMBAM 8.7, B1). */
export const MOON_EXAMPLE_N = 29;
const X = MOON_EXAMPLE_N;
const ex = (path: string, equals: number | string) => v("calendar.moonExample", [X], equals, path);

export const UNIT_E: Beat[] = [
  {
    id: "e1",
    ref: "14:1",
    halachot: ["kh.14.1"],
    light: ["carrier", "epicycle", "meanMoon", "moonBody", "earth"],
    lines: [],
    values: {
      moon: v("calendar.moonRow", ["moon", 1], "13°10′35″"),
      course: v("calendar.moonRow", ["course", 1], "13°03′54″"),
      radius: { a: { fn: "model.moonGeometry", args: [], near: 5.25, tol: 1e-9, path: "epicycle" }, format: "parts" },
      distance: { a: { fn: "model.moonGeometry", args: [], near: 58.6, tol: 1e-9, path: "tableDistance" }, format: "parts" },
    },
    checks: [],
    quotes: [["kh.14.1", "י\"ג מעלות וי' חלקים ול\"ה שניות"]],
  },
  {
    id: "e2",
    ref: "14:2–4",
    halachot: range(14, 2, 4),
    light: ["meanMoon", "moonBody", "epicycle", "carrier"],
    lines: ["dayCount", "moonRows"],
    values: {
      moon10: v("calendar.moonRow", ["moon", 10], "131°45′50″"),
      moon100: v("calendar.moonRow", ["moon", 100], "237°38′23″"),
      moon29: v("calendar.moonRow", ["moon", 29], "22°06′56″"),
      course10: v("calendar.moonRow", ["course", 10], "130°39′00″"),
      course29: v("calendar.moonRow", ["course", 29], "18°53′04″"),
      epochMoon: v("calendar.moonEpoch", ["moon"], "31°14′43″"),
      epochWithin: v("calendar.mazalOf", [31, 14, 43], "1°14′43″", "within"),
      epochCourse: v("calendar.moonEpoch", ["course"], "84°28′42″"),
    },
    checks: [eq("calendar.mazalOf", [31, 14, 43], 1, "sign")],
    quotes: [
      ["kh.14.4", "א' י\"ד מ\"ג"],
      ["kh.14.4", "פ\"ד כ\"ח מ\"ב"],
    ],
  },
  {
    id: "e3",
    ref: "14:5–6",
    halachot: range(14, 5, 6),
    light: ["meanMoon", "meanSunDir", "mazalot"],
    lines: ["moonMean"],
    values: {
      s0: v("calendar.seasonalAdj", [0], "0′"),
      s1: v("calendar.seasonalAdj", [30], "+15′"),
      s2: v("calendar.seasonalAdj", [90], "+30′"),
      s3: v("calendar.seasonalAdj", [150], "+15′"),
      s5: v("calendar.seasonalAdj", [220], "−15′"),
      s6: v("calendar.seasonalAdj", [270], "−30′"),
      s7: v("calendar.seasonalAdj", [320], "−15′"),
      meanSun: ex("meanSun", "35°38′33″"),
      sunset: ex("meanMoonSunset", "53°21′39″"),
      add: ex("seasonal", "+15′"),
      sighting: ex("meanMoon", "53°36′39″"),
    },
    checks: [eq("calendar.seasonalAdj", [180], "0′"), eq("calendar.seasonalAdj", [350], "0′")],
    quotes: [["kh.14.5", "מתחלת מזל תאומים עד תחלת מזל אריה. תוסיף על אמצע הירח ל' חלקים"]],
  },
  {
    id: "e4",
    ref: "15:1–3",
    halachot: range(15, 1, 3),
    light: ["meanSunDir", "meanMoon", "elong", "dblElong", "courseAdd", "epicycle"],
    lines: ["elong", "moonCourse"],
    values: {
      elong: ex("elong", "17°58′06″"),
      dbl: ex("dblElong", "35°56′12″"),
      add5: v("calendar.courseAdd", [5], 0),
      add6: v("calendar.courseAdd", [6], 1),
      add36: v("calendar.courseAdd", [36], 5),
      add63: v("calendar.courseAdd", [63], 9),
      fit: near("model.courseAddFit", [], 0.73, 0.005, "max", "fixed2"),
      tol: v("model.courseAddFit", [], 0.75, "tolerance"),
    },
    checks: [eq("calendar.courseAdd", [64], "none"), eq("model.courseAddFit", [], true, "ok")],
    quotes: [["kh.15.2", "מחמש מעלות עד ס\"ב מעלות"]],
  },
  {
    id: "e5",
    ref: "15:4–7",
    halachot: range(15, 4, 7),
    light: ["correctCourse", "moonEquation", "trueMoon", "meanMoon", "epicycle", "moonBody"],
    lines: ["moonCourse", "moonTrue"],
    values: {
      eq10: v("calendar.moonEquation", [10], "0°50′"),
      eq200: v("calendar.moonEquation", [200], "1°56′"),
      c120: v("calendar.moonEquation", [120], "4°40′"),
      c150: v("calendar.moonEquation", [150], "2°48′"),
      c170: v("calendar.moonEquation", [170], "0°59′"),
      maxAt: v("calendar.moonEquationGreatest", [], 100, "at"),
      max: v("calendar.moonEquationGreatest", [], "5°08′", "value"),
      greatest: near("model.moonEquationFit", [], 308.4, 0.005, "greatestEquationOfConstruction", "arcminDms"),
      fit: near("model.moonEquationFit", [], 2.17, 0.005, "max", "fixed2"),
      tol: v("model.moonEquationFit", [], 3, "tolerance"),
    },
    checks: [eq("calendar.moonEquation", [180], "0°00′"), eq("model.moonEquationFit", [], true, "ok")],
    predict: { choices: ["c90", "c100", "c180"], answer: "c100", key: "predictMoon" },
    quotes: [
      ["kh.15.6", "ק\"כ תהיה מנתו ד' מעלות וכ' חלקים"],
      ["kh.15.6", "ק\"נ תהיה מנתו שלש מעלות ומ\"ח חלקים"],
      ["kh.15.6", "ק\"ע תהיה מנתו מעלה אחת ונ\"ט חלקים"],
    ],
  },
  {
    id: "e6",
    ref: "15:8–9",
    halachot: range(15, 8, 9),
    light: ["meanSunDir", "meanMoon", "elong", "dblElong", "courseAdd", "correctCourse", "moonEquation", "trueMoon", "moonBody", "epicycle"],
    lines: ["dayCount", "moonMean", "elong", "moonCourse", "moonTrue"],
    values: {
      n: v("calendar.daysFromEpoch", [4938, 2, 2], X),
      meanSun: ex("meanSun", "35°38′33″"),
      meanMoon: ex("meanMoon", "53°36′39″"),
      meanCourse: ex("meanCourse", "103°21′46″"),
      elong: ex("elong", "17°58′06″"),
      dbl: ex("dblElong", "35°56′12″"),
      add: ex("courseAdd", 5),
      courseDeg: ex("correctCourseDeg", 108),
      equation: ex("equation", "5°01′"),
      trueMoon: ex("trueMoon", "48°35′39″"),
      within: ex("within", "18°36′"),
    },
    checks: [eq("calendar.moonExample", [X], 1, "sign"), eq("calendar.moonExample", [X], "subtract", "equationSign"), eq("calendar.weekdayOf", [4938, 2, 2], 5)],
    quotes: [
      ["kh.15.8", "המסלול הנכון ק\"פ מעלות וכ\"א חלקים"],
      ["kh.15.9", "שהוא ק\"ח"],
      ["kh.15.9", "מ\"ח מעלות ול\"ג חלקים ול\"ט שניות"],
      ["kh.15.9", "י\"ח מעלות ול\"ו חלקים"],
    ],
  },
  {
    id: "e7",
    ref: "16:1–6",
    halachot: range(16, 1, 6),
    light: ["inclined", "head", "tail"],
    lines: ["head"],
    values: {
      day: v("calendar.moonRow", ["node", 1], "0°03′11″"),
      hundred: v("calendar.moonRow", ["node", 100], "5°17′43″"),
      month: v("calendar.moonRow", ["node", 29], "1°32′09″"),
      epoch: v("calendar.moonEpoch", ["node"], "180°57′28″"),
      meanNode: ex("meanNode", "182°29′37″"),
      head: ex("head", "177°30′23″"),
      headWithin: ex("headWithin", "27°30′"),
      tailWithin: ex("tailWithin", "27°30′"),
    },
    checks: [eq("calendar.moonExample", [X], 5, "headSign"), eq("calendar.moonExample", [X], 11, "tailSign")],
    quotes: [
      ["kh.16.2", "ג' חלקים וי\"א שניות"],
      ["kh.16.5", "קע\"ז מעלות ול' חלקים וכ\"ג שניות"],
    ],
  },
  {
    id: "e8",
    ref: "16:7–19",
    halachot: range(16, 7, 19),
    light: ["inclined", "head", "tail", "latitude", "trueMoon"],
    lines: ["moonTrue", "head", "latitude"],
    values: {
      greatest: v("calendar.latitudeOf", [90], "5°00′", "value"),
      lat10: v("calendar.latitudeOf", [10], "0°52′", "value"),
      lat53: v("calendar.latitudeOf", [53], "3°59′", "value"),
      lat150: v("calendar.latitudeOf", [150], "2°30′", "value"),
      lat200: v("calendar.latitudeOf", [200], "1°43′", "value"),
      lat300: v("calendar.latitudeOf", [300], "4°20′", "value"),
      latCourse: ex("latCourse", "231°06′"),
      latCourseDeg: ex("latCourseDeg", 231),
      latitude: ex("latitude", "3°53′"),
      fit: near("model.latitudeFit", [], 0.44, 0.005, "max", "fixed2"),
    },
    checks: [
      eq("calendar.moonExample", [X], "south", "latitudeDir"),
      eq("calendar.latitudeOf", [150], "north", "dir"),
      eq("calendar.latitudeOf", [200], "south", "dir"),
      eq("calendar.latitudeOf", [180], "none", "dir"),
      eq("model.latitudeFit", [], true, "ok"),
    ],
    quotes: [
      ["kh.16.19", "רל\"א מעלות ו' חלקים"],
      ["kh.16.19", "שלש מעלות ונ\"ג חלקים"],
      ["kh.16.12", "שלש מעלות ונ\"ט חלקים"],
    ],
  },
];

/** The sighting's example: the same evening, 2 Iyar 4938 (17:13–14, 17:22), day 29 (SPEC-RAMBAM 8.7, B1). */
export const VIS_EXAMPLE_N = 29;
/** A second evening for the limits: 1 Adar 5781 (SPEC-RAMBAM vector B10), where the limits say it is not seen. */
export const VIS_LIMITS_N = 307855;
const fx = (path: string, equals: number | string) => v("calendar.visibilityExample", [VIS_EXAMPLE_N], equals, path);

export const UNIT_F: Beat[] = [
  {
    id: "f1",
    ref: "17:1–4",
    halachot: range(17, 1, 4),
    light: ["horizon", "visSun", "moonTrue", "long1", "lat1", "quick", "limits", "tonight"],
    lines: ["dayCount", "long1"],
    values: {
      sun: fx("trueSun", "37°09′"),
      moon: fx("trueMoon", "48°36′"),
      long1: fx("long1", "11°27′"),
      lat1: fx("lat1", "3°53′"),
      north9: v("calendar.quickRule", [1], 9, "lo"),
      north15: v("calendar.quickRule", [1], 15, "hi"),
      south10: v("calendar.quickRule", [4], 10, "lo"),
      south24: v("calendar.quickRule", [4], 24, "hi"),
    },
    checks: [eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "north", "half"), eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "south", "latDir"), eq("calendar.quickRule", [9], 9, "lo"), eq("calendar.quickRule", [8], 24, "hi")],
    quotes: [
      ["kh.17.3", "תשע מעלות בשוה או פחות"],
      ["kh.17.3", "יתר על ט\"ו מעלות"],
      ["kh.17.4", "עשר מעלות או פחות"],
      ["kh.17.4", "יתר על כ\"ד מעלות"],
    ],
  },
  {
    id: "f2",
    ref: "17:5–9",
    halachot: range(17, 5, 9),
    light: ["horizon", "visSun", "moonTrue", "moonSeen", "long1", "long2", "lat1", "lat2"],
    lines: ["long1", "parallax"],
    values: {
      taleh: v("calendar.longitudeParallax", [0], "0°59′"),
      shor: v("calendar.longitudeParallax", [1], "1°00′"),
      sartan: v("calendar.longitudeParallax", [3], "0°52′"),
      sartanPrinted: v("calendar.printedParallax", ["sartanLongitude"], "0°43′"),
      shorLat: v("calendar.latitudeParallax", [1], "0°10′"),
      deliLat: v("calendar.latitudeParallax", [10], "0°27′"),
      deliPrinted: v("calendar.printedParallax", ["deliLatitude"], "0°24′"),
      long2: fx("long2", "10°27′"),
      lat2: fx("lat2", "4°03′"),
    },
    checks: [eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "south", "lat2Dir"), eq("calendar.visibilityExample", [VIS_EXAMPLE_N], 1, "moonSign")],
    quotes: [
      ["kh.17.5", "במזל שור תגרע מן האורך מעלה אחת"],
      ["kh.17.5", "במזל סרטן תגרע מן האורך מ\"ג חלקים"],
      ["kh.17.8", "במזל שור י' חלקים"],
      ["kh.17.8", "במזל דלי כ\"ד חלקים"],
    ],
  },
  {
    id: "f3",
    ref: "17:10–11",
    halachot: range(17, 10, 11),
    light: ["horizon", "moonSeen", "long2", "lat2", "long3"],
    lines: ["circuit"],
    values: {
      fr10: v("calendar.circuitFraction", [10], "2/5"),
      fr48: v("calendar.circuitFraction", [48], "1/4"),
      fr90: v("calendar.circuitFraction", [90], "0"),
      moonIn: fx("moonWithin", "18°36′"),
      fraction: fx("circuitFraction", "1/4"),
      circuit: fx("circuit", "1°01′"),
      long3: fx("long3", "11°28′"),
    },
    checks: [eq("calendar.circuitFraction", [190], "2/5"), eq("calendar.circuitFraction", [228], "1/4")],
    quotes: [
      ["kh.17.10", "מעשר מעלות ממזל שור עד כ' ממנו או מעשר מעלות ממזל עקרב עד כ' ממנו תקח מן הרוחב השני רביעיתו"],
      ["kh.17.11", "אם הוא צפוני תגרע מעגל הירח הזה מן האורך השני"],
    ],
  },
  {
    id: "f4",
    ref: "17:12",
    halachot: ["kh.17.12"],
    light: ["horizon", "long3", "long4", "geo", "arc", "lat1"],
    lines: ["long4", "arc"],
    values: {
      taleh: v("calendar.fourthFraction", [0], "+1/6"),
      shor: v("calendar.fourthFraction", [1], "+1/5"),
      teomim: v("calendar.fourthFraction", [2], "+1/6"),
      sartan: v("calendar.fourthFraction", [3], "0"),
      betulah: v("calendar.fourthFraction", [5], "−1/3"),
      aryeh: v("calendar.fourthFraction", [4], "−1/5"),
    },
    checks: [eq("calendar.fourthFraction", [11], "+1/6"), eq("calendar.fourthFraction", [8], "0"), eq("calendar.fourthFraction", [6], "−1/3")],
    quotes: [
      ["kh.17.12", "אם יהיה האורך במזל דלי או במזל שור. תוסיף על האורך השלישי חמישיתו"],
      ["kh.17.12", "ותקח שני שלישיו לעולם"],
    ],
  },
  {
    id: "f5",
    ref: "17:13–14",
    halachot: range(17, 13, 14),
    light: ["horizon", "visSun", "moonTrue", "moonSeen", "long1", "long2", "lat2", "long3", "long4", "geo", "arc"],
    lines: ["long1", "parallax", "circuit", "long4", "arc"],
    values: {
      long1: fx("long1", "11°27′"),
      long2: fx("long2", "10°27′"),
      lat2: fx("lat2", "4°03′"),
      circuit: fx("circuit", "1°01′"),
      long3: fx("long3", "11°28′"),
      adj4: fx("adj4", "2°18′"),
      long4: fx("long4", "13°46′"),
      geo: fx("geo", "2°35′"),
      arc: fx("arc", "11°11′"),
    },
    checks: [eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "+1/5", "fourthFraction")],
    quotes: [
      ["kh.17.13", "י\"א מעלות וכ\"ז חלקים"],
      ["kh.17.13", "ד' מעלות וג' חלקים"],
      ["kh.17.14", "י\"ג מעלות ומ\"ו חלקים"],
      ["kh.17.14", "שתי מעלות ול\"ה חלקים"],
      ["kh.17.14", "ישאר לך י\"א מעלות וי\"א חלקים"],
    ],
  },
  {
    id: "f6",
    ref: "17:15–21",
    halachot: range(17, 15, 21),
    light: ["limits", "quick", "tonight", "arc", "long1"],
    lines: ["arc", "verdict"],
    predict: { choices: ["seen", "notSeen"], answer: "seen", key: "predictVis" },
    values: {
      never: v("calendar.arcRule", [], 9, "never"),
      always: v("calendar.arcRule", [], 14, "always"),
      l0arc: v("calendar.limit", [0], 9, "arcAbove"),
      l0: v("calendar.limit", [0], 13, "long1AtLeast"),
      l1arc: v("calendar.limit", [1], 10, "arcAbove"),
      l1: v("calendar.limit", [1], 12, "long1AtLeast"),
      l2arc: v("calendar.limit", [2], 11, "arcAbove"),
      l2: v("calendar.limit", [2], 11, "long1AtLeast"),
      l3arc: v("calendar.limit", [3], 12, "arcAbove"),
      l3: v("calendar.limit", [3], 10, "long1AtLeast"),
      l4arc: v("calendar.limit", [4], 13, "arcAbove"),
      l4: v("calendar.limit", [4], 9, "long1AtLeast"),
      arc: fx("arc", "11°11′"),
      long1: fx("long1", "11°27′"),
      b10arc: v("calendar.visibilityExample", [VIS_LIMITS_N], "10°03′", "arc"),
      b10long1: v("calendar.visibilityExample", [VIS_LIMITS_N], "10°41′", "long1"),
    },
    checks: [
      eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "VISIBLE", "verdict"),
      eq("calendar.visibilityExample", [VIS_LIMITS_N], "LIMITS", "stage"),
      eq("calendar.visibilityExample", [VIS_LIMITS_N], "NOT_VISIBLE", "verdict"),
      eq("calendar.daysFromEpoch", [5781, 12, 1], VIS_LIMITS_N),
      // The comparison the words state: the arc is in the second limit's band, and the first longitude misses it (R4 audit B1).
      eq("calendar.limitBand", [VIS_LIMITS_N], 1, "k"),
      eq("calendar.limitBand", [VIS_LIMITS_N], false, "meets"),
    ],
    quotes: [
      ["kh.17.15", "תשע מעלות או פחות אז אפשר שיראה"],
      ["kh.17.15", "יתר על י\"ד מעלות"],
      ["kh.17.17", "ויהיה האורך הראשון י\"ג מעלות או יותר"],
      ["kh.17.21", "ויהיה האורך הראשון תשע מעלות או יותר"],
    ],
  },
  {
    id: "f7",
    ref: "17:22",
    halachot: ["kh.17.22"],
    light: ["limits", "tonight", "arc", "long1"],
    lines: ["verdict"],
    values: {
      arc: fx("arc", "11°11′"),
      long1: fx("long1", "11°27′"),
      l2arc: v("calendar.limit", [2], 11, "arcAbove"),
      l2: v("calendar.limit", [2], 11, "long1AtLeast"),
      l3arc: v("calendar.limit", [3], 12, "arcAbove"),
    },
    // The "ten" of 17:22 is the transcription's word, held by the quote; the limit in play is the third (R4 audit S1).
    checks: [
      eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "LIMITS", "stage"),
      eq("calendar.visibilityExample", [VIS_EXAMPLE_N], "VISIBLE", "verdict"),
      eq("calendar.limitBand", [VIS_EXAMPLE_N], 2, "k"),
      eq("calendar.limitBand", [VIS_EXAMPLE_N], true, "meets"),
    ],
    quotes: [
      ["kh.17.22", "י\"א מעלות וי\"א חלקים"],
      ["kh.17.22", "י\"א מעלות וכ\"ז חלקים"],
      ["kh.17.22", "והיה האורך הראשון יתר על עשרה"],
      ["kh.17.22", "בין עשר עד ארבע עשרה"],
    ],
  },
  {
    id: "f8",
    ref: "17:23–24",
    halachot: range(17, 23, 24),
    light: [],
    lines: [],
    values: {},
    checks: [],
    textOnly: true,
  },
];

/** Units A–G in the learner's order (plan 6). Unit D has beats since R2, Unit E since R3, Unit F since R4. */
export const UNITS: UnitInfo[] = [
  { id: "a", chapters: "1–5", beats: [] },
  { id: "b", chapters: "6–8", beats: [] },
  { id: "c", chapters: "9–10", beats: [] },
  { id: "d", chapters: "11–13", beats: UNIT_D },
  { id: "e", chapters: "14–16", beats: UNIT_E, example: MOON_EXAMPLE_N },
  { id: "f", chapters: "17", beats: UNIT_F, example: VIS_EXAMPLE_N },
  { id: "g", chapters: "18–19", beats: [] },
];

export const unitBeats = (u: RambamUnit | null): Beat[] => UNITS.find((x) => x.id === u)?.beats ?? [];
