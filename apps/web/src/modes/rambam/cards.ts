/**
 * The cards behind every circle, point, angle and number of the Sun's diagram (plan 5.5 "Tap anything"): its
 * Hebrew name, what it is, the halacha that gives it, and its source chip (SPEC-RAMBAM-MODEL 9.2). A chip names a
 * commentary only when content/sources holds its passage (9.3); none is held yet, so the chips name the halacha
 * and, for the Sun's sizes, his table of 13:4.
 */
import { FULL, mod } from "@khu/calendar";
import { formatAngle } from "../calculator/format.ts";
import { formatApogee } from "./checks.ts";
import type { ItemTag, MoonView, SunView, VisView } from "./logic.ts";
import { CYCLE_LEAPS, dhpOf, dhpSign, pointSign, stepMonth, weekPoint, WEEK, type CalView, type TekufahView } from "./calLogic.ts";
import { monthOrder } from "@khu/calendar";
import { BAHARAD, DAY, MONTH } from "@khu/calendar";
import { fractionText } from "./checks.ts";

export const CARD_IDS = ["earth", "mazalot", "eccentric", "centre", "govah", "sunBody", "meanSun", "trueSun", "course", "equation"] as const;
export type CardId = (typeof CARD_IDS)[number];

type CardDef = {
  ref: string;
  halachot: string[];
  /** The tag at true proportions; `enlargedTag` once the diagram is enlarged. */
  tag: ItemTag;
  enlargedTag?: ItemTag;
  /** The card has a "sizes and limits" line (rambam.card.<id>.sizes). */
  sizes?: true;
  /** The card's text changes when enlarged (rambam.card.<id>.textEnlarged). */
  enlargedText?: true;
  /** This evening's figure, from the calendar. */
  value?: (s: SunView) => string;
};

export const CARDS: Record<CardId, CardDef> = {
  earth: { ref: "11:14", halachot: ["kh.11.14"], tag: "model" },
  mazalot: { ref: "11:7–9", halachot: ["kh.11.7", "kh.11.8", "kh.11.9"], tag: "model", sizes: true },
  eccentric: { ref: "11:13–15", halachot: ["kh.11.13", "kh.11.14", "kh.11.15"], tag: "model", enlargedTag: "illustration", sizes: true },
  centre: { ref: "11:13", halachot: ["kh.11.13"], tag: "model", enlargedTag: "illustration", sizes: true },
  govah: { ref: "12:2", halachot: ["kh.12.2"], tag: "model", sizes: true, value: (s) => formatApogee(s.v.apogee) },
  sunBody: { ref: "11:13–15", halachot: ["kh.11.13", "kh.13.1", "kh.13.2"], tag: "model", enlargedTag: "illustration", sizes: true, enlargedText: true },
  meanSun: { ref: "12:1–2", halachot: ["kh.12.1", "kh.12.2"], tag: "rambam", value: (s) => formatAngle(s.v.meanSun) },
  trueSun: { ref: "13:2", halachot: ["kh.13.2"], tag: "rambam", value: (s) => formatAngle(s.v.trueSun) },
  course: { ref: "13:1", halachot: ["kh.13.1"], tag: "rambam", value: (s) => `${formatApogee(s.v.sunCourse)} → ${s.v.sunCourseDeg}°` },
  equation: { ref: "13:2–8", halachot: ["kh.13.2", "kh.13.4", "kh.13.7"], tag: "rambam", enlargedText: true, value: (s) => formatAngle(s.v.sunEq, { seconds: false }) },
};

export const cardTag = (id: CardId, enlarged: boolean): ItemTag => (enlarged && CARDS[id].enlargedTag) || CARDS[id].tag;

/** The construction's miss tonight, at true proportions, as "42″" (SPEC-RAMBAM-MODEL 3.1; a Model figure). */
export const closureText = (s: SunView): string | null =>
  s.model.closureArcsec === null ? null : `${Math.round(Math.abs(s.model.closureArcsec))}″`;

