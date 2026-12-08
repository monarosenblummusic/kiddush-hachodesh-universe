/** Mode, date, focus, distance and language mirrored to the address bar (ARCHITECTURE 6.1). */
import { z } from "zod";
import { hebrewToEday } from "@khu/calendar";
import { BODIES } from "@khu/ephemeris";
import { jdFromDate } from "@khu/time";
import { JD_MAX, JD_MIN } from "./world/clock.ts";
import { MAX_DISTANCE_M, MIN_DISTANCE_M } from "./world/camera.ts";

export const FOCI = BODIES;
export type FocusId = (typeof FOCI)[number];
export const LANGS = ["he", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const MODES = ["explore", "calculator"] as const;
export type Mode = (typeof MODES)[number];

export type HebrewDate = { y: number; m: number; d: number };
/** `hdate` is the Calculator's date: the Hebrew date whose evening is calculated. */
export type View = { mode: Mode; jd: number; focus: FocusId; distanceMeters: number; lang: Lang; hdate?: HebrewDate };

/** "4938-2-2" → { y: 4938, m: 2, d: 2 }, or undefined if no such Hebrew date exists. */
export function parseHebrewDate(raw: string | null): HebrewDate | undefined {
  if (raw === null) return undefined;
  const m = /^(\d{1,4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
  if (!m) return undefined;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  try {
    hebrewToEday(y, mo, d);
    return { y, m: mo, d };
  } catch {
    return undefined;
  }
}

const fields = {
  mode: z.enum(MODES),
  jd: z.coerce.number().finite().min(JD_MIN).max(JD_MAX),
  focus: z.enum(FOCI),
  dist: z.coerce.number().finite().min(MIN_DISTANCE_M).max(MAX_DISTANCE_M),
  lang: z.enum(LANGS),
};

export const DEFAULT_VIEW: View = {
  mode: "explore",
  jd: jdFromDate(new Date()),
  focus: "Earth",
  distanceMeters: 1.6e9,
  lang: "en",
};

function pick<T>(schema: z.ZodType<T>, raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  const r = schema.safeParse(raw);
  return r.success ? r.data : fallback;
}

export function parseView(search: string, defaults: View): View {
  const p = new URLSearchParams(search);
  return {
    mode: pick(fields.mode, p.get("mode"), defaults.mode),
    jd: pick(fields.jd, p.get("jd"), defaults.jd),
    focus: pick(fields.focus, p.get("focus"), defaults.focus),
    distanceMeters: pick(fields.dist, p.get("dist"), defaults.distanceMeters),
    lang: pick(fields.lang, p.get("lang"), defaults.lang),
    hdate: parseHebrewDate(p.get("hd")) ?? defaults.hdate,
  };
}

export function serializeView(v: View): string {
  const p = new URLSearchParams({
    mode: v.mode,
    jd: String(v.jd),
    focus: v.focus,
    dist: String(v.distanceMeters),
    lang: v.lang,
  });
  if (v.hdate) p.set("hd", `${v.hdate.y}-${v.hdate.m}-${v.hdate.d}`);
  return `?${p.toString()}`;
}
