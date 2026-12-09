/**
 * SPEC-SKY sections 3 (stars), 7 (precession) and 8 (proper motion), ported from docs/reference/sky_ref.py.
 * Positions in parsecs, J2000 ecliptic, origin the Solar System's barycentre; time in Julian years.
 */
import {

  EPS0_DEG,
  K_PM,
  M_V_SUN,
  PC_LY,
  angleBetween,
  equToEcl,
  vAdd,
  vCross,
  vDot,
  vNorm,
  vScale,
  vSub,
  vUnit,
  type Vec3,
} from "./index.ts";

const DEG = Math.PI / 180;

/** km/s to parsecs per Julian year. Written from literals: this module is evaluated before index.ts's body. */
export const KMS_TO_PC_PER_YR = (365.25 * 86400) / ((648000 / Math.PI) * 149597870.7);

// ---------------------------------------------------------------- 3.1 catalogue row to position and velocity
export type StarState = { r0: Vec3; v: Vec3 };

/** ICRS row (pmra already × cos δ) to position (pc) and velocity (pc/yr), J2000 ecliptic. */
export function starState(raDeg: number, decDeg: number, parallaxMas: number, pmraMasYr: number, pmdecMasYr: number, rvKmS: number): StarState {
  const d = 1000 / parallaxMas;
  const a = raDeg * DEG;
  const dd = decDeg * DEG;
  const rHat: Vec3 = [Math.cos(dd) * Math.cos(a), Math.cos(dd) * Math.sin(a), Math.sin(dd)];
  const pHat: Vec3 = [-Math.sin(a), Math.cos(a), 0];
  const qHat: Vec3 = [-Math.sin(dd) * Math.cos(a), -Math.sin(dd) * Math.sin(a), Math.cos(dd)];
  const vte = K_PM * (pmraMasYr / 1000) * d;
  const vtn = K_PM * (pmdecMasYr / 1000) * d;
  const vKms = vAdd(vAdd(vScale(pHat, vte), vScale(qHat, vtn)), vScale(rHat, rvKmS || 0));
  return { r0: equToEcl(vScale(rHat, d)), v: equToEcl(vScale(vKms, KMS_TO_PC_PER_YR)) };
}

/** The same, from a row with a distance in parsecs (as HYG gives it). */
export function starStateFromRow(row: { ra_deg: number; dec_deg: number; dist_pc: number; pmra: number; pmdec: number; rv: number }): StarState {
  return starState(row.ra_deg, row.dec_deg, 1000 / row.dist_pc, row.pmra, row.pmdec, row.rv);
}

// ---------------------------------------------------------------- 3.2 / 8 proper motion
/** A straight line in space (decision S10). */
export const starPosition = (r0: Vec3, v: Vec3, epochYear: number, tYear: number): Vec3 => vAdd(r0, vScale(v, tYear - epochYear));

/** Years after the epoch of r0, and distance (pc), of the closest approach to the origin. */
export function closestApproach(r0: Vec3, v: Vec3): { years: number; distancePc: number } {
  const t = -vDot(r0, v) / vDot(v, v);
  return { years: t, distancePc: vNorm(vAdd(r0, vScale(v, t))) };
}

/** SPEC-SKY 3.2: within ±100,000 years of the epoch a straight line is a Model; beyond, Illustration. */
export const STAR_MOTION_MODEL_YEARS = 100_000;
export const starMotionTag = (epochYear: number, tYear: number): "model" | "illustration" =>
  Math.abs(tYear - epochYear) <= STAR_MOTION_MODEL_YEARS ? "model" : "illustration";

/** Light-time rule for stars (decision S9): years newer the light is at the observer than at the Sun. */
export const starTimeShiftYears = (star: Vec3, observer: Vec3): number => (vNorm(star) - vNorm(vSub(star, observer))) * PC_LY;

// ---------------------------------------------------------------- 3.3 brightness from any point
/** m = M + 5 log10(d / 10 pc), d from the observer. No dust (decision S5). */
export const apparentMagnitude = (absMag: number, star: Vec3, observer: Vec3): number => absMag + 5 * Math.log10(vNorm(vSub(star, observer)) / 10);
export const absoluteMagnitude = (appMag: number, distancePc: number): number => appMag - 5 * Math.log10(distancePc / 10);
export { M_V_SUN };

// ---------------------------------------------------------------- 3.4 colour
/** SPEC-SKY 3.4: a star with no colour index is taken as Sun-like. */
export const DEFAULT_BV = 0.65;

/** Ballesteros (2012) eq. 14, B−V clamped to [−0.4, 2.0]. */
export function bvToTemperature(bv: number): number {
  const x = Math.max(-0.4, Math.min(2.0, bv));
  return 4600 * (1 / (0.92 * x + 1.7) + 1 / (0.92 * x + 0.62));
}

