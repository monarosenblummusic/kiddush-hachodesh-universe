/**
 * Constellation lines (U3 item 5): the stick figures of data/constellations.json, drawn between the stars as the
 * eye sees them, where they stand at the stars' date (so the lines bend over deep time, ARCHITECTURE 3.2).
 * Pure: no three, no fetch.
 */
export type Constellations = {
  /** HYG id of each star. */
  ids: string[];
  /** The star's tile key, for its names; null for a star with no distance. */
  tiles: (string | null)[];
  /** Per star: x, y, z (pc, J2000 ecliptic, LOCAL; a unit direction for a star with no distance), vx, vy, vz (pc/yr). */
  pv: Float64Array;
  /** A star with no measured distance: kept as a fixed direction (ARCHITECTURE 9.2). */
  far: boolean[];
  /** Absolute magnitude; null for a star with no distance. */
  absMag: (number | null)[];
  lines: Record<string, number[][]>;
};

type Raw = { format: string; lines: Record<string, number[][]>; stars: (string | number | null)[][] };

export function parseConstellations(raw: Raw): Constellations {
  if (raw.format !== "khu-constellations-1") throw new Error(`unknown constellations format ${raw.format}`);
  const n = raw.stars.length;
  const pv = new Float64Array(n * 6);
  raw.stars.forEach((s, i) => {
    for (let j = 0; j < 6; j++) pv[i * 6 + j] = s[2 + j] as number;
  });
  return { ids: raw.stars.map((s) => s[0] as string), tiles: raw.stars.map((s) => s[1] as string | null), pv, far: raw.stars.map((s) => s[1] === null), absMag: raw.stars.map((s) => (s[8] ?? null) as number | null), lines: raw.lines };
}

/**
 * The lines as segments seen from `observerPc` at `jd`: two unit vectors (LOCAL axes) per segment, flat. `only`
 * gives one segment between two star indices instead (for tests and for the card).
 */
export function constellationSegments(c: Constellations, observerPc: readonly [number, number, number], jd: number, only?: [number, number]): Float32Array {
  const dt = (jd - 2451545) / 365.25;
  const dir = new Float64Array(c.ids.length * 3);
  for (let i = 0; i < c.ids.length; i++) {
    const k = i * 6;
    let x = c.pv[k]!, y = c.pv[k + 1]!, z = c.pv[k + 2]!;
    if (!c.far[i]) {
      x += c.pv[k + 3]! * dt - observerPc[0];
      y += c.pv[k + 4]! * dt - observerPc[1];
      z += c.pv[k + 5]! * dt - observerPc[2];
    }
    const r = Math.hypot(x, y, z) || 1;
    dir[i * 3] = x / r;
    dir[i * 3 + 1] = y / r;
    dir[i * 3 + 2] = z / r;
  }
  const pairs: [number, number][] = [];
  if (only) pairs.push(only);
  else for (const polys of Object.values(c.lines)) for (const l of polys) for (let j = 1; j < l.length; j++) pairs.push([l[j - 1]!, l[j]!]);
  const out = new Float32Array(pairs.length * 6);
  pairs.forEach(([a, b], p) => {
    out.set(dir.subarray(a * 3, a * 3 + 3), p * 6);
    out.set(dir.subarray(b * 3, b * 3 + 3), p * 6 + 3);
  });
  return out;
}
