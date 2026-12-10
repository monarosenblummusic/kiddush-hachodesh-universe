/**
 * SPEC-SKY 17 (added in U4): the Galaxy's frame and the Sun round its centre.
 * Reference: docs/reference/sky_ref.py --galaxy; vectors GAL-01 … 13 in sky-galaxy-vectors.json.
 */
import { DAY_S, JULIAN_YEAR_D, PC_AU, AU_KM, equToEcl, radecToUnit, vCross, vUnit, type Vec3 } from "./index.ts";

const DEG = Math.PI / 180;

/** The Hipparcos Catalogue's galactic frame in the ICRS (ESA SP-1200 vol. 1 section 1.5.3; ERFA eraIcrs2g). */
export const GAL_POLE_RA_DEG = 192.85948;
export const GAL_POLE_DEC_DEG = 27.12825;
export const GAL_NODE_L_DEG = 32.93192;
/** Bland-Hawthorn & Gerhard (2016): R0 = 8.2 ± 0.1 kpc (the frame tree's SUN_GALACTOCENTRIC_PC). */
export const GAL_R0_PC = 8200;
/** The Sun's angular speed round the centre, km/s per kpc (30.24 ± 0.12). */
export const GAL_OMEGA_SUN = 30.24;
/** A circular orbit at the Sun, Θ0 / R0, km/s per kpc (29.0 ± 1.8). */
export const GAL_OMEGA_0 = 29.0;

// Functions, not constants, for the same reason as the matrix below.
const yearS = () => JULIAN_YEAR_D * DAY_S;
const kpcKm = () => 1000 * PC_AU * AU_KM;

type M3 = readonly [Vec3, Vec3, Vec3];
const rot1 = (a: number): M3 => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]];
const rot3 = (a: number): M3 => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const mul = (a: M3, b: M3): M3 =>
  [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i]![0] * b[0][j]! + a[i]![1] * b[1][j]! + a[i]![2] * b[2][j]!)) as unknown as M3;
const transpose = (a: M3): M3 => [[a[0][0], a[1][0], a[2][0]], [a[0][1], a[1][1], a[2][1]], [a[0][2], a[1][2], a[2][2]]];
const apply = (m: M3, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];
const lonLat = (v: Vec3): [number, number] => {
  const u = vUnit(v);
  return [((Math.atan2(u[1], u[0]) / DEG) % 360 + 360) % 360, Math.asin(Math.max(-1, Math.min(1, u[2]))) / DEG];
};

// Built on first use: index.ts re-exports this file, so its constants are not ready while this module loads.
let matrix: M3 | null = null;
let axes: { x: Vec3; y: Vec3; z: Vec3 } | null = null;

/** ICRS → galactic: R3(−node) R1(90° − δ_pole) R3(90° + α_pole). */
export const icrsToGalacticMatrix = (): M3 =>
  (matrix ??= mul(rot3(-GAL_NODE_L_DEG * DEG), mul(rot1((90 - GAL_POLE_DEC_DEG) * DEG), rot3((90 + GAL_POLE_RA_DEG) * DEG))));

export function galacticFromRadec(raDeg: number, decDeg: number): { l: number; b: number } {
  const [l, b] = lonLat(apply(icrsToGalacticMatrix(), radecToUnit(raDeg, decDeg)));
  return { l, b };
}

export function radecFromGalactic(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const [ra, dec] = lonLat(apply(transpose(icrsToGalacticMatrix()), radecToUnit(lDeg, bDeg)));
  return { ra, dec };
}

/** The galactic axes as J2000 ecliptic unit vectors: x toward l = 0, b = 0; y toward l = 90°; z the north pole. */
export function galacticAxesEcl(): { x: Vec3; y: Vec3; z: Vec3 } {
  if (!axes) {
    const t = transpose(icrsToGalacticMatrix());
    axes = { x: equToEcl(apply(t, [1, 0, 0])), y: equToEcl(apply(t, [0, 1, 0])), z: equToEcl(apply(t, [0, 0, 1])) };
  }
  return axes;
}

/** A J2000 ecliptic direction from galactic longitude and latitude. */
export function galacticToEcl(lDeg: number, bDeg: number): Vec3 {
  const [cx, cy, cz] = radecToUnit(lDeg, bDeg);
  const { x, y, z } = galacticAxesEcl();
  return [cx * x[0] + cy * y[0] + cz * z[0], cx * x[1] + cy * y[1] + cz * z[1], cx * x[2] + cy * y[2] + cz * z[2]];
}

/** Galactic longitude and latitude of a J2000 ecliptic direction. */
export function eclToGalactic(v: Vec3): { l: number; b: number } {
  const { x, y, z } = galacticAxesEcl();
  const [l, b] = lonLat([v[0] * x[0] + v[1] * x[1] + v[2] * x[2], v[0] * y[0] + v[1] * y[1] + v[2] * y[2], v[0] * z[0] + v[1] * z[1] + v[2] * z[2]]);
  return { l, b };
}

/** Angle between the galactic plane and the J2000 ecliptic, degrees. */
export const galacticPlaneTiltDeg = (): number => Math.acos(Math.max(-1, Math.min(1, galacticAxesEcl().z[2]))) / DEG;

/** J2000 ecliptic longitudes where the galactic equator crosses the ecliptic, the smaller first. */
export function galacticCrossingsEcl(): [number, number] {
  const l1 = lonLat(vCross([0, 0, 1], galacticAxesEcl().z))[0];
  const l2 = (l1 + 180) % 360;
  return l1 < l2 ? [l1, l2] : [l2, l1];
}

/** The Sun's speed round the centre, km/s. */
export const sunGalacticSpeedKmS = (r0Pc = GAL_R0_PC, omega = GAL_OMEGA_SUN): number => (r0Pc / 1000) * omega;

/** One lap round the centre at an angular speed in km/s per kpc, Julian years. */
export const lapYears = (omega: number): number => (2 * Math.PI) / (omega / kpcKm()) / yearS();

/** How far the Sun goes round the centre in so many years. */
export function sunPathInYears(years: number, r0Pc = GAL_R0_PC, omega = GAL_OMEGA_SUN): { arcPc: number; angleDeg: number } {
  const ang = (omega / kpcKm()) * years * yearS();
  return { arcPc: ang * r0Pc, angleDeg: ang / DEG };
}