/** CIE 1931 chromaticity of a black body (Kim et al. cubic spline), T clamped to [1667, 25000] K. */
export function temperatureToXy(tKelvin: number): [number, number] {
  const T = Math.max(1667, Math.min(25000, tKelvin));
  const x =
    T <= 4000
      ? -0.2661239e9 / T ** 3 - 0.2343589e6 / T ** 2 + 0.8776956e3 / T + 0.17991
      : -3.0258469e9 / T ** 3 + 2.1070379e6 / T ** 2 + 0.2226347e3 / T + 0.24039;
  let y: number;
  if (T <= 2222) y = -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683;
  else if (T <= 4000) y = -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867;
  else y = 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  return [x, y];
}

/** Chromaticity to linear sRGB, negative channels clipped, largest channel 1. */
export function xyToLinearSrgb(x: number, y: number): Vec3 {
  const X = x / y;
  const Y = 1;
  const Z = (1 - x - y) / y;
  const r = Math.max(0, 3.2406 * X - 1.5372 * Y - 0.4986 * Z);
  const g = Math.max(0, -0.9689 * X + 1.8758 * Y + 0.0415 * Z);
  const b = Math.max(0, 0.0557 * X - 0.204 * Y + 1.057 * Z);
  const m = Math.max(r, g, b);
  return [r / m, g / m, b / m];
}

/** A hue with its largest channel 1. Brightness comes from the magnitude, never the colour. */
export function starColour(bv: number | null | undefined): Vec3 {
  const b = bv === null || bv === undefined || !Number.isFinite(bv) ? DEFAULT_BV : bv;
  const [x, y] = temperatureToXy(bvToTemperature(b));
  return xyToLinearSrgb(x, y);
}

// ---------------------------------------------------------------- 3.6 Gaia magnitudes
/** Gaia DR3 documentation, Table 5.9 (−0.5 < BP−RP < 5.0, σ 0.030). */
export const gaiaGMinusV = (c: number): number => -0.02704 + 0.01424 * c - 0.2156 * c * c + 0.01426 * c ** 3;
/** Gaia DR3 documentation, Table 5.9 (σ 0.066). */
export const gaiaBpRpFromBv = (b: number): number => 0.06483 + 1.575 * b - 0.7815 * b ** 2 + 0.5707 * b ** 3 - 0.176 * b ** 4 + 0.01916 * b ** 5;

/** (G, BP−RP) to (V, B−V); B−V by bisection on [−0.3, 2.0]. `flagged` outside −0.5 < BP−RP < 5.0. */
export function gaiaToJohnson(g: number, bpRp: number): { v: number; bv: number; flagged: boolean } {
  const v = g - gaiaGMinusV(bpRp);
  let lo = -0.3;
  let hi = 2.0;
  const target = Math.max(gaiaBpRpFromBv(lo), Math.min(gaiaBpRpFromBv(hi), bpRp));
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (gaiaBpRpFromBv(mid) < target) lo = mid;
    else hi = mid;
  }
  return { v, bv: 0.5 * (lo + hi), flagged: !(bpRp > -0.5 && bpRp < 5.0) };
}

// ---------------------------------------------------------------- 7. precession (Vondrák, Capitaine & Wallace 2011)
// Coefficients as in docs/reference/sky_ref.py (copied by script there from ERFA ltpecl.c and ltpequ.c,
// BSD-3-Clause). Arcseconds; periods in Julian centuries.
const PQ_POL = [
  [5851.607687, -0.1189, -0.00028913, 0.000000101],
  [-1600.8863, 1.1689818, -0.0000002, -0.000000437],
] as const;
const PQ_PER = [
  [708.15, -5486.751211, -684.66156, 667.66673, -5523.863691],
  [2309.0, -17.127623, 2446.28388, -2354.886252, -549.74745],
  [1620.0, -617.517403, 399.671049, -428.152441, -310.998056],
  [492.2, 413.44294, -356.652376, 376.202861, 421.535876],
  [1183.0, 78.614193, -186.387003, 184.778874, -36.776172],
  [622.0, -180.732815, -316.80007, 335.321713, -145.278396],
  [882.0, -87.676083, 198.296701, -185.138669, -34.74445],
  [547.0, 46.140315, 101.135679, -120.97283, 22.885731],
] as const;
const XY_POL = [
  [5453.282155, 0.4252841, -0.00037173, -0.000000152],
  [-73750.93035, -0.7675452, -0.00018725, 0.000000231],
] as const;
const XY_PER = [
  [256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853],
  [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698],
  [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038],
  [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396],
  [2309.0, -167.659835, -2660.66498, -2966.79973, 247.850422],
  [492.2, 871.855056, 699.291817, 639.744522, -846.485643],
  [396.1, 44.769698, 153.16722, 131.600209, -1393.124055],
  [288.9, -512.313065, -950.865637, -445.040117, 368.526116],
  [231.1, -819.415595, 499.754645, 584.522874, 749.045012],
  [1610.0, -538.071099, -145.18821, -89.756563, 444.704518],
  [620.0, -189.793622, 558.116553, 524.42963, 235.934465],
  [157.87, -402.922932, -23.923029, -13.549067, 374.049623],
  [220.3, 179.516345, -165.405086, -210.157124, -171.33018],
  [1200.0, -9.814756, 9.344131, -44.919798, -22.899655],
] as const;
const AS2R = Math.PI / 648000;