/* ---------- the Moon's diagrams (Unit E) ---------- */

export const MOON_CARD_IDS = [
  "meanSunDir",
  "meanMoon",
  "elong",
  "dblElong",
  "carrier",
  "epicycle",
  "moonBody",
  "courseAdd",
  "correctCourse",
  "moonEquation",
  "trueMoon",
  "fullDeferent",
  "fullFarSide",
  "fullEquation",
  "fullMoon",
  "inclined",
  "head",
  "tail",
  "latitude",
] as const;
export type MoonCardId = (typeof MOON_CARD_IDS)[number];


type MoonCardDef = Omit<CardDef, "value" | "enlargedText"> & {
  /** This evening's figure, from the calendar; null on an evening the Rambam does not compute it. */
  value?: (m: MoonView) => string | null;
};

const ang = (a: number | undefined) => (a === undefined ? null : formatAngle(a));
const mins = (a: number | undefined) => (a === undefined ? null : formatAngle(Math.abs(a), { seconds: false }));

export const MOON_CARDS: Record<MoonCardId, MoonCardDef> = {
  meanSunDir: { ref: "15:1", halachot: ["kh.15.1"], tag: "rambam", value: (m) => ang(m.v.meanSun) },
  meanMoon: { ref: "14:1–6", halachot: ["kh.14.1", "kh.14.4", "kh.14.5", "kh.14.6"], tag: "rambam", value: (m) => ang(m.v.meanMoon) },
  elong: { ref: "15:1", halachot: ["kh.15.1"], tag: "rambam", value: (m) => ang(m.v.elong) },
  dblElong: { ref: "15:1–3", halachot: ["kh.15.1", "kh.15.2", "kh.15.3"], tag: "rambam", value: (m) => ang(m.v.dblElong) },
  carrier: { ref: "14:1", halachot: ["kh.14.1"], tag: "model", sizes: true },
  epicycle: { ref: "14:1", halachot: ["kh.14.1"], tag: "model", enlargedTag: "illustration", sizes: true },
  moonBody: { ref: "14:1; 15:4", halachot: ["kh.14.1", "kh.15.4"], tag: "model", enlargedTag: "illustration" },
  courseAdd: { ref: "15:3", halachot: ["kh.15.3"], tag: "rambam", value: (m) => (m.v.courseAdd === undefined ? null : `${m.v.courseAdd}°`) },
  correctCourse: {
    ref: "15:3–4",
    halachot: ["kh.15.3", "kh.15.4"],
    tag: "rambam",
    value: (m) => (m.v.correctCourse === undefined ? null : `${formatAngle(m.v.correctCourse)} → ${m.v.correctCourseDeg}°`),
  },
  moonEquation: { ref: "15:4–7", halachot: ["kh.15.4", "kh.15.6", "kh.15.7"], tag: "rambam", value: (m) => mins(m.v.moonEq) },
  trueMoon: { ref: "15:4", halachot: ["kh.15.4", "kh.15.9"], tag: "rambam", value: (m) => ang(m.v.trueMoon) },
  fullDeferent: { ref: "14:1", halachot: ["kh.14.1"], tag: "model", sizes: true },
  fullFarSide: { ref: "14:1", halachot: ["kh.14.1"], tag: "model" },
  // R3 audit B1: outside his evenings the equation drawn is Ptolemy's construction's, under its own name.
  fullEquation: { ref: "15:2; 15:4", halachot: ["kh.15.2", "kh.15.4"], tag: "model", value: (m) => mins(Math.round(Math.abs(m.full.equation) * 3600)) },
  // R3 audit S2: the Almagest's own Moon, and how far it stands from his true Moon tonight (SPEC-RAMBAM-MODEL 4.1).
  fullMoon: { ref: "15:4", halachot: ["kh.15.4"], tag: "model", value: (m) => (m.full.minusCalendarArcsec === undefined ? null : gapText(m.full.minusCalendarArcsec)) },
  inclined: { ref: "16:1", halachot: ["kh.16.1", "kh.16.9"], tag: "model", enlargedTag: "illustration", sizes: true },
  head: { ref: "16:1–5", halachot: ["kh.16.1", "kh.16.2", "kh.16.3", "kh.16.5"], tag: "rambam", value: (m) => ang(m.v.node ?? mod(FULL - m.meanNode, FULL)) },
  tail: { ref: "16:3; 16:6", halachot: ["kh.16.3", "kh.16.6"], tag: "rambam", value: (m) => ang(mod((m.v.node ?? mod(FULL - m.meanNode, FULL)) + FULL / 2, FULL)) },
  latitude: { ref: "16:8–19", halachot: ["kh.16.8", "kh.16.10", "kh.16.11", "kh.16.19"], tag: "rambam", value: (m) => mins(m.v.lat1) },
};

