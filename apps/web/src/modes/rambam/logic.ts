/**
 * The Rambam section's logic (RAMBAM-SECTION-PLAN 5; SPEC-RAMBAM-MODEL 3, 8, 9), pure: the section's day clock,
 * the Rambam's rows as the calendar holds them, the Sun's figures for an evening, dragging the mean Sun to another
 * evening, and the honesty tag of what is on screen. Every figure shown as the Rambam's comes from
 * packages/calendar; packages/rambam-model only says where to draw.
 */
import {
  DEG,
  EPOCH_EDAY,
  COURSE_ADD,
  FULL,
  LATITUDE,
  LATITUDE_PARALLAX,
  LIMITS,
  MIN,
  MOON_EQ,
  SEASONAL,
  SUN_EQ,
  apogeeThirds,
  edayToHebrew,
  equation,
  hebrewToEday,
  meanPositions,
  mod,
  visibilityForN,
  type VisibilityResult,
} from "@khu/calendar";
import {
  inclinedModel,
  moonFullModel,
  moonTableModel,
  sunModel,
  type Enlarge,
  type InclinedModel,
  type MoonFullModel,
  type MoonTableModel,
  type SunModel,
} from "@khu/rambam-model";
import { RAMBAM_MAX_N } from "../../url.ts";

/** The calendar's periods for the mean motions, largest first (SPEC-RAMBAM decision D1): the Rambam's rows. */
export const PERIODS = [10000, 1000, 100, 29, 10, 1] as const;
export type Period = (typeof PERIODS)[number];

/** The enlarged view of the Sun (SPEC-RAMBAM-MODEL 8): the eccentricity six times its size. */
export const ENLARGE_SUN: Enlarge = { sun: 6, moon: 1, tilt: 1 };
export const TRUE_SCALE: Enlarge = { sun: 1, moon: 1, tilt: 1 };

export const clampN = (n: number) => Math.max(0, Math.min(RAMBAM_MAX_N, Math.round(n)));

/* ---------- the section's day clock ---------- */

/** The day number N of the evening that begins a Hebrew date, or null if there is no such date or it is before the epoch. */
export function nFromHebrew(y: number, m: number, d: number): number | null {
  if (![y, m, d].every(Number.isInteger)) return null;
  let eday: number;
  try {
    eday = hebrewToEday(y, m, d);
  } catch {
    return null;
  }
  const n = eday - EPOCH_EDAY;
  return n >= 0 && n <= RAMBAM_MAX_N ? n : null;
}

/** The Hebrew date whose evening is day N, and the weekday of that date (0 Sunday … 6 Shabbat). */
export function eveningOfN(n: number): { y: number; m: number; d: number; weekday: number } {
  const eday = EPOCH_EDAY + n;
  const h = edayToHebrew(eday);
  return { y: h.y, m: h.m, d: h.d, weekday: mod(eday, 7) };
}

/** The days of the Hebrew year (Tishrei to Elul) that holds evening N, clipped at the epoch: the slider's range. */
export function yearWindow(n: number): { start: number; end: number } {
  const y = edayToHebrew(EPOCH_EDAY + n).y;
  const start = Math.max(0, hebrewToEday(y, 7, 1) - EPOCH_EDAY);
  const end = Math.min(RAMBAM_MAX_N, hebrewToEday(y + 1, 7, 1) - EPOCH_EDAY - 1);
  return { start, end };
}

/* ---------- the rows of 12:1–2, as the calendar holds them ---------- */

/** The mean Sun's motion in `days` days, arcseconds, with whole circles removed (12:1). */
export function sunRow(days: number): number {
  return mod(meanPositions(days).meanSun - meanPositions(0).meanSun, FULL);
}

/** The govah's motion in `days` days, in thirds (12:2: 1½″ in ten days). */
export function apogeeRow(days: number): number {
  return apogeeThirds(days) - apogeeThirds(0);
}

/** N as the Rambam's rows add it up: so many 10,000s, 1,000s, 100s, 29s, 10s and single days (D1). */
export function decompose(n: number): { period: Period; count: number }[] {
  let rest = n;
  return PERIODS.map((period) => {
    const count = Math.floor(rest / period);
    rest -= count * period;
    return { period, count };
  }).filter((x) => x.count > 0);
}

