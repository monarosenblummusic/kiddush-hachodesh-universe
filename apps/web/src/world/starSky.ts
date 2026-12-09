/**
 * The star sky from any point (ARCHITECTURE 4.3 layer 4, 9.2; U3 item 4). Pure: it takes decoded tiles, the file of
 * stars without a distance, the observer in parsecs (LOCAL) and an instant, and gives each star shown its direction
 * from the observer, its magnitude from there, its colour index, an opacity, and what it is (for a tap).
 */
import type { Tile } from "@khu/catalog";
import { M_V_SUN, PC_LY, bvToTemperature, starRadius, starRadiusTag, type Vec3 } from "@khu/sky";
import { AU_M, PC_M } from "@khu/frames";
import { unknownFade, type HomeStars } from "../data/homeStars.ts";
import { starPoint } from "./sky.ts";

/** ARCHITECTURE 11: stars drawn at once. */
export const STAR_CAP = { low: 20000, mid: 60000, high: 120000 } as const;
/** Stars a little fainter than the limit are kept, so they can fade in rather than pop. */
export const FADE_MARGIN_MAG = 0.5;
/** Outside 15,000 AU of the Sun it is drawn as a star like any other (SPEC-SKY 3.3). */
export const SUN_AS_STAR_PC = (15000 * AU_M) / PC_M;
const J2000 = 2451545;

/** A star shown: its catalogue, id, tile key (for its names file), and its line in space. */
export type StarRef = { source: string; id: bigint; key: string; pos: Vec3; vel: Vec3; absMag: number; bv: number };
export const SUN_STAR: StarRef = { source: "sun", id: 0n, key: "", pos: [0, 0, 0], vel: [0, 0, 0], absMag: M_V_SUN, bv: 0.656 };

export type StarSky = {
  count: number;
  dir: Float32Array;
  mag: Float32Array;
  ci: Float32Array;
  alpha: Float32Array;
  /** What each star is; null for a star with no measured distance. */
  ref: (StarRef | null)[];
  /** Parsecs from the observer (NaN for a star with no distance). */
  distPc: Float64Array;
};

type Cand = { mag: number; dir: Vec3; ci: number; alpha: number; ref: StarRef | null; d: number };

export function tileSky(
  tiles: readonly (Tile & { sourceName: string })[],
  nodist: HomeStars | null,
  observerPc: Vec3,
  jd: number,
  limitMag: number,
  cap: number,
): StarSky {
  const dt = (jd - J2000) / 365.25;
  const keep = limitMag + FADE_MARGIN_MAG;
  const out: Cand[] = [];
  for (const t of tiles) {
    for (let i = 0; i < t.count; i++) {
      const px = t.pos[3 * i]! + t.vel[3 * i]! * dt;
      const py = t.pos[3 * i + 1]! + t.vel[3 * i + 1]! * dt;
      const pz = t.pos[3 * i + 2]! + t.vel[3 * i + 2]! * dt;
      const x = px - observerPc[0];
      const y = py - observerPc[1];
      const z = pz - observerPc[2];
      const d = Math.hypot(x, y, z) || 1e-12;
      const m = t.absMag[i]! + 5 * Math.log10(d / 10);
      if (m > keep) continue;
      out.push({
        mag: m,
        dir: [x / d, y / d, z / d],
        ci: t.bv[i]!,
        alpha: 1,
        ref: { source: t.sourceName, id: t.id(i), key: t.key, pos: [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!], vel: [t.vel[3 * i]!, t.vel[3 * i + 1]!, t.vel[3 * i + 2]!], absMag: t.absMag[i]!, bv: t.bv[i]! },
        d,
      });
    }
  }
  const fromSun = Math.hypot(...observerPc);
  if (fromSun > SUN_AS_STAR_PC) {
    const m = M_V_SUN + 5 * Math.log10(fromSun / 10);
    if (m <= keep) out.push({ mag: m, dir: [-observerPc[0] / fromSun, -observerPc[1] / fromSun, -observerPc[2] / fromSun], ci: SUN_STAR.bv, alpha: 1, ref: SUN_STAR, d: fromSun });
  }
  const fade = unknownFade(fromSun);
  if (nodist && fade > 0) {
    for (let j = 0; j < nodist.nUnknown; j++) {
      const k = j * 8;
      const m = nodist.unknown[k + 6]!;
      if (m > keep) continue;
      out.push({ mag: m, dir: [nodist.unknown[k]!, nodist.unknown[k + 1]!, nodist.unknown[k + 2]!], ci: nodist.unknown[k + 7]!, alpha: fade, ref: null, d: Number.NaN });
    }
  }
  out.sort((a, b) => a.mag - b.mag);
  const n = Math.min(out.length, cap);
  const sky: StarSky = { count: n, dir: new Float32Array(n * 3), mag: new Float32Array(n), ci: new Float32Array(n), alpha: new Float32Array(n), ref: new Array(n), distPc: new Float64Array(n) };
  for (let i = 0; i < n; i++) {
    const c = out[i]!;
    sky.dir.set(c.dir, 3 * i);
    sky.mag[i] = c.mag;
    sky.ci[i] = c.ci;
    sky.alpha[i] = c.alpha;
    sky.ref[i] = c.ref;
    sky.distPc[i] = c.d;
  }
  return sky;
}

