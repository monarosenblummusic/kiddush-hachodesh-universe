/**
 * packages/sky — what the sky looks like from anywhere (docs/SPEC-SKY.md).
 * U2 builds the groups U2 needs: constants, bodies and planets (brightness), light-time, eclipses and shadows,
 * the moons' orbits, cycles. U3 completes it (stars, motion, colour, precession).
 *
 * Pure: float64, J2000 ecliptic axes, no clock reads, no three, React or DOM (ARCHITECTURE 2).
 */
import { MOON_ROWS } from "./moons.data.ts";

export type Vec3 = readonly [number, number, number];

// ---------------------------------------------------------------- 2. constants
export const C_KM_S = 299792.458;
export const AU_KM = 149597870.7;
export const DAY_S = 86400;
export const JULIAN_YEAR_D = 365.25;
export const J2000 = 2451545.0;
export const C_AU_DAY = (C_KM_S * DAY_S) / AU_KM;
export const LIGHT_S_PER_AU = AU_KM / C_KM_S;
export const PC_AU = 648000 / Math.PI;
const LY_KM = C_KM_S * DAY_S * JULIAN_YEAR_D;
export const PC_LY = (PC_AU * AU_KM) / LY_KM;
export const K_PM = AU_KM / (JULIAN_YEAR_D * DAY_S);
export const EPS0_DEG = 84381.406 / 3600;
export const M_V_SUN = 4.83;
export const V_SUN_1AU = M_V_SUN + 5 * Math.log10(1 / PC_AU) - 5;
export const E0_LUX = 2.54e-6;
export const EARTH_EQ_RADIUS_KM = 6378.137;
export const EARTH_SHADOW_RADIUS_KM = 1.01 * EARTH_EQ_RADIUS_KM;
export const SUN_RADIUS_KM = 695700;
export const MOON_RADIUS_KM = 1737.4;
export const MOON_MEAN_DISTANCE_KM = 385000.6;

const DEG = Math.PI / 180;

// ---------------------------------------------------------------- vectors
export const vSub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vAdd = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vScale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const vDot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vCross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vNorm = (a: Vec3): number => Math.sqrt(vDot(a, a));
export const vUnit = (a: Vec3): Vec3 => vScale(a, 1 / vNorm(a));
/** Angle in radians, safe near 0 and π (the atan2 form). */
export const angleBetween = (a: Vec3, b: Vec3): number => Math.atan2(vNorm(vCross(a, b)), vDot(a, b));