/** The mean Sun of evening N built from the epoch and the rows (12:2): the parts and their total, arcseconds. */
export function meanSunSum(n: number): { epoch: number; parts: { period: Period; count: number; value: number }[]; total: number } {
  const epoch = meanPositions(0).meanSun;
  const parts = decompose(n).map((p) => ({ ...p, value: mod(p.count * sunRow(p.period), FULL) }));
  const total = mod(parts.reduce((a, p) => a + p.value, epoch), FULL);
  return { epoch, parts, total };
}

/** Which mazal a longitude falls in (11:8–9): 0 Taleh … 11 Dagim, and how far into it, arcseconds. */
export function mazalOf(arcsec: number): { sign: number; within: number } {
  const a = mod(arcsec, FULL);
  return { sign: Math.floor(a / (30 * DEG)), within: a % (30 * DEG) };
}

/** The Rambam's equation for a course in whole degrees (13:4–8), arcseconds, as the calendar reads the table. */
export const sunEquationOf = (courseDeg: number) => equation(SUN_EQ, courseDeg <= 180 ? courseDeg : 360 - courseDeg) * 60;

/**
 * The true Sun's motion over ten evenings centred on a course of `courseDeg`, arcseconds: the ten days' row of 12:1
 * with the equation at 5° before and 5° after. Seen from the Earth the Sun moves slowest near the govah and fastest
 * opposite it. The course itself grows by 9.86° in ten evenings, so real evenings differ from this by a few seconds.
 */
export function trueSunTenDays(courseDeg: number): number {
  // One stretch, pinned (R2 audit S2): ten evenings whose course runs from 5° before `courseDeg` to 5° after, read
  // from the table of 13:4 by whole degrees. Below 180° the equation is subtracted, above it added (13:2-3).
  const before = mod(courseDeg - 5, 360);
  const after = mod(courseDeg + 5, 360);
  const signed = (c: number) => (c === 0 || c === 180 ? 0 : c < 180 ? -sunEquationOf(c) : sunEquationOf(c));
  return sunRow(10) + signed(after) - signed(before);
}

/* ---------- one evening's Sun ---------- */

export type SunView = { n: number; v: VisibilityResult; model: SunModel; enlarged: boolean };

export function sunView(n: number, enlarged: boolean): SunView {
  const v = visibilityForN(n);
  return { n, v, model: sunModel(v, enlarged ? ENLARGE_SUN : TRUE_SCALE), enlarged };
}

/** The mean Sun's daily motion, degrees (12:1: 0°59′08″). */
export const DAILY_SUN_DEG = sunRow(1) / DEG;
const wrap180 = (x: number) => mod(x + 180, 360) - 180;

/**
 * Dragging the mean Sun round its circle chooses another evening (plan 5.5; SPEC-RAMBAM-MODEL 9.4): the evening
 * near N whose mean Sun is closest to the dragged direction `deg`. Every figure is then the calendar's again.
 */
export function nForMeanSun(deg: number, n: number): number {
  const at = (k: number) => meanPositions(k).meanSun / DEG;
  const k = n + Math.round(wrap180(deg - at(n)) / DAILY_SUN_DEG);
  let best = clampN(k);
  for (const c of [k - 1, k + 1].map(clampN)) if (Math.abs(wrap180(at(c) - deg)) < Math.abs(wrap180(at(best) - deg))) best = c;
  return best;
}

/* ---------- honesty (SPEC-RAMBAM-MODEL 9; ARCHITECTURE 6.6) ---------- */

export type Layers = { mazalot: boolean; circles: boolean; arcs: boolean; labels: boolean };
export const DEFAULT_LAYERS: Layers = { mazalot: true, circles: true, arcs: true, labels: true };

export type ItemTag = "rambam" | "model" | "illustration";
/** One thing on screen and the tag it carries; `why` is an i18n key under rambam.why. */
export type TagItem = { tag: ItemTag; why: string };

/** What the Sun's diagram has on screen, with each item's tag. `figures`: the arithmetic and the numbers are showing. */
export function sunItems(layers: Layers, enlarged: boolean, figures: boolean): TagItem[] {
  const items: TagItem[] = [];
  // Enlarged, the equation and the true Sun are drawn to the moved body, not at his angles (SPEC-RAMBAM-MODEL 8 rule 3).
  if (figures || layers.arcs) items.push({ tag: "rambam", why: enlarged && layers.arcs ? "figuresEnlarged" : "figures" });
  if (layers.mazalot) items.push({ tag: "model", why: "mazalot" });
  if (layers.circles) items.push({ tag: "model", why: "eccentric" }, { tag: "model", why: "govah" }, { tag: "model", why: "sunBody" });
  if (enlarged && (layers.circles || layers.arcs)) items.push({ tag: "illustration", why: "enlarged" });
  return items;
}