function series(pol: readonly (readonly number[])[], per: readonly (readonly number[])[], t: number): [number, number] {
  let a = 0;
  let b = 0;
  const w = 2 * Math.PI * t;
  for (const row of per) {
    const ang = w / row[0]!;
    const s = Math.sin(ang);
    const c = Math.cos(ang);
    a += c * row[1]! + s * row[3]!;
    b += c * row[2]! + s * row[4]!;
  }
  let p = 1;
  for (let i = 0; i < 4; i++) {
    a += pol[0]![i]! * p;
    b += pol[1]![i]! * p;
    p *= t;
  }
  return [a * AS2R, b * AS2R];
}

/** SPEC-SKY 7: valid for ±200,000 years. */
export const PRECESSION_VALID_YEARS = 200_000;

/** Pole of the ecliptic of date, in J2000 equatorial axes. */
export function eclipticPoleEqu(jyear: number): Vec3 {
  const [p, q] = series(PQ_POL, PQ_PER, (jyear - 2000) / 100);
  const w = Math.sqrt(Math.max(0, 1 - p * p - q * q));
  const e = EPS0_DEG * DEG;
  return [p, -q * Math.cos(e) - w * Math.sin(e), -q * Math.sin(e) + w * Math.cos(e)];
}

/** Mean celestial pole of date, in J2000 equatorial axes. */
export function equatorPoleEqu(jyear: number): Vec3 {
  const [x, y] = series(XY_POL, XY_PER, (jyear - 2000) / 100);
  return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
}

export type Mat3 = readonly [Vec3, Vec3, Vec3];

/** Rows: equinox of date, y axis, pole of date. v_date = M · v_J2000 (both equatorial). */
export function precessionMatrixEqu(jyear: number): Mat3 {
  const peq = equatorPoleEqu(jyear);
  const pec = eclipticPoleEqu(jyear);
  const eqx = vUnit(vCross(peq, pec));
  return [eqx, vCross(peq, eqx), peq];
}

/** J2000 ecliptic to ecliptic and equinox of date. */
export function precessionMatrixEcl(jyear: number): Mat3 {
  const peq = equToEcl(equatorPoleEqu(jyear));
  const pec = equToEcl(eclipticPoleEqu(jyear));
  const eqx = vUnit(vCross(peq, pec));
  return [eqx, vCross(pec, eqx), pec];
}

export const matApply = (m: Mat3, v: Vec3): Vec3 => [vDot(m[0], v), vDot(m[1], v), vDot(m[2], v)];

export const obliquityOfDateDeg = (jyear: number): number => angleBetween(equatorPoleEqu(jyear), eclipticPoleEqu(jyear)) / DEG;

/** Declination of a direction (J2000 ecliptic vector) on the mean equator of date. */
export function declinationOfDateDeg(dirEcl: Vec3, jyear: number): number {
  return 90 - angleBetween(equToEcl(equatorPoleEqu(jyear)), dirEcl) / DEG;
}

// ---------------------------------------------------------------- 3.7 how big a star is (added in U3)
// Flower (1996) BC_V(T), coefficients as corrected by Torres (2010), AJ 140, 1158, Table 1.
const BC_FLOWER = [
  [-0.190537291496456e5, 0.155144866764412e5, -0.421278819301717e4, 0.381476328422343e3],
  [-0.370510203809015e5, 0.385672629965804e5, -0.150651486316025e5, 0.261724637119416e4, -0.170623810323864e3],
  [-0.118115450538963e6, 0.137145973583929e6, -0.636233812100225e5, 0.147412923562646e5, -0.170587278406872e4, 0.78873172180499e2],
] as const;
/** IAU 2015 B3 nominal effective temperature of the Sun. */
export const T_SUN_K = 5772;

export function bolometricCorrection(tKelvin: number): number {
  const x = Math.log10(tKelvin);
  const c = x < 3.7 ? BC_FLOWER[0] : x < 3.9 ? BC_FLOWER[1] : BC_FLOWER[2];
  let s = 0;
  for (let i = 0; i < c.length; i++) s += c[i]! * x ** i;
  return s;
}

/** L / L☉ from M_V and T; the Sun's BC from the same table (Torres 2010, section 3). */
export function starLuminosity(absMag: number, tKelvin: number): number {
  return 10 ** (-0.4 * (absMag + bolometricCorrection(tKelvin) - (M_V_SUN + bolometricCorrection(T_SUN_K))));
}

/** R / R☉ = √(L / L☉) · (T☉ / T)², T from B−V (3.4). */
export function starRadius(absMag: number, bv: number): number {
  const t = bvToTemperature(bv);
  return Math.sqrt(starLuminosity(absMag, t)) * (T_SUN_K / t) ** 2;
}

/** Model for 4,000–12,000 K and M_V ≥ −2; Illustration otherwise (red dwarfs, supergiants, the hottest stars). */
export function starRadiusTag(absMag: number, bv: number): "model" | "illustration" {
  const t = bvToTemperature(bv);
  return t >= 4000 && t <= 12000 && absMag >= -2 ? "model" : "illustration";
}
