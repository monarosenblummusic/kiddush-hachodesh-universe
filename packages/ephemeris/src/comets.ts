/**
 * Comets (U5, docs/U5-PLAN.md section 2): two-body places from JPL's perihelion elements, for ellipses, near-parabolas
 * and hyperbolas alike, and the simple facts the card needs. Pure.
 *
 * Precision: written so that near-parabolic orbits (e within 1e-4 of 1, a in the thousands of AU) keep their digits:
 * x = q − 2a·sin²(E/2) rather than a(cos E − e).
 */
import { vec3, type Vec3 } from "@khu/frames";
import { COMET_ROWS } from "./data/comets.data.ts";
import { COMET_RETURNS, COMET_RETURNS_FROM_JD, COMET_RETURNS_TO_JD } from "./data/cometReturns.data.ts";

export type CometRow = (typeof COMET_ROWS)[number];
export type CometId = CometRow["id"];
export const COMET_IDS = COMET_ROWS.map((r) => r.id) as CometId[];
export const cometRow = (id: string): CometRow | undefined => COMET_ROWS.find((r) => r.id === id);
export { COMET_ROWS };

const K = 0.01720209895; // Gaussian gravitational constant, radians a day at 1 AU
const DEG = Math.PI / 180;

/** In-plane place (x toward perihelion, y along the motion at perihelion), AU, `dt` days after perihelion. */
export function inPlane(qAu: number, e: number, dt: number): { x: number; y: number } {
  if (e < 1) {
    const a = qAu / (1 - e);
    const M = (K / Math.pow(a, 1.5)) * dt;
    const twoPi = 2 * Math.PI;
    const m = ((((M + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI; // −π..π
    let E = e > 0.8 ? Math.sign(m) * Math.min(Math.PI, Math.cbrt(6 * Math.abs(m))) : m;
    for (let k = 0; k < 60; k++) {
      const f = E - e * Math.sin(E) - m;
      const d = f / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-13) break;
    }
    const s = Math.sin(E / 2);
    return { x: qAu - 2 * a * s * s, y: a * Math.sqrt(1 - e * e) * Math.sin(E) };
  }
  const a = qAu / (e - 1);
  const M = (K / Math.pow(a, 1.5)) * dt;
  let H = Math.asinh(M / e);
  for (let k = 0; k < 80; k++) {
    const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
    H -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  const s = Math.sinh(H / 2);
  return { x: qAu - 2 * a * s * s, y: a * Math.sqrt(e * e - 1) * Math.sinh(H) };
}

/** Rotate an in-plane place into the J2000 ecliptic by the orbit's angles (degrees). */
export function toEcliptic(p: { x: number; y: number }, iDeg: number, nodeDeg: number, periDeg: number): Vec3 {
  const O = nodeDeg * DEG, w = periDeg * DEG, i = iDeg * DEG;
  const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
  return vec3(
    (cO * cw - sO * sw * ci) * p.x + (-cO * sw - sO * cw * ci) * p.y,
    (sO * cw + cO * sw * ci) * p.x + (-sO * sw + cO * cw * ci) * p.y,
    sw * si * p.x + cw * si * p.y,
  );
}

/** A comet's heliocentric place at `jd`, AU, J2000 ecliptic (two-body, from its elements). */
export function cometHelio(r: CometRow, jd: number): Vec3 {
  return toEcliptic(inPlane(r.qAu, r.e, jd - r.tpJd), r.iDeg, r.nodeDeg, r.periArgDeg);
}

/** Its velocity, AU a day, by a central difference of an hour. */
export function cometVelocity(r: CometRow, jd: number): Vec3 {
  const h = 1 / 24;
  const a = cometHelio(r, jd + h);
  const b = cometHelio(r, jd - h);
  return vec3((a.x - b.x) / (2 * h), (a.y - b.y) / (2 * h), (a.z - b.z) / (2 * h));
}

/** Farthest from the Sun, AU; null for an open orbit. */
export const aphelionAu = (r: CometRow): number | null => (r.e < 1 ? (r.qAu * (1 + r.e)) / (1 - r.e) : null);

/** Within this many years of its elements' epoch a comet's place is Real data (approximate); beyond, an Illustration. */
export const COMET_EPOCH_WINDOW_YEARS = 50;
export const cometTag = (r: CometRow, jd: number): "real-approx" | "illustration" =>
  Math.abs(jd - r.epochJd) <= COMET_EPOCH_WINDOW_YEARS * 365.25 ? "real-approx" : "illustration";

/**
 * The perihelion passages the card can state: the one in JPL's elements, and for a short-period comet the next one
 * after `jd` from JPL Horizons' dates (COMET_RETURNS, U5 audit B2), never by adding whole periods: a close pass of
 * Jupiter moves a return by months. Null when `jd` or the next return lies outside the listed span.
 */
export function perihelia(r: CometRow, jd: number): { elementsJd: number; nextJd: number | null } {
  const list = COMET_RETURNS[r.id];
  if (!list || jd < COMET_RETURNS_FROM_JD || jd > COMET_RETURNS_TO_JD) return { elementsJd: r.tpJd, nextJd: null };
  const next = list.find((t) => t > jd);
  return { elementsJd: r.tpJd, nextJd: next ?? null };
}

/**
 * How active a comet is at `rAu` from the Sun, 0 to about 3: nothing beyond 5 AU, rising to 1 at 1 AU and on as
 * 1/r closer in. Sets the drawn tails' length and brightness, an Illustration (no simple law gives tail length).
 */
export function activity(rAu: number): number {
  if (rAu >= 5) return 0;
  const f = Math.min(1, (5 - rAu) / 4);
  return (f * f) / Math.max(rAu, 0.3);
}
