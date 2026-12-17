/**
 * V2 (docs/V2-DESIGN.md D2, D3): the Sun's disc and glare as pure numbers, so the materials only read them.
 * No three, no DOM. Step 5 adds the far worlds' points (D4) here.
 */
import { magnitudeToLux } from "@khu/sky";
import { discness } from "../render/exposure.ts";
import { starPoint } from "./sky.ts";

/** The Sun's limb darkening at 550 nm: I(μ)/I(1) = 0.3 + 0.93μ − 0.23μ² (the limb is 30 % of the centre). */
export const limbDarkening = (mu: number): number => {
  const m = Math.min(1, Math.max(0, mu));
  return 0.3 + 0.93 * m - 0.23 * m * m;
};

/** The limb law's mean over the disc (area-weighted, ∫ I(μ)·2μ dμ): 0.805. */
export const limbDiscMean = (): number => 0.3 + (0.93 * 2) / 3 - 0.23 / 2;

/** The Sun's peak drawn above its own white, by drawn diameter: 64 at 2 px or less, 1.6 at 24 px or more (D2). */
export const SUN_PEAK_SMALL = 64;
export const SUN_PEAK_LARGE = 1.6;
const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function sunPeak(sizePx: number): number {
  const t = smoothstep(2, 24, sizePx);
  return Math.exp((1 - t) * Math.log(SUN_PEAK_SMALL) + t * Math.log(SUN_PEAK_LARGE));
}

/** The low tier's drawn glare: its reach beyond the limb, px, for the Sun d magnitudes over the star limit (D3). */
export const GLARE_MAX_PX = 96;
export function glareRadiusPx(d: number): number {
  if (!(d > 12)) return 0;
  return Math.min(GLARE_MAX_PX, 6 * (d - 12));
}

/** The glare's value `s` px beyond the limb: a²/(a² + s²), a = 4 px, faded out between 0.6R and R. */
export const GLARE_CORE_PX = 4;
export function glareProfile(s: number, R: number): number {
  if (s <= 0) return 1;
  const a2 = GLARE_CORE_PX * GLARE_CORE_PX;
  return (a2 / (a2 + s * s)) * (1 - smoothstep(0.6 * R, R, s));
}

/** Whether the low tier draws a glare: not under 4 px of reach, nor when the disc is over 96 px in radius. */
export const glareShown = (R: number, rDiscPx: number): boolean => R >= 4 && rDiscPx <= GLARE_MAX_PX;

// ---------------------------------------------------------------- D4: far worlds as points


/** The light of magnitude 0, lux. */
export const E0_LUX = magnitudeToLux(0);
/** A point's colour boost at d magnitudes over the limit: 1 to d = 12, up to 64 (the Sun) by d = 16.5. */
export const POINT_BOOST_MAX = 64;

/**
 * A world drawn as a point by the stars' rule: a planet of magnitude m looks like a star of magnitude m beside it.
 * It fades out as its disc grows from 0.5 to 2 px (the disc fades in by the same rule, ARCHITECTURE 5.3).
 */
export function bodyPoint(lux: number, limitMag: number, discSizePx: number): { mag: number; sizePx: number; alpha: number; boost: number } {
  if (!(lux > 0)) return { mag: Infinity, sizePx: 0, alpha: 0, boost: 1 };
  const mag = -2.5 * Math.log10(lux / E0_LUX);
  const p = starPoint(mag, limitMag);
  const d = limitMag - mag;
  const boost = Math.min(POINT_BOOST_MAX, Math.max(1, 10 ** (0.4 * (d - 12))));
  return { mag, sizePx: p.sizePx, alpha: Math.max(0, p.alpha) * (1 - discness(discSizePx)), boost };
}

/** A point's colour: the small disc's, largest channel scaled to 1. */
export function pointColour(rgb: readonly [number, number, number]): [number, number, number] {
  const m = Math.max(rgb[0], rgb[1], rgb[2], 1e-9);
  return [rgb[0] / m, rgb[1] / m, rgb[2] / m];
}