const ORDER: ItemTag[] = ["rambam", "model", "illustration"];
/**
 * The section's tags: "The Rambam's calculation" stands beside the others and is never merged with them
 * (ARCHITECTURE 6.6); of the drawn items the weakest sets the tag (Model, or Illustration once anything is enlarged).
 * The list, weakest first, is what pressing the tag shows.
 */
export function sectionTag(items: readonly TagItem[]): { rambam: boolean; drawn: "model" | "illustration" | null; list: TagItem[] } {
  const list = [...items].sort((a, b) => ORDER.indexOf(b.tag) - ORDER.indexOf(a.tag));
  const drawn = items.some((i) => i.tag === "illustration") ? "illustration" : items.some((i) => i.tag === "model") ? "model" : null;
  return { rambam: items.some((i) => i.tag === "rambam"), drawn, list };
}

/* ---------- the Moon (chapters 14–16; SPEC-RAMBAM-MODEL 4, 5, 8) ---------- */

/** The enlarged view of the Moon (SPEC-RAMBAM-MODEL 8): the small circle twice its size, the tilt three times. */
export const ENLARGE_MOON: Enlarge = { sun: 1, moon: 2, tilt: 3 };

/** The three mean motions of chapters 14 and 16, as the calendar holds them. */
export const MOON_FIELDS = { moon: "meanMoon", course: "meanCourse", node: "meanNode" } as const;
export type MoonRow = keyof typeof MOON_FIELDS;

/** A mean motion of the Moon in `days` days, arcseconds, with whole circles removed (14:1–3, 16:2). */
export function moonRow(which: MoonRow, days: number): number {
  const f = MOON_FIELDS[which];
  return mod(meanPositions(days)[f] - meanPositions(0)[f], FULL);
}

/** The adjustment of 14:5 for a mean Sun of `sunDeg` degrees, minutes (the calendar's SEASONAL rows). */
export const seasonalOf = (sunDeg: number): number => SEASONAL.find(([hi]) => sunDeg < hi)![1];

/** The degrees added to the mean course for a double elongation of `dblDeg` whole degrees (15:3), or null past 63°. */
export const courseAddOf = (dblDeg: number): number | null => COURSE_ADD.find(([hi]) => dblDeg <= hi)?.[1] ?? null;

/** The Moon's equation for a correct course in whole degrees (15:4–7), arcseconds, as the calendar reads the table. */
export const moonEquationOf = (courseDeg: number) => equation(MOON_EQ, courseDeg <= 180 ? courseDeg : 360 - courseDeg) * 60;

/** The Moon's latitude for a latitude course in whole degrees (16:10–18), arcseconds, signed north positive. */
export function latitudeOf(courseDeg: number): number {
  const c = mod(courseDeg, 360);
  const [r, dir] = c <= 90 ? [c, 1] : c <= 180 ? [180 - c, 1] : c <= 270 ? [c - 180, -1] : [360 - c, -1];
  return dir * equation(LATITUDE, r) * 60;
}

export type MoonView = {
  n: number;
  v: VisibilityResult;
  enlarged: boolean;
  /** The Rambam carries the calculation through to the true Moon on this evening (status OK). */
  ok: boolean;
  table: MoonTableModel | null;
  full: MoonFullModel;
  inclined: InclinedModel | null;
  meanNode: number;
  /** The head, degrees: the calendar's figure (360° less the mean node, 16:3). */
  headDeg: number;
  /** Where the Moon is drawn, degrees: his true Moon when he computes it, the full construction's otherwise. */
  moonLon: number;
  /** Its latitude, degrees, north positive: his, or the tilted circle's outside his window. */
  moonLat: number;
};

export function moonView(n: number, enlarged: boolean): MoonView {
  const v = visibilityForN(n);
  const e = enlarged ? ENLARGE_MOON : TRUE_SCALE;
  const meanNode = meanPositions(n).meanNode;
  const table = moonTableModel(v, e);
  const full = moonFullModel(v, meanNode, e);
  const inclined = inclinedModel(v, e);
  const headDeg = mod(FULL - meanNode, FULL) / DEG;
  const ok = v.status === "OK";
  return {
    n,
    v,
    enlarged,
    ok,
    table,
    full,
    inclined,
    meanNode,
    headDeg,
    moonLon: ok ? v.trueMoon! / DEG : full.longitude,
    moonLat: ok ? v.lat1! / DEG : full.latitude / (enlarged ? ENLARGE_MOON.tilt : 1),
  };
}

