/**
 * Mode, date, focus, distance and language mirrored to the address bar (ARCHITECTURE 6.1), and from
 * version 2 the observer too (6.5). A version 2 link is a version 1 link with more fields.
 */
import { z } from "zod";
import { hebrewToEday } from "@khu/calendar";
import { BODIES, isBodyId, type BodyId } from "@khu/ephemeris";
import { jdFromDate } from "@khu/time";
import { JD_MAX, JD_MIN } from "./world/clock.ts";
import { MAX_DISTANCE_M, MIN_DISTANCE_M, POINT_MAX_DISTANCE_M, STAR_MAX_DISTANCE_M } from "./world/camera.ts";

export const FOCI = BODIES;
export type FocusId = (typeof FOCI)[number];
export const LANGS = ["he", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const MODES = ["explore", "learn", "calculator", "rambam"] as const;
export type Mode = (typeof MODES)[number];

/**
 * The Rambam section's own fields (ARCHITECTURE 6.5, phase R2), read only with `mode=rambam`: `ru` the unit (a–g),
 * `rn` the section's day number N (whole days from the evening of 3 Nisan 4938), `rs` the beat within the unit.
 */
export const RAMBAM_UNITS = ["a", "b", "c", "d", "e", "f", "g"] as const;
export type RambamUnit = (typeof RAMBAM_UNITS)[number];
/** The largest day number a link may carry: about 5,475 years after the epoch. */
export const RAMBAM_MAX_N = 2_000_000;
export const RAMBAM_MAX_STEP = 99;
export type RambamLink = { ru?: RambamUnit; rn?: number; rs?: number };

export type HebrewDate = { y: number; m: number; d: number };
/** `hdate` is the Calculator's date: the Hebrew date whose evening is calculated. */
export type View = { mode: Mode; jd: number; focus: FocusId; distanceMeters: number; lang: Lang; hdate?: HebrewDate } & ViewV2 & RambamLink;

export const CONTROLLERS = ["orbit", "stand", "fly"] as const;
/** The fields version 2 adds (ARCHITECTURE 6.5). All optional; the parser fills in no defaults (rule 3). */
export type ViewV2 = {
  v?: 2;
  ctl?: (typeof CONTROLLERS)[number];
  /** Orbit angles, radians. */
  az?: number;
  el?: number;
  /** Where to stand on the body named by `focus`, degrees. */
  site?: { lat: number; lon: number };
  /** Where to look when standing: azimuth from north toward east, altitude, degrees. */
  look?: { az: number; alt: number };
  fov?: number;
  /**
   * A free point as the focus, `focus=@<frame>:<x>,<y>,<z>` (ARCHITECTURE 6.5 object ids): where "Fly here"
   * ends. With it, `focus` keeps its version 1 value (what a version 1 reader opens) and `dist` is not written.
   */
  point?: { frame: string; x: number; y: number; z: number };
  /**
   * A body version 1 did not know (`Titan`, `Ceres`, `Voyager1`), read from `focus` with v=2 (U2-A6). As with a
   * point, `focus` keeps its version 1 value, which is what a version 1 reader opens.
   */
  body?: BodyId;
  /** For Fly: a position in a frame, at full precision, and the orientation (x, y, z, w). */
  pos?: { frame: string; x: number; y: number; z: number };
  q?: [number, number, number, number];
  /** "As you would see it" (light time). */
  lt?: boolean;
  /** Deep time, years. */
  dy?: number;
  /** Overlay ids. */
  ov?: string[];
  /** Orbit about a free point: metres from it (U4: a link beside a star). Not written at zero distance ("Fly here"). */
  pd?: number;
};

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

const finite = z.coerce.number().finite();
const MAX_EL = (89 * Math.PI) / 180;
/** Comma-separated finite numbers, exactly `n` of them, or null. */
function numbers(raw: string, n: number): number[] | null {
  const parts = raw.split(",");
  if (parts.length !== n || parts.some((x) => x.trim() === "")) return null;
  const v = parts.map(Number);
  return v.every(Number.isFinite) ? v : null;
}
const v2fields = {
  ctl: z.enum(CONTROLLERS),
  az: finite,
  el: finite.min(-MAX_EL).max(MAX_EL),
  site: z.string().transform((raw, ctx) => {
    const n = numbers(raw, 2);
    if (!n || Math.abs(n[0]!) > 90 || Math.abs(n[1]!) > 180) return (ctx.addIssue({ code: "custom", message: "site" }), z.NEVER);
    return { lat: n[0]!, lon: n[1]! };
  }),
  look: z.string().transform((raw, ctx) => {
    const n = numbers(raw, 2);
    if (!n || n[0]! < 0 || n[0]! >= 360 || Math.abs(n[1]!) > 90) return (ctx.addIssue({ code: "custom", message: "look" }), z.NEVER);
    return { az: n[0]!, alt: n[1]! };
  }),
  fov: finite.min(0.5).max(90),
  pos: z.string().transform((raw, ctx) => {
    const i = raw.lastIndexOf(":");
    const n = i > 0 ? numbers(raw.slice(i + 1), 3) : null;
    if (!n || !/^[A-Za-z][\w:.,-]*$/.test(raw.slice(0, i))) return (ctx.addIssue({ code: "custom", message: "pos" }), z.NEVER);
    return { frame: raw.slice(0, i), x: n[0]!, y: n[1]!, z: n[2]! };
  }),
  q: z.string().transform((raw, ctx) => {
    const n = numbers(raw, 4);
    if (!n || Math.abs(Math.hypot(...n) - 1) > 1e-6) return (ctx.addIssue({ code: "custom", message: "q" }), z.NEVER);
    return n as [number, number, number, number];
  }),
  lt: z.enum(["1", "0"]).transform((x) => x === "1"),
  dy: finite,
  pd: finite.min(0).max(POINT_MAX_DISTANCE_M),
  ov: z.string().transform((raw, ctx) => {
    const ids = raw.split(",");
    if (!ids.every((id) => /^[a-z0-9-]+$/.test(id))) return (ctx.addIssue({ code: "custom", message: "ov" }), z.NEVER);
    return ids;
  }),
};
/** Frames a link may name a point in. U1: the spine frames a point's home frame can be (ARCHITECTURE 4.4). */
export const POINT_FRAMES = ["EARTH", "SOLAR", "LOCAL", "GALAXY", "COSMOS"] as const;
function parsePoint(raw: string | null): ViewV2["point"] {
  if (raw === null || !raw.startsWith("@")) return undefined;
  const i = raw.indexOf(":");
  const frame = raw.slice(1, i);
  const n = i > 0 ? numbers(raw.slice(i + 1), 3) : null;
  if (!n || !(POINT_FRAMES as readonly string[]).includes(frame)) return undefined;
  return { frame, x: n[0]!, y: n[1]!, z: n[2]! };
}

const V2_KEYS = ["ctl", "az", "el", "site", "look", "fov", "pos", "q", "lt", "dy", "ov", "pd"] as const;

function pick<T>(schema: z.ZodType<T>, raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  const r = schema.safeParse(raw);
  return r.success ? r.data : fallback;
}

const rambamFields = {
  ru: z.enum(RAMBAM_UNITS),
  rn: z.coerce.number().int().min(0).max(RAMBAM_MAX_N),
  rs: z.coerce.number().int().min(0).max(RAMBAM_MAX_STEP),
};
/** `ru`, `rn`, `rs` with mode=rambam; each bad field falls back alone (rule 2), and nothing is filled in (rule 3). */
function parseRambam(p: URLSearchParams): RambamLink {
  const out: RambamLink = {};
  for (const k of ["ru", "rn", "rs"] as const) {
    const raw = p.get(k);
    if (raw === null || raw.trim() === "") continue;
    const r = (rambamFields[k] as z.ZodType).safeParse(raw);
    if (r.success) (out as Record<string, unknown>)[k] = r.data;
  }
  return out;
}

const starDist = z.coerce.number().finite().min(MIN_DISTANCE_M).max(STAR_MAX_DISTANCE_M);

export function parseView(search: string, defaults: View): View {
  const p = new URLSearchParams(search);
  const view: View = {
    mode: pick(fields.mode, p.get("mode"), defaults.mode),
    jd: pick(fields.jd, p.get("jd"), defaults.jd),
    focus: pick(fields.focus, p.get("focus"), defaults.focus),
    distanceMeters: pick(fields.dist, p.get("dist"), defaults.distanceMeters),
    lang: pick(fields.lang, p.get("lang"), defaults.lang),
    hdate: parseHebrewDate(p.get("hd")) ?? defaults.hdate,
  };
  // The Rambam section's fields mean nothing in any other mode.
  if (view.mode === "rambam") Object.assign(view, parseRambam(p));
  // Rule 1: without v=2 the link is version 1, read exactly as before.
  if (p.get("v") !== "2") return view;
  const v2: Record<string, unknown> = { v: 2 };
  for (const k of V2_KEYS) {
    const raw = p.get(k);
    if (raw === null) continue;
    const r = (v2fields[k] as z.ZodType).safeParse(raw);
    if (r.success) v2[k] = r.data; // rule 2: a bad field falls back alone
  }
  const point = parsePoint(p.get("focus"));
  if (point) v2.point = point;
  const focus = p.get("focus");
  if (focus !== null && !(FOCI as readonly string[]).includes(focus) && isBodyId(focus)) v2.body = focus;
  // A version 2 link may be made out among the stars (U3: the ladder's star rungs), past version 1's 670 AU.
  const far = starDist.safeParse(p.get("dist"));
  if (far.success && far.data > MAX_DISTANCE_M) view.distanceMeters = far.data;
  return { ...view, ...(v2 as ViewV2) };
}

function writeV2(p: URLSearchParams, v: ViewV2): void {
  if (v.v !== 2) return;
  p.set("v", "2");
  if (v.ctl !== undefined) p.set("ctl", v.ctl);
  if (v.az !== undefined) p.set("az", String(v.az));
  if (v.el !== undefined) p.set("el", String(v.el));
  if (v.site) p.set("site", `${v.site.lat},${v.site.lon}`);
  if (v.look) p.set("look", `${v.look.az},${v.look.alt}`);
  if (v.fov !== undefined) p.set("fov", String(v.fov));
  if (v.pos) p.set("pos", `${v.pos.frame}:${v.pos.x},${v.pos.y},${v.pos.z}`);
  if (v.q) p.set("q", v.q.join(","));
  if (v.lt !== undefined) p.set("lt", v.lt ? "1" : "0");
  if (v.dy !== undefined) p.set("dy", String(v.dy));
  if (v.ov) p.set("ov", v.ov.join(","));
  if (v.pd !== undefined) p.set("pd", String(v.pd));
}

export function serializeView(v: View): string {
  const p = new URLSearchParams({
    mode: v.mode,
    jd: String(v.jd),
    focus: v.focus,
    dist: String(v.distanceMeters),
    lang: v.lang,
  });
  // A free point is the focus; it has no distance from itself (audit S3).
  if (v.v === 2 && v.point) {
    p.set("focus", `@${v.point.frame}:${v.point.x},${v.point.y},${v.point.z}`);
    p.delete("dist");
  } else if (v.v === 2 && v.body) {
    p.set("focus", v.body);
  }
  if (v.hdate) p.set("hd", `${v.hdate.y}-${v.hdate.m}-${v.hdate.d}`);
  // Rule 4: the version 1 fields first, exactly as before; then v=2 and the new fields.
  writeV2(p, v);
  // The Rambam section's fields last, and only in that mode.
  if (v.mode === "rambam") {
    if (v.ru !== undefined) p.set("ru", v.ru);
    if (v.rn !== undefined) p.set("rn", String(v.rn));
    if (v.rs !== undefined) p.set("rs", String(v.rs));
  }
  return `?${p.toString()}`;
}
