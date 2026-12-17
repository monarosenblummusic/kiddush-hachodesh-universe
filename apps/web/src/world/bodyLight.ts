/**
 * V1b: how much light a world's surface sends back (ARCHITECTURE 5.3; docs/V1B-DESIGN.md D5). Pure: no three, no DOM.
 *
 * The shader (render/materials/body.ts) writes `khuE × reflectance ÷ π × f(μ0, μ) × eclipse factor`, where khuE is
 * the sunlight at the body in display units (the worlds' exposure × sunlight lux), the reflectance is the body's
 * albedo carried by its map, and f is its reflectance law. This file holds the law, the albedos and the tints in
 * TypeScript, so the tests can check what the shader draws.
 */
import { BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { bodyMagnitude, magnitudeToLux, moonMagnitude, planetMagnitude, sunMagnitude, type PlanetName } from "@khu/sky";
import { E_MAX } from "../render/exposure.ts";

const DEG = Math.PI / 180;
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/**
 * Visual geometric albedo of the planets (NSSDC planetary fact sheets, as render/eye.ts PLANET_ALBEDO; the moons and
 * small bodies take BODY_TABLE's). Geometric, not Bond: it is what a picture of the disc at full phase shows.
 */
export const GEOMETRIC_ALBEDO: Partial<Record<BodyId, number>> = {
  Mercury: 0.142, Venus: 0.689, Earth: 0.434, Mars: 0.17, Jupiter: 0.538, Saturn: 0.499, Uranus: 0.488, Neptune: 0.442,
};
/** A body with no single albedo (Iapetus, two-faced) takes the Moon's, as render/eye.ts does. */
export const FALLBACK_ALBEDO = 0.12;

export function geometricAlbedo(id: BodyId): number {
  return GEOMETRIC_ALBEDO[id] ?? BODY_TABLE[id]?.albedo ?? FALLBACK_ALBEDO;
}

/** A reflectance law: `f = L·2μ0/(μ0+μ) + (1−L)·μ0^k·μ^(k−1)`; L = null means the lunar-Lambert phase weighting. */
export type Law = { lunar: boolean; k: number };

/** Bodies drawn by Lambert's law (thick air or cloud): the Earth, Venus, Titan and the giants. */
const LAMBERT = new Set<string>(["Venus", "Earth", "Titan", "Jupiter", "Saturn", "Uranus", "Neptune"]);
/**
 * Mars: Minnaert's law with k = 0.7, a softly darkened limb (drawing decision within the 0.6–0.8 the literature gives
 * near opposition; docs/V1B-DESIGN.md F2).
 */
export const MARS_K = 0.7;

export function lawOf(id: BodyId): Law {
  if (id === "Mars") return { lunar: false, k: MARS_K };
  if (LAMBERT.has(id)) return { lunar: false, k: 1 };
  return { lunar: true, k: 1 };
}

/**
 * The lunar-Lambert weight at phase angle α (degrees): exp(−α / 60°), the exponential form of McEwen's phase weighting
 * (McEwen 1991, Icarus 92, 298; the form used in stereophotoclinometry, arXiv:2504.08252 eq. 23). 1 at full phase, the
 * Lommel–Seeliger term then flattens the disc; it falls towards Lambert as the phase grows.
 */
export const lunarWeight = (alphaDeg: number): number => Math.exp(-Math.max(0, alphaDeg) / 60);

/** L of a law at phase angle α. */
export const lawL = (law: Law, alphaDeg: number): number => (law.lunar ? lunarWeight(alphaDeg) : 0);

/** The law's value for a surface element: μ0 the cosine of the Sun's height, μ of the eye's. 0 on the night side. */
export function reflectance(mu0: number, mu: number, L: number, k: number): number {
  if (mu0 <= 0) return 0;
  const m = Math.max(mu, 1e-3);
  return L * ((2 * mu0) / (mu0 + m + 1e-4)) + (1 - L) * mu0 ** k * m ** (k - 1);
}

/** The law's mean over the disc at full phase (μ0 = μ): L + (1 − L)·2/(2k + 1). Lambert 2/3, lunar 1. */
export const fullDiscMean = (L: number, k: number): number => L + ((1 - L) * 2) / (2 * k + 1);

/** The reflectance scale A: the disc at full phase carries the geometric albedo; no surface above 1. */
export function reflectanceScale(id: BodyId): number {
  const law = lawOf(id);
  return Math.min(1, geometricAlbedo(id) / fullDiscMean(lawL(law, 0), law.k));
}

/**
 * The law's exponent at phase angle `phaseDeg`. Minnaert's k below 1 runs without bound toward the limb at high phase:
 * crescent Mars drew a bright edge line at 7.9 times the centre (V1B-AUDIT S6). k rises to 1 (Lambert) by 90°.
 */
export function lawK(law: Law, phaseDeg: number): number {
  if (law.lunar || law.k >= 1) return law.k;
  return law.k + (1 - law.k) * Math.min(1, Math.max(0, phaseDeg / 90));
}

/**
 * Where a map's 99th percentile is put, as a share of white: a little under it, so the zones just below that
 * percentile at the centre of the disc are not drawn at the tone curve's top either (low tier: 2.2 % of Jupiter's
 * disc over 225 at 1.0, against the audit's 2 %).
 */
export const MAP_HEADROOM = 0.85;

/**
 * The material colour that multiplies a map with linear mean `mean` so the surface's mean luminance is A. With the
 * map's 99th-percentile luminance `p99` (data/surfaces.json), the gain stops where the brightest 1 % of the map reach
 * MAP_HEADROOM of white: a processed map has more contrast than the planet, and past that its bright zones were written flat white
 * with no detail (V1B-AUDIT B2). The body is then drawn darker than its albedo rather than without its clouds.
 */
export function albedoTint(mean: readonly number[], A: number, p99?: number): [number, number, number] {
  const k = Math.min(A / Math.max(lum(mean), 1e-6), p99 ? MAP_HEADROOM / Math.max(p99, 1e-6) : Infinity);
  return [k, k, k];
}

/** The mean luminance a map is drawn at under albedoTint: A, or less where p99 caps the gain. */
export const mapLuminance = (mean: readonly number[], A: number, p99?: number): number => albedoTint(mean, A, p99)[0] * lum(mean);

/** For a map drawn by its brightness alone (Neptune): the tint of render/surfaces.ts lumaTint, at mean luminance A, capped as albedoTint is (no channel past 1 at p99). */
export function albedoLumaTint(mean: readonly number[], target: readonly number[], A: number, p99?: number): [number, number, number] {
  let k = A / Math.max(lum(target), 1e-6) / Math.max(lum(mean), 1e-6);
  if (p99) k = Math.min(k, MAP_HEADROOM / Math.max(p99 * Math.max(target[0]!, target[1]!, target[2]!), 1e-6));
  return [target[0]! * k, target[1]! * k, target[2]! * k];
}

/** A plain colour (no map) scaled to luminance A. */
export function albedoColour(colour: readonly number[], A: number): [number, number, number] {
  const k = A / Math.max(lum(colour), 1e-6);
  return [colour[0]! * k, colour[1]! * k, colour[2]! * k];
}

// ---- The Earth (no cloud in Blue Marble; docs/V1B-DESIGN.md D5, F1) ----

/** The Blue Marble map's white (fresh snow) as albedo 0.8 (drawing decision). */
export const EARTH_MAP_SCALE = 0.8;
/** The low tier's haze, where no scattering shell is drawn: open ocean at its 16 December display value. */
export const EARTH_HAZE_V1B: readonly [number, number, number] = [0.019, 0.032, 0.064];
/** Water reflects about 2% at normal incidence, half of what the standard material assumes. */
export const EARTH_SPEC = 0.5;

// ---- Sunlight and the worlds' exposure ----

/** Sunlight falling on a surface at `rAu` from the Sun, lux (ARCHITECTURE 5.3: 126,382 lux at 1 AU). */
export const sunLuxAt = (rAu: number): number => magnitudeToLux(sunMagnitude(rAu));

/** The sunlight a body's shader is given, in display units: the worlds' exposure × sunlight lux, at most E_MAX. */
export const bodyE = (exposure: number, rAu: number): number => Math.min(E_MAX, exposure * sunLuxAt(rAu));

/** Phase angle at the eye, degrees, from unit vectors body→Sun and body→eye. */
export function phaseAngleDeg(toSun: readonly number[], toEye: readonly number[]): number {
  const d = toSun[0]! * toEye[0]! + toSun[1]! * toEye[1]! + toSun[2]! * toEye[2]!;
  return Math.acos(Math.max(-1, Math.min(1, d))) / DEG;
}

// ---------------------------------------------------------------- V2-DESIGN D6: the phase gain (V1b-4)

const DISC_GRID = 48;
const discCache = new Map<string, number>();

/** The law's mean over the visible disc at phase α, as drawn (its L and k at that phase), not normalised. */
function lawDiscRaw(law: Law, alphaDeg: number): number {
  const a = (alphaDeg * Math.PI) / 180;
  const sx = Math.sin(a);
  const sz = Math.cos(a);
  const L = lawL(law, alphaDeg);
  const k = lawK(law, alphaDeg);
  let sum = 0;
  let n = 0;
  for (let i = 0; i < DISC_GRID; i++) {
    for (let j = 0; j < DISC_GRID; j++) {
      const x = ((i + 0.5) / DISC_GRID) * 2 - 1;
      const y = ((j + 0.5) / DISC_GRID) * 2 - 1;
      const r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      sum += reflectance(x * sx + z * sz, z, L, k);
      n++;
    }
  }
  return sum / n;
}

/**
 * The law's mean over the visible disc at phase α ÷ its mean at full phase (numeric, 48 × 48, cached per 0.5°): how the
 * drawn disc's light falls with phase before any gain.
 */
export function lawDisc(law: Law, alphaDeg: number): number {
  const q = Math.round(Math.min(179.5, Math.max(0, alphaDeg)) * 2) / 2;
  const key = `${law.lunar ? "l" : "m"}${law.k}:${q}`;
  let v = discCache.get(key);
  if (v === undefined) {
    v = lawDiscRaw(law, q) / lawDiscRaw(law, 0);
    discCache.set(key, v);
  }
  return v;
}

const PLANETS = new Set<string>(["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]);

/** The body's catalogue brightness at phase α against full phase, at fixed distances: 10^(−0.4·(V(α) − V(0))). */
export function skyPhase(id: BodyId, alphaDeg: number): { ratio: number; extrapolated: boolean } {
  if (id === "Moon") {
    const a = moonMagnitude(1, 384400, alphaDeg);
    const z = moonMagnitude(1, 384400, 0);
    return { ratio: 10 ** (-0.4 * (a.v - z.v)), extrapolated: a.extrapolated };
  }
  if (PLANETS.has(id)) {
    const p = id as PlanetName;
    const a = planetMagnitude(p, { alphaDeg, rAu: 1, dAu: 1 });
    const z = planetMagnitude(p, { alphaDeg: 0, rAu: 1, dAu: 1 });
    return { ratio: 10 ** (-0.4 * (a.v - z.v)), extrapolated: a.extrapolated };
  }
  const A = geometricAlbedo(id);
  const R = BODY_TABLE[id].radiusKm;
  return { ratio: 10 ** (-0.4 * (bodyMagnitude(A, R, 1, 1, alphaDeg) - bodyMagnitude(A, R, 1, 1, 0))), extrapolated: false };
}

/** Bodies whose disc takes the gain: every body on the lunar law, and Mars (V2-DESIGN D6; not the Lambert worlds). */
export const takesPhaseGain = (id: BodyId): boolean => id !== "Sun" && (lawOf(id).lunar || id === "Mars");

/**
 * The phase gain: the catalogue's brightness at this phase over the drawn law's, clamped to 0.1..1.5, so the disc and
 * the magnitude agree at every phase. 1 for the worlds drawn by Lambert.
 */
export function phaseGain(id: BodyId, alphaDeg: number): { gain: number; extrapolated: boolean } {
  if (!takesPhaseGain(id)) return { gain: 1, extrapolated: false };
  const sky = skyPhase(id, alphaDeg);
  const g = sky.ratio / Math.max(lawDisc(lawOf(id), alphaDeg), 1e-9);
  return { gain: Math.min(1.5, Math.max(0.1, g)), extrapolated: sky.extrapolated };
}
