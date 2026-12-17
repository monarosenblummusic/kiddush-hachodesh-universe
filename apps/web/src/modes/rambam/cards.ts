/**
 * The cards behind every circle, point, angle and number of the Sun's diagram (plan 5.5 "Tap anything"): its
 * Hebrew name, what it is, the halacha that gives it, and its source chip (SPEC-RAMBAM-MODEL 9.2). A chip names a
 * commentary only when content/sources holds its passage (9.3); none is held yet, so the chips name the halacha
 * and, for the Sun's sizes, his table of 13:4.
 */
import { FULL, mod } from "@khu/calendar";
import { formatAngle } from "../calculator/format.ts";
import { formatApogee } from "./checks.ts";
import type { ItemTag, MoonView, SunView } from "./logic.ts";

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
/** Any card a diagram can open: the Sun's (the Earth and the mazalot are shared) or the Moon's. */
export type AnyCardId = CardId | MoonCardId;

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
