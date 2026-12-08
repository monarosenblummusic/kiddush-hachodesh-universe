/**
 * The home star file (ARCHITECTURE 9.2): decoding it, and the sky it gives from a point.
 * The format is written by data/build/stars-lib.ts. Fetching lives in loadHome().
 */
export const HOME_MAGIC = 0x5355484b; // "KHUS"
export const HOME_URL = "/data/stars/home.bin";

export type HomeStars = {
  nKnown: number;
  nUnknown: number;
  /** nKnown × 8 floats: x, y, z (pc, J2000 ecliptic, from the Sun), vx, vy, vz (pc/yr), absolute magnitude, B−V. */
  known: Float32Array;
  /** nUnknown × 8 floats: unit direction, 0, 0, 0, apparent magnitude, B−V. */
  unknown: Float32Array;
};

export function decodeHome(buf: ArrayBuffer): HomeStars {
  const h = new Uint32Array(buf, 0, 4);
  if (h[0] !== HOME_MAGIC || h[1] !== 1) throw new Error("not a home star file, version 1");
  const nKnown = h[2]!;
  const nUnknown = h[3]!;
  if (buf.byteLength !== 16 + (nKnown + nUnknown) * 32) throw new Error("home star file has the wrong length");
  return {
    nKnown,
    nUnknown,
    known: new Float32Array(buf, 16, nKnown * 8),
    unknown: new Float32Array(buf, 16 + nKnown * 32, nUnknown * 8),
  };
}

export type HomeSky = {
  /** Unit directions from the observer, J2000 ecliptic, 3 floats a star. */
  dir: Float32Array;
  /** Apparent magnitude from the observer. */
  mag: Float32Array;
  /** B−V colour index. */
  ci: Float32Array;
  /** 1, or less for stars without a distance as the observer leaves the Sun (ARCHITECTURE 9.2). */
  alpha: Float32Array;
};

/** Stars with no measured distance are drawn within 1 pc of the Sun and gone by 10 pc. */
export function unknownFade(observerFromSunPc: number): number {
  if (observerFromSunPc <= 1) return 1;
  if (observerFromSunPc >= 10) return 0;
  return 1 - Math.log10(observerFromSunPc);
}

/** The home stars seen from a point given in parsecs from the Sun (LOCAL frame). Star motion is not applied (U3). */
export function homeSky(h: HomeStars, observerPc: { x: number; y: number; z: number }): HomeSky {
  const n = h.nKnown + h.nUnknown;
  const dir = new Float32Array(n * 3);
  const mag = new Float32Array(n);
  const ci = new Float32Array(n);
  const alpha = new Float32Array(n);
  for (let i = 0; i < h.nKnown; i++) {
    const k = i * 8;
    const x = h.known[k]! - observerPc.x;
    const y = h.known[k + 1]! - observerPc.y;
    const z = h.known[k + 2]! - observerPc.z;
    const r = Math.hypot(x, y, z) || 1e-12;
    dir.set([x / r, y / r, z / r], i * 3);
    mag[i] = h.known[k + 6]! + 5 * Math.log10(r / 10);
    ci[i] = h.known[k + 7]!;
    alpha[i] = 1;
  }
  const fade = unknownFade(Math.hypot(observerPc.x, observerPc.y, observerPc.z));
  for (let j = 0; j < h.nUnknown; j++) {
    const k = j * 8;
    const i = h.nKnown + j;
    dir.set([h.unknown[k]!, h.unknown[k + 1]!, h.unknown[k + 2]!], i * 3);
    mag[i] = h.unknown[k + 6]!;
    ci[i] = h.unknown[k + 7]!;
    alpha[i] = fade;
  }
  return { dir, mag, ci, alpha };
}

let cached: Promise<HomeStars> | null = null;
/** Fetches the home file once. */
export function loadHome(): Promise<HomeStars> {
  cached ??= fetch(HOME_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`home stars: ${r.status}`);
      return r.arrayBuffer();
    })
    .then(decodeHome);
  return cached;
}
