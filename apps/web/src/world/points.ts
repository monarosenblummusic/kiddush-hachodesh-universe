/**
 * V2 (docs/V2-DESIGN.md D2, D3): the Sun's disc and glare as pure numbers, so the materials only read them.
 * No three, no DOM. Step 5 adds the far worlds' points (D4) here.
 */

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
