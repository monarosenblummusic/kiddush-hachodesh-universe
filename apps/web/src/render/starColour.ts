/**
 * Star colour from B−V, exactly as SPEC-SKY 3.4 (tested against sky-vectors.json, group `colour`).
 * Lives here until packages/sky arrives in U2, where it becomes sky.starColour.
 */
export type Rgb = readonly [number, number, number];

export function bvToTemperature(bv: number): number {
  const b = Math.min(2.0, Math.max(-0.4, bv));
  return 4600 * (1 / (0.92 * b + 1.7) + 1 / (0.92 * b + 0.62));
}

export function temperatureToXy(tKelvin: number): { x: number; y: number } {
  const T = Math.min(25000, Math.max(1667, tKelvin));
  const x =
    T <= 4000
      ? -0.2661239e9 / T ** 3 - 0.2343589e6 / T ** 2 + 0.8776956e3 / T + 0.17991
      : -3.0258469e9 / T ** 3 + 2.1070379e6 / T ** 2 + 0.2226347e3 / T + 0.24039;
  const y =
    T <= 2222
      ? -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683
      : T <= 4000
        ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
        : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  return { x, y };
}

/**
 * The colours already worked out, by B−V exactly (the catalogues hold a few thousand distinct values, and the sky is
 * remade many times a second while the eye climbs: PHASE4-AUDIT R1). The same numbers, not an approximation.
 */
const COLOURS = new Map<number, Rgb>();
const COLOURS_MAX = 20_000;

/** Linear sRGB with its largest channel 1. Brightness comes from the magnitude, never from this. */
export function starColour(bv: number): Rgb {
  const known = COLOURS.get(bv);
  if (known) return known;
  const c = starColourOf(bv);
  if (COLOURS.size >= COLOURS_MAX) COLOURS.clear();
  COLOURS.set(bv, c);
  return c;
}

function starColourOf(bv: number): Rgb {
  const { x, y } = temperatureToXy(bvToTemperature(Number.isFinite(bv) ? bv : 0.65));
  const X = x / y;
  const Y = 1;
  const Z = (1 - x - y) / y;
  const r = Math.max(0, 3.2406 * X - 1.5372 * Y - 0.4986 * Z);
  const g = Math.max(0, -0.9689 * X + 1.8758 * Y + 0.0415 * Z);
  const b = Math.max(0, 0.0557 * X - 0.204 * Y + 1.057 * Z);
  const m = Math.max(r, g, b);
  return [r / m, g / m, b / m];
}