/** The mean Moon's daily motion, degrees (14:1: 13°10′35″). */
export const DAILY_MOON_DEG = moonRow("moon", 1) / DEG;

/**
 * Dragging the Moon round the Earth chooses another evening, as the Sun's drag does: the evening near N whose mean
 * Moon at the time of sighting is closest to the dragged direction `deg`. Every figure is then the calendar's again.
 */
export function nForMeanMoon(deg: number, n: number): number {
  const at = (k: number) => visibilityForN(k).meanMoon / DEG;
  const k = n + Math.round(wrap180(deg - at(n)) / DAILY_MOON_DEG);
  let best = clampN(k);
  for (const c of [k - 1, k + 1].map(clampN)) if (Math.abs(wrap180(at(c) - deg)) < Math.abs(wrap180(at(best) - deg))) best = c;
  return best;
}

export type MoonLayers = Layers & { full: boolean };
/** The full construction is off by default (RAMBAM-SECTION-PLAN 5.1): it is not in the Rambam's text. */
export const DEFAULT_MOON_LAYERS: MoonLayers = { ...DEFAULT_LAYERS, full: false };

/** What Unit E has on screen, with each item's tag (SPEC-RAMBAM-MODEL 9; ARCHITECTURE 6.6). */
export function moonItems(layers: MoonLayers, view: { ok: boolean; enlarged: boolean }, figures: boolean, spheres3d: boolean): TagItem[] {
  const items: TagItem[] = [];
  // Outside his evenings he gives no equation or true Moon, so no angle is drawn at his figure (R3 audit B1).
  if (figures || layers.arcs) items.push({ tag: "rambam", why: !view.ok ? "moonFiguresOutside" : view.enlarged && layers.arcs ? "moonFiguresEnlarged" : "moonFigures" });
  // Outside the evenings he computes, the Moon is placed by the full construction (SPEC-RAMBAM-MODEL 4.3).
  if (!view.ok) items.push({ tag: "model", why: "moonOutside" });
  if (layers.mazalot) items.push({ tag: "model", why: "mazalot" });
  if (layers.circles) items.push({ tag: "model", why: "moonCircles" });
  if (layers.full) items.push({ tag: "model", why: "moonFull" });
  items.push({ tag: "model", why: "inclined" });
  if (view.enlarged) items.push({ tag: "illustration", why: "moonEnlarged" });
  if (spheres3d) items.push({ tag: "model", why: "circles3d" }, { tag: "illustration", why: "shells" });
  return items;
}

/* ---------- will it be seen (chapter 17) ---------- */

/** The Moon is in the half from Capricorn to Gemini, where the quick rules are 9° and 15° (17:3–4). */
const inNorthHalf = (sign: number) => sign >= 9 || sign <= 2;

/** The quick rules of 17:3–4 in whole degrees: at `lo` or less never seen, above `hi` always seen. */
export const quickRuleOf = (north: boolean) => (north ? { lo: 9, hi: 15 } : { lo: 10, hi: 24 });
/** 17:15: an arc of vision of `never`° or less is not seen; above `always`° it is seen; between, the limits decide. */
export const ARC_RULE = { never: 9, always: 14 } as const;

export type VisVerdict = { stage: "QUICK_RULE" | "ARC" | "LIMITS"; verdict: "VISIBLE" | "NOT_VISIBLE" };

/**
 * The verdict of 17:3–4 and 17:15–21 for a first longitude and an arc of vision in whole minutes, as the calendar
 * gives it (unitF.test.ts holds the two together over thousands of evenings). The limits chart is drawn from this.
 */
export function verdictAt(long1Min: number, arcMin: number, north: boolean): VisVerdict {
  const { lo, hi } = quickRuleOf(north);
  if (long1Min <= lo * 60) return { stage: "QUICK_RULE", verdict: "NOT_VISIBLE" };
  if (long1Min > hi * 60) return { stage: "QUICK_RULE", verdict: "VISIBLE" };
  if (arcMin <= ARC_RULE.never * 60) return { stage: "ARC", verdict: "NOT_VISIBLE" };
  if (arcMin > ARC_RULE.always * 60) return { stage: "ARC", verdict: "VISIBLE" };
  const seen = LIMITS.some((l) => arcMin > l.arcAbove * 60 && long1Min >= l.long1AtLeast * 60);
  return { stage: "LIMITS", verdict: seen ? "VISIBLE" : "NOT_VISIBLE" };
}