/** A gap in arcseconds as minutes and seconds, "3′42″". */
export const gapText = (arcsec: number): string => {
  const a = Math.round(Math.abs(arcsec));
  return `${Math.floor(a / 60)}′${String(a % 60).padStart(2, "0")}″`;
};

/** The "who states it" line: outside his evenings the Moon's place is the Almagest's (R3 audit S1; SPEC 9.2). */
export const moonCardWhoKey = (id: MoonCardId, m: MoonView | null): string =>
  id === "moonBody" && m && !m.ok ? "rambam.card.moonBody.whoOutside" : `rambam.card.${id}.who`;

export const isMoonCard = (id: AnyCardId): id is MoonCardId => (MOON_CARD_IDS as readonly string[]).includes(id);
export const moonCardTag = (id: MoonCardId, enlarged: boolean): ItemTag => (enlarged && MOON_CARDS[id].enlargedTag) || MOON_CARDS[id].tag;

/** The table construction's miss tonight, at true proportions (SPEC-RAMBAM-MODEL 4.4; a Model figure). */
export const moonClosureText = (m: MoonView): string | null =>
  m.table?.closureArcsec === null || m.table?.closureArcsec === undefined ? null : `${Math.round(Math.abs(m.table.closureArcsec))}″`;

/* ---------- will it be seen (Unit F, chapter 17) ---------- */

export const VIS_CARD_IDS = ["horizon", "visSun", "long1", "lat1", "parallax", "lat2", "circuit", "long3", "long4", "geo", "arc", "quickRules", "limits", "verdict"] as const;
export type VisCardId = (typeof VIS_CARD_IDS)[number];
/** Any card a diagram can open: the Sun's (the Earth and the mazalot are shared), the Moon's, or the sighting's. */
export type AnyCardId = CardId | MoonCardId | VisCardId | CalCardId;

type VisCardDef = { ref: string; halachot: string[]; tag: ItemTag; sizes?: true; value?: (m: VisView) => string | null };

const visMin = (a: number | undefined) => (a === undefined ? null : `${a < 0 ? "−" : ""}${formatAngle(Math.abs(a), { seconds: false })}`);
const ok = (m: VisView, f: (v: VisView["v"]) => string | null) => (m.ok ? f(m.v) : null);

