/**
 * The comets (U5, docs/U5-PLAN.md section 2): fourteen real comets on two-body orbits from JPL's elements, each with
 * two tails that point away from the Sun.
 *
 * - A comet's head is drawn only within COMET_EPOCH_WINDOW_YEARS of its elements' epoch, Real data (approximate).
 *   Beyond, its place is not known well enough from these elements, so only its orbit line is drawn (as the
 *   Trojans are hidden far from the belt's epoch).
 * - The tails are an Illustration: the gas (ion) tail points straight away from the Sun; the dust tail starts the
 *   same way and bends back along the orbit, behind the comet's motion. Their drawn length follows `activity`
 *   (nothing beyond 5 AU); no simple law gives a real tail's length.
 * - The Perseids' stream (overlay `meteor-stream`): Swift–Tuttle's orbit drawn as a wide band, which the Earth
 *   crosses each August.
 */
import { COMET_IDS, COMET_EPOCH_WINDOW_YEARS, activity, cometHelio, cometRow, cometTag, cometVelocity, toEcliptic, type CometId, type CometRow } from "@khu/ephemeris";
import { add, cross, dot, length, normalize, scale, sub, vec3, type Vec3 } from "@khu/frames";

export { COMET_IDS, type CometId };

/** Comets that are also in the body table, labelled and tapped there (their card adds the comet's facts). */
export const COMETS_IN_BODY_TABLE: readonly CometId[] = ["Halley"];

/** Is the comet's head drawn at `jd` (its place is known well enough from its elements)? */
export const headShown = (r: CometRow, jd: number): boolean => cometTag(r, jd) === "real-approx";

/** Tail points per tail: enough that a tail reads as one streak at the Journey's distance (U5 audit S4). */
export const TAIL_POINTS = 240;
/** The drawn gas tail's length, AU, per unit of activity, and the most it is drawn. */
export const ION_AU_PER_ACTIVITY = 0.25;
export const ION_MAX_AU = 0.8;
/** The dust tail, against the gas tail's length, and how far it bends back at its end (as a share of its length). */
export const DUST_SHARE = 0.7;
export const DUST_BEND = 0.45;

export type TailPoint = { pos: Vec3; kind: "ion" | "dust"; fade: number };

/**
 * The tails' points, heliocentric AU (ecliptic), for a comet at `p` moving along `v` (AU/day). Empty when inactive.
 * The gas tail: p + s·r̂. The dust tail: p + s·r̂ − b(s)·m̂, where m̂ is the motion's part across the Sun's line, so
 * it lags behind the comet, bending more the farther it is from the head.
 */
export function tailPoints(p: Vec3, v: Vec3): TailPoint[] {
  const r = length(p);
  const act = activity(r);
  if (act <= 0) return [];
  const away = normalize(p);
  const ion = Math.min(ION_MAX_AU, ION_AU_PER_ACTIVITY * act);
  const dust = DUST_SHARE * ion;
  const across = sub(v, scale(away, dot(v, away)));
  const m = length(across) > 0 ? normalize(across) : normalize(cross(away, vec3(0, 0, 1)));
  const out: TailPoint[] = [];
  for (let i = 1; i <= TAIL_POINTS; i++) {
    const u = i / TAIL_POINTS;
    out.push({ pos: add(p, scale(away, u * ion)), kind: "ion", fade: 1 - u });
    const s = u * dust;
    out.push({ pos: sub(add(p, scale(away, s)), scale(m, DUST_BEND * dust * u * u)), kind: "dust", fade: 1 - u });
  }
  return out;
}

/** The drawn orbit reaches out to this many AU from the Sun (Halley's farthest point is 35 AU). */
export const ORBIT_REACH_AU = 40;
export const ORBIT_SAMPLES = 256;

/**
 * Points along a comet's orbit, heliocentric AU (ecliptic), by true anomaly, out to ORBIT_REACH_AU: a closed ring for
 * an ellipse that stays inside, otherwise the arc inside that distance (the line ends there).
 */
export function orbitPoints(r: CometRow, n = ORBIT_SAMPLES): { points: Vec3[]; closed: boolean } {
  const p = r.qAu * (1 + r.e);
  const aph = r.e < 1 ? p / (1 - r.e) : Infinity;
  const closed = aph <= ORBIT_REACH_AU;
  const nuMax = closed ? Math.PI : Math.acos(Math.max(-1, Math.min(1, (p / ORBIT_REACH_AU - 1) / r.e)));
  const points: Vec3[] = [];
  const m = closed ? n : n + 1;
  for (let k = 0; k < m; k++) {
    const nu = closed ? -Math.PI + (2 * Math.PI * k) / n : -nuMax + (2 * nuMax * k) / n;
    const d = p / (1 + r.e * Math.cos(nu));
    points.push(toEcliptic({ x: d * Math.cos(nu), y: d * Math.sin(nu) }, r.iDeg, r.nodeDeg, r.periArgDeg));
  }
  return { points, closed };
}

export type CometNow = { id: CometId; row: CometRow; helio: Vec3; rAu: number; activity: number; head: boolean };

/** Every comet at `jd`: where it is from the Sun, how active, and whether its head is drawn. */
export function cometsAt(jd: number): CometNow[] {
  return COMET_IDS.map((id) => {
    const row = cometRow(id)!;
    const helio = cometHelio(row, jd);
    const rAu = length(helio);
    return { id, row, helio, rAu, activity: activity(rAu), head: headShown(row, jd) };
  });
}

/** The tails of every comet whose head is drawn at `jd`. */
export function allTails(jd: number): { id: CometId; points: TailPoint[] }[] {
  return cometsAt(jd)
    .filter((c) => c.head && c.activity > 0)
    .map((c) => ({ id: c.id, points: tailPoints(c.helio, cometVelocity(c.row, jd)) }));
}

/**
 * What the comets add to the honesty list (CLAUDE.md: computed from what is on screen): their heads, Real data
 * (approximate), when any is drawn; their tails, an Illustration, when any tail is drawn.
 */
export function cometsShown(jd: number): { heads: boolean; tails: boolean } {
  const now = cometsAt(jd);
  return { heads: now.some((c) => c.head), tails: now.some((c) => c.head && c.activity > 0) };
}

/** The comet nearest the ray (unit, ecliptic) among those with heads drawn, within `radiusRad`; `sunEye` from the eye to the Sun, AU. */
export function pickComet(ray: Vec3, jd: number, sunEye: Vec3, radiusRad: number): CometId | null {
  let best: CometId | null = null;
  let bestCos = Math.cos(radiusRad);
  for (const c of cometsAt(jd)) {
    if (!c.head || COMETS_IN_BODY_TABLE.includes(c.id)) continue;
    const k = dot(normalize(add(sunEye, c.helio)), ray);
    if (k > bestCos) {
      bestCos = k;
      best = c.id;
    }
  }
  return best;
}

/** The years either side of the elements' epoch in which a comet's place is drawn (for the card's wording). */
export const WINDOW_YEARS = COMET_EPOCH_WINDOW_YEARS;
