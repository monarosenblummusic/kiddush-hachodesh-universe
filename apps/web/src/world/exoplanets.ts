/**
 * Exoplanet orbits (U3 item 6; ARCHITECTURE 9 "orbits are data; every picture of such a planet is Illustration").
 * Pure: LOCAL parsecs in and out. Measured: the orbit's size `a` and shape `e`, and its tilt `incl` to the sky as
 * seen from the Earth when the archive has it. Assumed (an Illustration): the turn of the orbit about the line of
 * sight, where its nearest point lies, and where the planet is along it (at transit it is between its star and us).
 */
import { AU_M, PC_M } from "@khu/frames";

export type ExoPlanet = { name: string; a: number | null; period: number | null; e: number | null; incl: number | null; radius: number | null; mass: number | null; tranmid: number | null; year: number | null; method: string };
export type ExoHost = { star: string; name: string; planets: ExoPlanet[] };

export const EXO_ORBIT_POINTS = 96;
/** With no tilt measured, the tilt assumed: 60°, the middle of tilts at random (cos i uniform). */
export const ASSUMED_INCL_DEG = 60;
/** Orbits are drawn while the eye is within this many of the largest orbit's size. */
export const ORBITS_SHOWN_SIZES = 100;
const AU_PC = AU_M / PC_M;
const DEG = Math.PI / 180;

type V = [number, number, number];
const norm = (v: V): V => {
  const r = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / r, v[1] / r, v[2] / r];
};
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * The orbit as `EXO_ORBIT_POINTS` places (pc, LOCAL) and the planet's place at `jd`, round a star at `starPc`.
 * `sunPc` is where "the Earth's view" is from (the Sun), which the measured tilt refers to. Null with no size.
 */
export function exoOrbit(p: ExoPlanet, starPc: Readonly<V>, sunPc: Readonly<V>, jd: number): { points: Float64Array; planet: V; assumedTilt: boolean } | null {
  if (p.a === null || !(p.a > 0)) return null;
  const a = p.a * AU_PC;
  const e = Math.min(Math.max(p.e ?? 0, 0), 0.99);
  const assumedTilt = p.incl === null;
  const i = (p.incl ?? ASSUMED_INCL_DEG) * DEG;
  // The line of sight from the star towards the Sun; the orbit's normal leans from it by the tilt, about an axis on
  // the sky chosen towards the ecliptic north (the assumed part).
  const toSun = norm([sunPc[0] - starPc[0], sunPc[1] - starPc[1], sunPc[2] - starPc[2]]);
  let sky = cross(toSun, [0, 0, 1]);
  if (Math.hypot(...sky) < 1e-9) sky = cross(toSun, [1, 0, 0]);
  sky = norm(sky);
  const up = cross(sky, toSun); // on the sky, square to `sky`
  const n: V = [Math.cos(i) * toSun[0] + Math.sin(i) * up[0], Math.cos(i) * toSun[1] + Math.sin(i) * up[1], Math.cos(i) * toSun[2] + Math.sin(i) * up[2]];
  // In the orbit's plane: x towards the Sun's side (the transit point), y square to it.
  const x = norm(cross(cross(n, toSun), n).map((v) => -v) as V);
  const y = cross(n, x);
  const at = (nu: number): V => {
    const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
    return [starPc[0] + r * (Math.cos(nu) * x[0] + Math.sin(nu) * y[0]), starPc[1] + r * (Math.cos(nu) * x[1] + Math.sin(nu) * y[1]), starPc[2] + r * (Math.cos(nu) * x[2] + Math.sin(nu) * y[2])];
  };
  const points = new Float64Array(EXO_ORBIT_POINTS * 3);
  for (let k = 0; k < EXO_ORBIT_POINTS; k++) points.set(at((2 * Math.PI * k) / EXO_ORBIT_POINTS), k * 3);
  // Along the orbit: at a transit time the planet is on the Sun's side; else it starts there at J2000 (assumed).
  const t0 = p.tranmid ?? 2451545;
  const phase = p.period && p.period > 0 ? (2 * Math.PI * (jd - t0)) / p.period : 0;
  return { points, planet: at(phase), assumedTilt };
}

/** How near (pc) the eye must be for a system's orbits to be drawn. */
export function orbitsShownWithin(planets: readonly ExoPlanet[]): number {
  const a = Math.max(0, ...planets.map((p) => p.a ?? 0));
  return ORBITS_SHOWN_SIZES * a * AU_PC;
}