/** J2000 equatorial (ICRS) to J2000 ecliptic: a rotation about x by ε₀. */
export function equToEcl(v: Vec3): Vec3 {
  const e = EPS0_DEG * DEG;
  return [v[0], v[1] * Math.cos(e) + v[2] * Math.sin(e), -v[1] * Math.sin(e) + v[2] * Math.cos(e)];
}
export function radecToUnit(raDeg: number, decDeg: number): Vec3 {
  const a = raDeg * DEG;
  const d = decDeg * DEG;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

// ---------------------------------------------------------------- 3.5 magnitude to light
/** Lux at the observer from a point of magnitude V (decision S3). */
export const magnitudeToLux = (v: number): number => E0_LUX * 10 ** (-0.4 * v);

// ---------------------------------------------------------------- 4. the Sun and any sunlit ball
export type Brightness = { v: number; extrapolated: boolean };

export const sunMagnitude = (distanceAu: number): number => V_SUN_1AU + 5 * Math.log10(distanceAu);

/** The angle Sun–body–observer, degrees. */
export const phaseAngleDeg = (body: Vec3, sun: Vec3, observer: Vec3): number => angleBetween(vSub(sun, body), vSub(observer, body)) / DEG;

/** Lit fraction of the disc for a phase angle: (1 + cos α) / 2. */
export const illuminatedFraction = (alphaDeg: number): number => (1 + Math.cos(alphaDeg * DEG)) / 2;

/** Φ(α) of a Lambert sphere, α in degrees. */
export function lambertPhase(alphaDeg: number): number {
  const a = alphaDeg * DEG;
  return (Math.sin(a) + (Math.PI - a) * Math.cos(a)) / Math.PI;
}

/** The generic sunlit ball of SPEC-SKY 4: every moon, dwarf planet and small body without a formula of its own. */
export function bodyMagnitude(albedo: number, radiusKm: number, rAu: number, dAu: number, alphaDeg: number): number {
  const a = Math.min(alphaDeg, 179.99);
  return V_SUN_1AU - 2.5 * Math.log10(albedo * lambertPhase(a)) - 5 * Math.log10(radiusKm / AU_KM) + 5 * Math.log10(rAu * dAu);
}

// ---------------------------------------------------------------- 5. planets (Mallama & Hilton 2018) and the Moon
export type PlanetName = "Mercury" | "Venus" | "Earth" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune";
export const SATURN_POLE_RADEC = [40.589, 83.537] as const;
export const URANUS_POLE_RADEC = [257.311, -15.175] as const;

/** Planetocentric latitude (degrees) of the point on `body` under `target`. Positions in one unit, J2000 ecliptic. */
export function subLatitudeDeg(poleRaDec: readonly [number, number], body: Vec3, target: Vec3): number {
  const pole = equToEcl(radecToUnit(poleRaDec[0], poleRaDec[1]));
  return Math.asin(Math.max(-1, Math.min(1, vDot(pole, vUnit(vSub(target, body)))))) / DEG;
}

/** Decision S6: beyond a formula's published range, continue with the Lambert curve, joined at the limit. */
function lambertTail(vAtLimit: number, limit: number, alpha: number): number {
  const a = Math.min(alpha, 179.99);
  return vAtLimit - 2.5 * Math.log10(lambertPhase(a) / lambertPhase(limit));
}

type PlanetGeometry = { rAu: number; dAu: number; alphaDeg: number; year?: number; subObserverLatDeg?: number; subSunLatDeg?: number };

/** Magnitude reduced to r = d = 1 AU, with the `extrapolated` flag of SPEC-SKY 5.2. */
export function planetV10(planet: PlanetName, a: number, year = 2000, subObs = 0, subSun = 0): [number, boolean] {
  switch (planet) {
    case "Mercury": {
      const v = -0.613 + 6.328e-2 * a - 1.6336e-3 * a ** 2 + 3.3644e-5 * a ** 3 - 3.4265e-7 * a ** 4 + 1.6893e-9 * a ** 5 - 3.0334e-12 * a ** 6;
      return [v, !(a >= 2.1 && a <= 169.5)];
    }
    case "Venus": {
      if (a <= 163.7) return [-4.384 - 1.044e-3 * a + 3.687e-4 * a ** 2 - 2.814e-6 * a ** 3 + 8.938e-9 * a ** 4, false];
      const b = Math.min(a, 179);
      return [236.05828 - 2.81914 * b + 8.39034e-3 * b ** 2, a > 179];
    }
    case "Earth": {
      const f = (x: number) => -3.99 - 1.06e-3 * x + 2.054e-4 * x ** 2;
      if (a <= 170) return [f(a), false];
      return [lambertTail(f(170), 170, a), true];
    }
    case "Mars": {
      if (a <= 50) return [-1.601 + 0.02267 * a - 0.0001302 * a ** 2, false];
      return [-0.367 - 0.02573 * a + 0.0003445 * a ** 2, a > 120];
    }
    case "Jupiter": {
      if (a <= 12) return [-9.395 - 3.7e-4 * a + 6.16e-4 * a ** 2, false];
      const f = (x: number) => {
        const u = x / 180;
        return -9.428 - 2.5 * Math.log10(1 - 1.507 * u - 0.363 * u ** 2 - 0.062 * u ** 3 + 2.809 * u ** 4 - 1.876 * u ** 5);
      };
      if (a <= 130) return [f(a), false];
      return [lambertTail(f(130), 130, a), true];
    }
    case "Saturn": {
      const sameSide = subObs * subSun > 0;
      const beta = sameSide ? Math.sqrt(subObs * subSun) * DEG : 0;
      const f10 = (x: number) => -8.914 - 1.825 * Math.sin(beta) + 0.026 * x - 0.378 * Math.sin(beta) * Math.exp(-2.25 * x);
      const f12 = (x: number) => -8.94 + 2.446e-4 * x + 2.672e-4 * x ** 2 - 1.505e-6 * x ** 3 + 4.767e-9 * x ** 4;
      const wide = beta / DEG > 27;
      if (a <= 6.5) return [f10(a), wide];
      if (a <= 150) return [f10(6.5) + f12(a) - f12(6.5), true];
      return [lambertTail(f10(6.5) + f12(150) - f12(6.5), 150, a), true];
    }
    case "Uranus": {
      const phi = 0.5 * (Math.abs(subObs) + Math.abs(subSun));
      const ph = (x: number) => 6.587e-3 * x + 1.045e-4 * x ** 2;
      const f = (x: number) => -7.11 - 8.4e-4 * phi + (x <= 3.1 ? 0 : ph(x) - ph(3.1));
      if (a <= 154) return [f(a), false];
      return [lambertTail(f(154), 154, a), true];
    }
    case "Neptune": {
      const v0 = Math.max(-7.0, Math.min(-6.89, -6.89 - 0.0054 * (year - 1980)));
      const ph = (x: number) => 7.944e-3 * x + 9.617e-5 * x ** 2;
      const f = (x: number) => v0 + (x <= 1.9 ? 0 : ph(x) - ph(1.9));
      if (a <= 133) return [f(a), false];
      return [lambertTail(f(133), 133, a), true];
    }
  }
}

/** Apparent V of a planet from any observer (SPEC-SKY 5.1, 5.2). */
export function planetMagnitude(planet: PlanetName, g: PlanetGeometry): Brightness {
  const [v10, extrapolated] = planetV10(planet, g.alphaDeg, g.year ?? 2000, g.subObserverLatDeg ?? 0, g.subSunLatDeg ?? 0);
  return { v: v10 + 5 * Math.log10(g.rAu * g.dAu), extrapolated };
}

/** The Earth's Moon (SPEC-SKY 5.3). r in AU, d in km. Earthshine is not included. */
export function moonMagnitude(rSunMoonAu: number, dObserverMoonKm: number, alphaDeg: number): Brightness {
  const lim = 170;
  const f = (x: number) => -12.717 + 1.49 * (x * DEG) + 0.0431 * (x * DEG) ** 4;
  const geo = 5 * Math.log10((rSunMoonAu * dObserverMoonKm) / MOON_MEAN_DISTANCE_KM);
  if (alphaDeg <= lim) return { v: f(alphaDeg) + geo, extrapolated: false };
  return { v: lambertTail(f(lim), lim, alphaDeg) + geo, extrapolated: true };
}

// ---------------------------------------------------------------- 6. light-time
/**
 * τ = |body(t − τ) − observer(t)| / c, by fixed-point iteration (SPEC-SKY 6). Only the body is retarded.
 * `bodyAt(jd)` gives AU; the observer is in AU. Returns τ in days and the seen (retarded) position.
 */
export function lightTimeDays(bodyAt: (jd: number) => Vec3, observerAu: Vec3, jd: number): { tauDays: number; seen: Vec3 } {
  let tau = 0;
  for (let k = 0; k < 10; k++) {
    const p = bodyAt(jd - tau);
    const next = vNorm(vSub(p, observerAu)) / C_AU_DAY;
    if (Math.abs(next - tau) < 1e-10) {
      tau = next;
      break;
    }
    tau = next;
  }
  return { tauDays: tau, seen: bodyAt(jd - tau) };
}

export const lightTimeSeconds = (distanceAu: number): number => distanceAu * LIGHT_S_PER_AU;

// ---------------------------------------------------------------- 9. eclipse and shadow geometry
export type Overlap = { kind: "none" | "partial" | "annular" | "total"; magnitude: number; obscuration: number };

export const angularRadius = (radius: number, distance: number): number => Math.asin(Math.min(1, radius / distance));

/** Two discs on the sky, radians (SPEC-SKY 9.1). Magnitude: share of the source's diameter; obscuration: of its area. */
export function discOverlap(thetaSrc: number, thetaOcc: number, sep: number): Overlap {
  const s = thetaSrc;
  const o = thetaOcc;
  const d = sep;
  if (d >= s + o) return { kind: "none", magnitude: 0, obscuration: 0 };
  if (d <= Math.abs(o - s)) {
    if (o >= s) return { kind: "total", magnitude: o / s, obscuration: 1 };
    return { kind: "annular", magnitude: o / s, obscuration: (o / s) ** 2 };
  }
  const clamp = (x: number) => Math.max(-1, Math.min(1, x));
  const a1 = Math.acos(clamp((d * d + s * s - o * o) / (2 * d * s)));
  const a2 = Math.acos(clamp((d * d + o * o - s * s) / (2 * d * o)));
  const lens = s * s * (a1 - Math.sin(a1) * Math.cos(a1)) + o * o * (a2 - Math.sin(a2) * Math.cos(a2));
  return { kind: "partial", magnitude: (s + o - d) / (2 * s), obscuration: lens / (Math.PI * s * s) };
}

/** What an observer anywhere sees of a source behind an occulter. Positions and radii in one unit. */
export function eclipseFrom(observer: Vec3, source: Vec3, rSource: number, occulter: Vec3, rOcculter: number): Overlap {
  const ds = vSub(source, observer);
  const dOcc = vSub(occulter, observer);
  if (vNorm(dOcc) >= vNorm(ds)) return { kind: "none", magnitude: 0, obscuration: 0 };
  return discOverlap(angularRadius(rSource, vNorm(ds)), angularRadius(rOcculter, vNorm(dOcc)), angleBetween(ds, dOcc));
}

/** The umbra's length behind the occulter (null if the occulter is the larger) and the half-angles, degrees (SPEC-SKY 9.2). */
export function shadowCones(rSource: number, rOcculter: number, distance: number): { umbraLengthKm: number | null; umbraHalfAngleDeg: number; penumbraHalfAngleDeg: number } {
  const umbraLengthKm = rSource > rOcculter ? (distance * rOcculter) / (rSource - rOcculter) : null;
  const fu = rSource > rOcculter ? Math.asin((rSource - rOcculter) / distance) : 0;
  return { umbraLengthKm, umbraHalfAngleDeg: fu / DEG, penumbraHalfAngleDeg: Math.asin((rSource + rOcculter) / distance) / DEG };
}

/** The shadow of an occulter at a point (SPEC-SKY 9.3). umbraRadius < 0 past the tip (antumbra). */
export function shadowAt(source: Vec3, rSource: number, occulter: Vec3, rOcculter: number, point: Vec3): { behind: number; offAxis: number; umbraRadius: number; penumbraRadius: number } {
  const axis = vUnit(vSub(occulter, source));
  const rel = vSub(point, occulter);
  const x = vDot(rel, axis);
  const s = vNorm(vSub(rel, vScale(axis, x)));
  const D = vNorm(vSub(occulter, source));
  const fu = Math.asin((rSource - rOcculter) / D);
  const fp = Math.asin((rSource + rOcculter) / D);
  return {
    behind: x,
    offAxis: s,
    umbraRadius: (rOcculter / Math.sin(fu) - x) * Math.tan(fu),
    penumbraRadius: (rOcculter / Math.sin(fp) + x) * Math.tan(fp),
  };
}

/** Is a point in shadow (SPEC-SKY 9.3)? */
export function inShadow(s: ReturnType<typeof shadowAt>): "umbra" | "penumbra" | "none" {
  if (s.behind > 0 && s.offAxis < s.umbraRadius) return "umbra";
  if (s.behind > 0 && s.offAxis < s.penumbraRadius) return "penumbra";
  return "none";
}

/** Lunar eclipse from geocentric Sun and Moon in km (SPEC-SKY 9.4, Danjon's rule). */
export function lunarEclipse(sunKm: Vec3, moonKm: Vec3): { umbral: number; penumbral: number; gamma: number; kind: "total" | "partial" | "penumbral" | "none" } {
  const s = shadowAt(sunKm, SUN_RADIUS_KM, [0, 0, 0], EARTH_SHADOW_RADIUS_KM, moonKm);
  const umbral = (s.umbraRadius + MOON_RADIUS_KM - s.offAxis) / (2 * MOON_RADIUS_KM);
  const penumbral = (s.penumbraRadius + MOON_RADIUS_KM - s.offAxis) / (2 * MOON_RADIUS_KM);
  const kind = umbral >= 1 ? "total" : umbral > 0 ? "partial" : penumbral > 0 ? "penumbral" : "none";
  return { umbral, penumbral, gamma: s.offAxis / EARTH_EQ_RADIUS_KM, kind };
}

/** The least distance from a target's centre to the line from the source through the occulter (SPEC-SKY 9.5). */
export function shadowAxisMiss(source: Vec3, occulter: Vec3, targetCentre: Vec3): number {
  const axis = vUnit(vSub(occulter, source));
  const rel = vSub(targetCentre, occulter);
  return vNorm(vSub(rel, vScale(axis, vDot(rel, axis))));
}

// ---------------------------------------------------------------- 10. moons
export type MoonName = (typeof MOON_ROWS)[number]["name"];
export type MoonRow = (typeof MOON_ROWS)[number];
export const MOONS = Object.fromEntries(MOON_ROWS.map((m) => [m.name, m])) as { readonly [K in MoonName]: Extract<MoonRow, { name: K }> };

/** SPEC-SKY 10.5: a worst angle over 5° means the place along the orbit is approximate. */
export const MOON_ACCURACY = Object.fromEntries(
  MOON_ROWS.map((m) => [m.name, { worstAngleDeg: m.worstAngleDeg, from: 1970, to: 2050, alongOrbitApproximate: m.worstAngleDeg > 5 }]),
) as Record<MoonName, { worstAngleDeg: number; from: number; to: number; alongOrbitApproximate: boolean }>;

/** The tag of a fitted moon at an instant (SPEC-SKY 10.5, ARCHITECTURE 6.6). */
export function moonTag(moon: MoonName, jd: number): { tag: "model" | "illustration"; alongOrbitApproximate: boolean } {
  const acc = MOON_ACCURACY[moon];
  const year = 2000 + (jd - J2000) / JULIAN_YEAR_D;
  return { tag: year >= acc.from && year <= acc.to ? "model" : "illustration", alongOrbitApproximate: acc.alongOrbitApproximate };
}

/** Days for the mean longitude to go once round (SPEC-SKY 10.4). */
export const moonPeriodDays = (moon: MoonName): number => 360 / Math.abs(MOONS[moon].LRate);

export function solveKepler(meanAnomalyRad: number, e: number): number {
  const twoPi = 2 * Math.PI;
  const M = ((meanAnomalyRad % twoPi) + twoPi) % twoPi;
  let E = e < 0.8 ? M : Math.PI;
  for (let k = 0; k < 60; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-14) break;
  }
  return E;
}