export const VIS_CARDS: Record<VisCardId, VisCardDef> = {
  horizon: { ref: "17:3–4", halachot: ["kh.17.3", "kh.17.4"], tag: "illustration", sizes: true },
  visSun: { ref: "17:1", halachot: ["kh.17.1"], tag: "rambam", value: (m) => formatAngle(m.v.trueSunMin, { seconds: false }) },
  long1: { ref: "17:1", halachot: ["kh.17.1"], tag: "rambam", value: (m) => ok(m, (v) => visMin(v.long1)) },
  lat1: { ref: "17:2", halachot: ["kh.17.2"], tag: "rambam", value: (m) => ok(m, (v) => visMin(v.lat1 === undefined ? undefined : Math.abs(v.lat1))) },
  parallax: { ref: "17:5–6", halachot: ["kh.17.5", "kh.17.6"], tag: "rambam", value: (m) => ok(m, (v) => `${visMin(v.long1! - v.long2!)} → ${visMin(v.long2)}`) },
  lat2: { ref: "17:7–9", halachot: ["kh.17.7", "kh.17.8", "kh.17.9"], tag: "rambam", value: (m) => ok(m, (v) => visMin(v.lat2 === undefined ? undefined : Math.abs(v.lat2))) },
  circuit: { ref: "17:10", halachot: ["kh.17.10"], tag: "rambam", value: (m) => ok(m, (v) => `${fractionText(v.circuitFraction!)} → ${visMin(v.circuit)}`) },
  long3: { ref: "17:11", halachot: ["kh.17.11"], tag: "rambam", value: (m) => ok(m, (v) => visMin(v.long3)) },
  long4: { ref: "17:12", halachot: ["kh.17.12"], tag: "rambam", value: (m) => ok(m, (v) => `${fractionText(v.fourthFraction!, true)} → ${visMin(v.long4)}`) },
  geo: { ref: "17:12", halachot: ["kh.17.12"], tag: "rambam", value: (m) => ok(m, (v) => visMin(v.geo === undefined ? undefined : Math.abs(v.geo))) },
  arc: { ref: "17:12; 17:14", halachot: ["kh.17.12", "kh.17.14"], tag: "rambam", value: (m) => ok(m, (v) => visMin(v.arc)) },
  quickRules: { ref: "17:3–4", halachot: ["kh.17.3", "kh.17.4"], tag: "rambam" },
  limits: { ref: "17:15–21", halachot: ["kh.17.15", "kh.17.16", "kh.17.17", "kh.17.18", "kh.17.19", "kh.17.20", "kh.17.21"], tag: "rambam" },
  verdict: { ref: "17:22", halachot: ["kh.17.22"], tag: "rambam", value: (m) => (m.ok ? m.v.verdict : null) },
};

export const isVisCard = (id: AnyCardId): id is VisCardId => (VIS_CARD_IDS as readonly string[]).includes(id);
export const visCardTag = (id: VisCardId): ItemTag => VIS_CARDS[id].tag;

/* ---------- the fixed calendar and the tekufot (Units B and C, chapters 6–10) ---------- */

export const CAL_CARD_IDS = ["weekRing", "molad", "moladStep", "baharad", "cycleWheel", "leapYear", "gates", "monthTicks", "tShmuel", "tAda", "tGap", "tTrue"] as const;
export type CalCardId = (typeof CAL_CARD_IDS)[number];
/**
 * What a card of Units B and C reads: the rings' year and month, and which point was tapped: the quarter of a
 * tekufah (0 Nisan, 1 Tammuz, 2 Tishrei, 3 Tevet) and whether it was the previous molad (R5 audit S4).
 */
export type CalPick = { q: number; prev: boolean };
export type CalState = { cal: CalView; tek: TekufahView; pick?: CalPick };
const pickOf = (s: CalState): CalPick => s.pick ?? { q: 0, prev: false };
type CalCardDef = { ref: string; halachot: string[]; tag: ItemTag; value?: (s: CalState) => string | null };