/**
 * The limits chart's extent, degrees: first longitude across, arc of vision up. It holds the point of about 96 of
 * every 100 evenings the Rambam computes (r4audit.test.ts); the rest are drawn at its edge, and the note says so.
 */
export const CHART = { xMin: -5, xMax: 40, yMin: -10, yMax: 35 } as const;
export type Rect = { x0: number; x1: number; y0: number; y1: number };

/** The region "will be seen" of the limits chart, as rectangles in degrees (first longitude x, arc y). */
export function limitsRegions(north: boolean): Rect[] {
  const { lo, hi } = quickRuleOf(north);
  const rects: Rect[] = [{ x0: hi, x1: CHART.xMax, y0: CHART.yMin, y1: CHART.yMax }];
  rects.push({ x0: lo, x1: hi, y0: ARC_RULE.always, y1: CHART.yMax });
  for (const l of LIMITS) {
    const x0 = Math.max(lo, l.long1AtLeast);
    if (x0 < hi) rects.push({ x0, x1: hi, y0: l.arcAbove, y1: ARC_RULE.always });
  }
  return rects;
}

export type VisView = {
  n: number;
  v: VisibilityResult;
  /** The Rambam carries the calculation through chapter 17 on this evening (status OK). */
  ok: boolean;
  /** The Moon in Capricorn … Gemini (quick rules 9° and 15°); null when he does not reach the Moon's place. */
  north: boolean | null;
};

export function visView(n: number): VisView {
  const v = visibilityForN(n);
  const ok = v.status === "OK";
  return { n, v, ok, north: ok ? inNorthHalf(v.moonSign!) : null };
}

/**
 * Dragging the Moon along the Sun's road chooses another evening: among the evenings a few days either side of N
 * that the Rambam computes, the one whose first longitude is nearest `deg`. Every figure is then the calendar's.
 */
export function nForLong1(deg: number, n: number): number {
  let best = n;
  let bestGap = Infinity;
  for (let k = -3; k <= 3; k++) {
    const c = clampN(n + k);
    const v = visibilityForN(c);
    if (v.status !== "OK") continue;
    const gap = Math.abs(v.long1! / DEG - deg);
    if (gap < bestGap - 1e-9) [best, bestGap] = [c, gap];
  }
  return best;
}

export type Direction = "north" | "south" | "none";
const dirOf = (a: number): Direction => (a > 0 ? "north" : a < 0 ? "south" : "none");

/**
 * The second latitude as 17:7–8 work it: the change of sight is the table's figure for the Moon's mazal, subtracted
 * from a north latitude and added to a south one. A small north latitude may come out south (SPEC-RAMBAM decision
 * D5). Sizes in seconds, with their directions; the calendar's own lat1 and lat2 are the signed forms.
 */
export function latitudeStep(v: VisibilityResult): { lat1: number; lat1Dir: Direction; op: "−" | "+"; latp: number; lat2: number; lat2Dir: Direction } {
  const latp = LATITUDE_PARALLAX[v.moonSign!]! * MIN;
  return { lat1: Math.abs(v.lat1!), lat1Dir: dirOf(v.lat1!), op: v.lat1! < 0 ? "+" : "−", latp, lat2: Math.abs(v.lat2!), lat2Dir: dirOf(v.lat2!) };
}

export type VisLayers = { steps: boolean; region: boolean; labels: boolean };
export const DEFAULT_VIS_LAYERS: VisLayers = { steps: true, region: true, labels: true };

/** What Unit F has on screen, with each item's tag (SPEC-RAMBAM-MODEL 9; ARCHITECTURE 6.6). */
export function visItems(layers: VisLayers, view: { ok: boolean }): TagItem[] {
  const items: TagItem[] = [{ tag: "rambam", why: view.ok ? "visFigures" : "visOutside" }];
  if (layers.region) items.push({ tag: "rambam", why: "limitsChart" });
  // The western horizon is a sketch: the slope of the Sun's road and the Sun's depth are the app's choice.
  items.push({ tag: "illustration", why: "horizonSketch" });
  return items;
}