/** Planet-centred position of a moon, km, J2000 ecliptic (SPEC-SKY 10.2). */
export function moonPositionKm(moon: MoonName, jd: number): Vec3 {
  const el = MOONS[moon];
  const t = jd - J2000;
  const a = el.aKm;
  const e = el.e;
  const i = el.iDeg * DEG;
  const node = (el.nodeDeg + el.nodeRate * t) * DEG;
  const w = (el.periDeg + el.periRate * t) * DEG - node;
  const M = (el.LDeg + el.LRate * t) * DEG - node - w;
  const E = solveKepler(M, e);
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w);
  const sw = Math.sin(w);
  const cn = Math.cos(node);
  const sn = Math.sin(node);
  const ci = Math.cos(i);
  const si = Math.sin(i);
  return [(cn * cw - sn * sw * ci) * x + (-cn * sw - sn * cw * ci) * y, (sn * cw + cn * sw * ci) * x + (-sn * sw + cn * cw * ci) * y, sw * si * x + cw * si * y];
}

// ---------------------------------------------------------------- 11. cycles
/** Time between alignments of two cycles. `retrograde` when they turn opposite ways (SPEC-SKY 11). */
export function synodicPeriod(pInner: number, pOuter: number, retrograde = false): number {
  if (retrograde) return 1 / (1 / pInner + 1 / pOuter);
  return 1 / Math.abs(1 / pInner - 1 / pOuter);
}

// Convergents (vector CYC-02) are the calendar lab's, in packages/physics. SPEC-SKY 11 says sky "calls" that code;
// ARCHITECTURE 7.5 settles it: sky does not import physics, the app passes sky's numbers to it.
export * from "./stars.ts";
/** The catalogue rows the U3 vectors name (sky_ref.py STARS): the lessons use them where a vector is quoted (Lesson 10). */
export { REF_STARS, type StarRow } from "./stars.fixture.ts";
export * from "./galaxy.ts";