export const CAL_CARDS: Record<CalCardId, CalCardDef> = {
  weekRing: { ref: "6:2; 6:9", halachot: ["kh.6.2", "kh.6.9"], tag: "rambam" },
  molad: { ref: "6:3; 6:6", halachot: ["kh.6.3", "kh.6.6", "kh.6.15"], tag: "rambam", value: (s) => pointSign(pickOf(s).prev && s.cal.prev ? s.cal.prev : s.cal.molad) },
  moladStep: { ref: "6:5–6", halachot: ["kh.6.5", "kh.6.6"], tag: "rambam", value: () => dhpSign(dhpOf(MONTH % WEEK)) },
  baharad: { ref: "6:8; 6:13", halachot: ["kh.6.8", "kh.6.13"], tag: "rambam", value: () => pointSign(weekPoint(BAHARAD)) },
  cycleWheel: { ref: "6:10–13", halachot: ["kh.6.10", "kh.6.11", "kh.6.12", "kh.6.13"], tag: "rambam" },
  leapYear: { ref: "6:11", halachot: ["kh.6.11"], tag: "rambam", value: () => CYCLE_LEAPS.join(", ") },
  gates: { ref: "7:1–6", halachot: ["kh.7.1", "kh.7.2", "kh.7.3", "kh.7.4", "kh.7.5", "kh.7.6"], tag: "rambam" },
  monthTicks: { ref: "8:4–6", halachot: ["kh.8.4", "kh.8.5", "kh.8.6"], tag: "rambam" },
  tShmuel: { ref: "9:1–4", halachot: ["kh.9.1", "kh.9.2", "kh.9.3", "kh.9.4"], tag: "rambam", value: (s) => s.tek.shmuel.signs[pickOf(s).q]! },
  tAda: { ref: "10:1–5", halachot: ["kh.10.1", "kh.10.2", "kh.10.3", "kh.10.5"], tag: "rambam", value: (s) => s.tek.ada.signs[pickOf(s).q]! },
  tGap: { ref: "10:6", halachot: ["kh.10.6"], tag: "rambam", value: (s) => (Math.abs(s.tek.gapParts) / DAY).toFixed(2) },
  tTrue: { ref: "10:7", halachot: ["kh.10.7"], tag: "rambam" },
};

/**
 * What a calendar card's figure is the figure of (R5 audit S3–S4; re-check N1–N2): which molad of which month and
 * year, which quarter's tekufah of the year the calendar computes it for, or his example of 6:7, which has no year.
 * The words come from the locale; this says only what they name, so a test can hold the figure to the name.
 */
export type CalName =
  | { kind: "molad"; month: number; leap: boolean; year: number }
  | { kind: "prevMolad"; month: number; leap: boolean; year: number }
  | { kind: "exampleMolad"; month: number; leap: boolean }
  | { kind: "examplePrev"; month: number; leap: boolean }
  | { kind: "tekufah"; who: "shmuel" | "ada"; q: number; year: number }
  | { kind: "gap"; year: number };

export function calName(id: CalCardId, s: CalState): CalName | null {
  const pick = pickOf(s);
  switch (id) {
    case "molad": {
      const c = s.cal;
      if (c.example) {
        if (pick.prev && c.prev) return { kind: "examplePrev", month: ((c.month + 10) % 12) + 1, leap: false };
        return { kind: "exampleMolad", month: c.month, leap: false };
      }
      if (pick.prev && c.prev) {
        const b = stepMonth(c.year, c.k, -1);
        return { kind: "prevMolad", month: monthOrder(b.year)[b.k]!, leap: monthOrder(b.year).length === 13, year: b.year };
      }
      return { kind: "molad", month: c.month, leap: c.leap, year: c.year };
    }
    case "tShmuel":
    case "tAda": {
      const h = id === "tShmuel" ? s.tek.shmuel : s.tek.ada;
      return { kind: "tekufah", who: id === "tShmuel" ? "shmuel" : "ada", q: pick.q, year: h.years[pick.q] ?? s.tek.year };
    }
    case "tGap":
      return { kind: "gap", year: s.tek.year };
    default:
      return null;
  }
}

export const isCalCard = (id: AnyCardId): id is CalCardId => (CAL_CARD_IDS as readonly string[]).includes(id);
export const calCardTag = (id: CalCardId): ItemTag => CAL_CARDS[id].tag;
