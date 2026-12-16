/**
 * The cards behind every circle, point, angle and number of the Sun's diagram (plan 5.5 "Tap anything"): its
 * Hebrew name, what it is, the halacha that gives it, and its source chip (SPEC-RAMBAM-MODEL 9.2). A chip names a
 * commentary only when content/sources holds its passage (9.3); none is held yet, so the chips name the halacha
 * and, for the Sun's sizes, his table of 13:4.
 */
import { formatAngle } from "../calculator/format.ts";
import { formatApogee } from "./checks.ts";
import type { ItemTag, SunView } from "./logic.ts";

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
