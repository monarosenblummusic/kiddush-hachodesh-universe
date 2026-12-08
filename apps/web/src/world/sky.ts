/**
 * The sky of the ground view, before the HDR work of U2 (ARCHITECTURE 5.5, 5.6):
 * the `gradient` atmosphere, refraction in the picture, which stars show, and the
 * Moon's size from the ground (4.5). Pure functions; the layers draw what they return.
 */
import { refraction } from "@khu/ephemeris";
import { quatConjugate, quatRotate, type Quaternion, type Vec3 } from "@khu/frames";
import type { Tag } from "./hud.ts";

export type Rgb = readonly [number, number, number];
const DEG = Math.PI / 180;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lum = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

const DAY_ZENITH: Rgb = [0.22, 0.42, 0.85];
const DAY_HORIZON: Rgb = [0.62, 0.75, 0.95];
const DAY_HALO: Rgb = [0.3, 0.25, 0.15];
const DUSK_ZENITH: Rgb = [0.1, 0.16, 0.38];
const DUSK_HORIZON: Rgb = [0.25, 0.25, 0.45];
const DUSK_GLOW: Rgb = [1.0, 0.55, 0.25];

/** The day's colours, for a view `viewAltDeg` high and `fromSunDeg` from the Sun. */
function dayPalette(viewAltDeg: number, fromSunDeg: number): Rgb {
  const base = mix(DAY_ZENITH, DAY_HORIZON, 1 - smoothstep(0, 40, viewAltDeg));
  const halo = Math.exp(-fromSunDeg / 12);
  return [clamp01(base[0] + DAY_HALO[0] * halo), clamp01(base[1] + DAY_HALO[1] * halo), clamp01(base[2] + DAY_HALO[2] * halo)];
}

/** Twilight's colours: deep blue overhead, an orange glow low over the place the Sun went down. Never brighter than the day's. */
function duskPalette(viewAltDeg: number, fromSunDeg: number, day: Rgb): Rgb {
  const base = mix(DUSK_ZENITH, DUSK_HORIZON, 1 - smoothstep(0, 40, viewAltDeg));
  const glow = Math.exp(-fromSunDeg / 35) * Math.exp(-Math.max(0, viewAltDeg) / 12);
  const c: Rgb = [clamp01(base[0] + DUSK_GLOW[0] * glow), clamp01(base[1] + DUSK_GLOW[1] * glow), clamp01(base[2] + DUSK_GLOW[2] * glow)];
  const k = Math.min(1, lum(day) / Math.max(lum(c), 1e-9));
  return [c[0] * k, c[1] * k, c[2] * k];
}

export type Atmosphere = {
  tag: Tag;
  /** Display colour 0..1 of the sky in a direction `viewAltDeg` high and `fromSunDeg` from the Sun, with the Sun `sunAltDeg` high. */
  colour(viewAltDeg: number, fromSunDeg: number, sunAltDeg: number): Rgb;
  /** ARCHITECTURE 5.6's interface: sky luminance in cd/m², from directions in east-north-up axes. */
  skyLuminance(viewDir: Vec3, sunDir: Vec3, heightM: number): Rgb;
  /** How much light gets through, 0..1 per channel: dims and reddens near the horizon. */
  transmittance(viewDir: Vec3, heightM: number): Rgb;
};

/** A blue day sky's luminance, cd/m², to give the gradient's colours a physical scale for the interface. */
const DAY_SKY_CD_M2 = 5000;
const altOf = (v: Vec3) => Math.asin(Math.max(-1, Math.min(1, v.z / Math.hypot(v.x, v.y, v.z)))) / DEG;
const angle = (a: Vec3, b: Vec3) =>
  Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y + a.z * b.z) / (Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z))))) / DEG;

/** Version 1's "twilight sky gradient", keyed to the Sun's height (ARCHITECTURE 5.6). Illustration. */
export const GRADIENT: Atmosphere = {
  tag: "illustration",
  colour(viewAltDeg, fromSunDeg, sunAltDeg) {
    const e = clamp01((sunAltDeg + 18) / 26); // 0 at −18°, 1 at +8°
    const bright = e * e;
    const day = dayPalette(viewAltDeg, fromSunDeg);
    const p = mix(duskPalette(viewAltDeg, fromSunDeg, day), day, smoothstep(-4, 6, sunAltDeg));
    return [p[0] * bright, p[1] * bright, p[2] * bright];
  },
  skyLuminance(viewDir, sunDir) {
    const c = GRADIENT.colour(altOf(viewDir), angle(viewDir, sunDir), altOf(sunDir));
    return [c[0] * DAY_SKY_CD_M2, c[1] * DAY_SKY_CD_M2, c[2] * DAY_SKY_CD_M2];
  },
  transmittance(viewDir) {
    const alt = Math.max(0, altOf(viewDir));
    // Kasten & Young's air mass, with a rough extinction per channel (Illustration).
    const airmass = 1 / (Math.sin(alt * DEG) + 0.50572 * (alt + 6.07995) ** -1.6364);
    return [Math.exp(-0.1 * airmass), Math.exp(-0.17 * airmass), Math.exp(-0.3 * airmass)];
  },
};

/** The altitude at which a body whose airless altitude is `altDeg` is seen, as horizontal() gives it. */
export function liftAltitude(altDeg: number): number {
  return altDeg + refraction(altDeg);
}

/** Lifts a vector given in east-north-up axes by refraction; its length and azimuth are kept. */
export function liftEnu(v: Vec3): Vec3 {
  const r = Math.hypot(v.x, v.y, v.z);
  const h = Math.hypot(v.x, v.y);
  if (r === 0 || h === 0) return v;
  const alt = Math.atan2(v.z, h) / DEG;
  const lifted = liftAltitude(alt) * DEG;
  const k = (r * Math.cos(lifted)) / h;
  return { x: v.x * k, y: v.y * k, z: r * Math.sin(lifted) };
}

/** The same lift for a vector in ecliptic axes, given the rotation from the site's east-north-up axes to the ecliptic. */
export function liftEcliptic(v: Vec3, enuToEcliptic: Quaternion): Vec3 {
  return quatRotate(enuToEcliptic, liftEnu(quatRotate(quatConjugate(enuToEcliptic), v)));
}

/** The faintest star shown: 6.5 under a dark sky or in space (`sunAltDeg` null); none by day (ARCHITECTURE 5.5's limit, before U2's exposure). */
export function starLimitMag(sunAltDeg: number | null): number {
  if (sunAltDeg === null) return 6.5;
  const t = clamp01((2 - sunAltDeg) / 20); // 0 with the Sun 2° up, 1 at 18° down
  return -2 + 8.5 * t;
}

/** How a star of magnitude `mag` is drawn when the limit is `limit`. */
export function starPoint(mag: number, limit: number): { sizePx: number; alpha: number } {
  const d = Math.max(0, limit - mag);
  return { sizePx: 1 + 1.2 * Math.sqrt(d), alpha: 1 - 10 ** (-0.4 * d) };
}

/** The Moon is drawn 3× larger in the ground view, with a "×3" tag, and at true size in the telescope (ARCHITECTURE 4.5). */
export const MOON_GROUND_FACTOR = 3;
/** A field of view this narrow or narrower is the telescope. */
export const TELESCOPE_FOV_DEG = 10;
export function moonGroundFactor(standing: boolean, fovDeg: number): number {
  return standing && fovDeg > TELESCOPE_FOV_DEG ? MOON_GROUND_FACTOR : 1;
}