/** How many stars brighter than the limit are hidden because nobody knows where they are (ARCHITECTURE 9.2). */
export function hiddenNoDistance(nodist: HomeStars, observerPc: Vec3, limitMag: number): number {
  const fade = unknownFade(Math.hypot(...observerPc));
  if (fade >= 1) return 0;
  // Hidden once its faded light no longer shows: the same test the stars layer uses to count what it draws.
  let n = 0;
  for (let j = 0; j < nodist.nUnknown; j++) {
    const m = nodist.unknown[j * 8 + 6]!;
    if (m <= limitMag && starPoint(m, limitMag).alpha * fade <= 0.02) n++;
  }
  return n;
}

/** The brightest star within `maxAngleRad` of a ray (a unit vector, the sky's axes); null if none. */
export function pickStar(sky: StarSky, ray: { x: number; y: number; z: number }, maxAngleRad: number): StarRef | null {
  const r = Math.hypot(ray.x, ray.y, ray.z) || 1;
  const cosMax = Math.cos(maxAngleRad);
  let best = -1;
  for (let i = 0; i < sky.count; i++) {
    if (!sky.ref[i] || sky.alpha[i]! <= 0.02) continue;
    const c = (sky.dir[3 * i]! * ray.x + sky.dir[3 * i + 1]! * ray.y + sky.dir[3 * i + 2]! * ray.z) / r;
    if (c < cosMax) continue;
    if (best < 0 || sky.mag[i]! < sky.mag[best]!) best = i;
  }
  return best < 0 ? null : sky.ref[best]!;
}

export type StarCard = {
  distanceLy: number;
  lightAgeYears: number;
  bv: number;
  temperatureK: number;
  magHere: number;
  /** From the Sun; null for the Sun itself. */
  magHome: number | null;
  radiusSun: number;
  radiusTag: "model" | "illustration";
};

/** The star card's facts (JOURNEYS "Star card"). */
export function starCard(s: StarRef, observerPc: Vec3, jd: number): StarCard {
  const dt = (jd - J2000) / 365.25;
  const p: Vec3 = [s.pos[0] + s.vel[0] * dt, s.pos[1] + s.vel[1] * dt, s.pos[2] + s.vel[2] * dt];
  const d = Math.hypot(p[0] - observerPc[0], p[1] - observerPc[1], p[2] - observerPc[2]);
  const dHome = Math.hypot(...p);
  return {
    distanceLy: d * PC_LY,
    lightAgeYears: d * PC_LY,
    bv: s.bv,
    temperatureK: bvToTemperature(s.bv),
    magHere: s.absMag + 5 * Math.log10(d / 10),
    magHome: s.source === "sun" ? null : s.absMag + 5 * Math.log10(dHome / 10),
    radiusSun: starRadius(s.absMag, s.bv),
    radiusTag: starRadiusTag(s.absMag, s.bv),
  };
}
