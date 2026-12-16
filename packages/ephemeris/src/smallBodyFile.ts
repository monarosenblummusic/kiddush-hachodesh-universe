/**
 * The asteroid file (U5, docs/U5-PLAN.md section 1): many small bodies on two-body orbits, from the JPL Small-Body
 * Database, for one draw call. Pure: no fetch, no DOM. Built by data/build/asteroids.ts.
 *
 * Format, little-endian:
 *   "KHUA" (4 bytes), version u32 = 1, count N u32, reserved u32
 *   then N × f32 each: a (AU), e, i, node, peri, M0 (radians, J2000 ecliptic), epoch − EPOCH_BASE (days), H
 *   then N × u8: class (SMALL_CLASSES)
 * Rows are ordered so that any prefix holds each class in proportion (each tier reads a prefix).
 */
export const SMALL_CLASSES = ["belt", "trojan", "kuiper", "hilda"] as const;
export type SmallClass = (typeof SMALL_CLASSES)[number];
export const EPOCH_BASE = 2461000.5;
/** Gaussian gravitational constant, degrees a day at 1 AU: n = K / a^1.5 (the asteroid's own mass neglected). */
export const MEAN_MOTION_1AU_RAD = 0.01720209895;

export type SmallBodyFile = {
  count: number;
  a: Float32Array;
  e: Float32Array;
  i: Float32Array;
  node: Float32Array;
  peri: Float32Array;
  m0: Float32Array;
  epoch: Float32Array;
  h: Float32Array;
  cls: Uint8Array;
};

const FIELDS = ["a", "e", "i", "node", "peri", "m0", "epoch", "h"] as const;
const HEADER = 16;

export function encodeSmallBodies(f: Omit<SmallBodyFile, "count"> & { count?: number }): Uint8Array {
  const n = f.a.length;
  const buf = new ArrayBuffer(HEADER + n * (FIELDS.length * 4 + 1));
  const dv = new DataView(buf);
  [0x4b, 0x48, 0x55, 0x41].forEach((b, k) => dv.setUint8(k, b));
  dv.setUint32(4, 1, true);
  dv.setUint32(8, n, true);
  let off = HEADER;
  for (const k of FIELDS) {
    new Float32Array(buf, off, n).set(f[k]);
    off += n * 4;
  }
  new Uint8Array(buf, off, n).set(f.cls);
  return new Uint8Array(buf);
}

export function decodeSmallBodies(bytes: ArrayBuffer): SmallBodyFile {
  const dv = new DataView(bytes);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== "KHUA" || dv.getUint32(4, true) !== 1) throw new Error("not a version 1 asteroid file");
  const n = dv.getUint32(8, true);
  let off = HEADER;
  const out: Partial<SmallBodyFile> = { count: n };
  for (const k of FIELDS) {
    (out as Record<string, unknown>)[k] = new Float32Array(bytes, off, n);
    off += n * 4;
  }
  out.cls = new Uint8Array(bytes, off, n);
  return out as SmallBodyFile;
}

/** Mean motion, radians a day, of an orbit of semi-major axis `aAu`. */
export const meanMotion = (aAu: number): number => MEAN_MOTION_1AU_RAD / Math.pow(aAu, 1.5);

/**
 * Heliocentric places of the first `n` bodies at `jd`, AU, J2000 ecliptic, written into `out` (3 per body), in
 * float64 arithmetic. Elliptic orbits only (every class here has e < 1).
 */
export function smallBodyPlaces(f: SmallBodyFile, jd: number, n: number, out: Float32Array | Float64Array): void {
  const m = Math.min(n, f.count);
  for (let k = 0; k < m; k++) {
    const a = f.a[k]!;
    const e = f.e[k]!;
    let M = f.m0[k]! + meanMotion(a) * (jd - EPOCH_BASE - f.epoch[k]!);
    M %= 2 * Math.PI;
    if (M < 0) M += 2 * Math.PI;
    let E = e < 0.8 ? M : Math.PI;
    for (let it = 0; it < 30; it++) {
      const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    const xp = a * (Math.cos(E) - e);
    const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const O = f.node[k]!;
    const w = f.peri[k]!;
    const i = f.i[k]!;
    const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
    out[3 * k] = (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp;
    out[3 * k + 1] = (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp;
    out[3 * k + 2] = sw * si * xp + cw * si * yp;
  }
}

/**
 * The orbits' resonances with Jupiter (Kirkwood gaps): where an orbit takes p/q of Jupiter's year, by Kepler's third
 * law from Jupiter's semi-major axis. `aJupiterAu` from NSSDC (778.479 million km).
 */
export function resonanceAu(p: number, q: number, aJupiterAu: number): number {
  // Period ratio T/TJ = q/p (p laps of the asteroid while Jupiter makes q): a = aJ (q/p)^(2/3).
  return aJupiterAu * Math.pow(q / p, 2 / 3);
}
