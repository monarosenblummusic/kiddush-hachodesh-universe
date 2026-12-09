/**
 * packages/catalog (ARCHITECTURE 9.2, 13; U3 item 2): the pure parts of the star catalogue.
 *
 * - The octree: a cube 2,048 parsecs wide centred on the Sun. Each node keeps the stars of its cube that are
 *   brightest in themselves (smallest absolute magnitude), up to a capacity, and passes the rest to its eight
 *   children. Stars beyond the root cube (a few distant giants) go to one extra node, FAR_KEY, always wanted.
 * - The wanted rule: a node is wanted if its brightest star could reach the limit from the nearest point of its
 *   cube, `brightest + 5·log10(d / 10 pc) ≤ limit`. The root and any node holding the observer are always wanted.
 *   A child is wanted only if its parent is: it holds fainter stars inside the same cube.
 * - The tile format, version 1, little-endian:
 *     0  uint32 magic "KHUT"     4 uint32 version 1     8 uint32 count     12 uint32 source (1 HYG, 2 Gaia)
 *    16  3 × float64 the tile centre (parsecs, J2000 ecliptic, from the Sun)
 *    40  uint8 key length, then the key in ASCII, padded with zeros to offset 64
 *    64  count × 8 float32: x, y, z from the centre (pc), vx, vy, vz (pc / yr), absolute magnitude, B−V
 *    then count × 2 uint32: the star's catalogue id, low and high halves (HYG id, or Gaia source_id)
 *   Positions are at epoch J2000.0 (a Gaia row is carried back from 2016.0 along its straight line at build).
 * - Duplicates: a star in both catalogues is kept once, from HYG. Matched by Hipparcos number, then by place.
 */
import { angleBetween, vNorm, type Vec3 } from "@khu/sky";

export type CatStar = { id: number | bigint; pos: Vec3; vel: Vec3; absMag: number; bv: number };
export type OctNode = { key: string; stars: CatStar[] };
/**
 * sunMag and sunR, when the index has them, are over the node and every node below it: the brightest any of their stars
 * looks from the Sun, and the nearest any of them is to the Sun (pc). They let a view near the Sun skip tiles whose
 * brightest star is far inside its box (Fable's U3 audit, S2).
 */
export type IndexNode = { key: string; count: number; brightest: number; faintest: number; sunMag?: number; sunR?: number };

export const ROOT_SIZE_PC = 2048;
export const FAR_KEY = "far";
export const SOURCE_HYG = 1;
export const SOURCE_GAIA = 2;
export const TILE_MAGIC = 0x5455484b; // "KHUT"
export const TILE_VERSION = 1;
const HEADER = 64;
const MAX_DEPTH = 16;

export function nodeBox(key: string): { centre: Vec3; half: number } {
  if (key === FAR_KEY) throw new Error("the far node has no box");
  let c: [number, number, number] = [0, 0, 0];
  let half = ROOT_SIZE_PC / 2;
  for (const ch of key) {
    const o = ch.charCodeAt(0) - 48;
    half /= 2;
    c = [c[0] + (o & 1 ? half : -half), c[1] + (o & 2 ? half : -half), c[2] + (o & 4 ? half : -half)];
  }
  return { centre: c, half };
}

export function childKey(key: string, p: Vec3): string {
  const { centre } = nodeBox(key);
  const o = (p[0] >= centre[0] ? 1 : 0) | (p[1] >= centre[1] ? 2 : 0) | (p[2] >= centre[2] ? 4 : 0);
  return key + String(o);
}

const insideRoot = (p: Vec3) => Math.abs(p[0]) <= ROOT_SIZE_PC / 2 && Math.abs(p[1]) <= ROOT_SIZE_PC / 2 && Math.abs(p[2]) <= ROOT_SIZE_PC / 2;
const brighterFirst = (a: CatStar, b: CatStar) => a.absMag - b.absMag || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function buildOctree(stars: readonly CatStar[], capacity: number): OctNode[] {
  for (const s of stars) {
    if (!Number.isFinite(s.absMag) || !s.pos.every(Number.isFinite)) throw new Error(`star ${s.id} has no magnitude or no position`);
  }
  const sorted = [...stars].sort(brighterFirst);
  const far = sorted.filter((s) => !insideRoot(s.pos));
  const out: OctNode[] = [];
  const place = (key: string, list: CatStar[]) => {
    if (list.length === 0) return;
    if (list.length <= capacity || key.length >= MAX_DEPTH) {
      out.push({ key, stars: list });
      return;
    }
    out.push({ key, stars: list.slice(0, capacity) });
    const kids = new Map<string, CatStar[]>();
    for (const s of list.slice(capacity)) {
      const k = childKey(key, s.pos);
      let l = kids.get(k);
      if (!l) kids.set(k, (l = []));
      l.push(s);
    }
    for (const [k, l] of [...kids].sort((a, b) => (a[0] < b[0] ? -1 : 1))) place(k, l);
  };
  place("", sorted.filter((s) => insideRoot(s.pos)));
  if (far.length) out.push({ key: FAR_KEY, stars: far });
  return out;
}

export function minDistanceToBox(p: Vec3, centre: Vec3, half: number): number {
  let s = 0;
  for (let k = 0; k < 3; k++) {
    const d = Math.abs(p[k]! - centre[k]!) - half;
    if (d > 0) s += d * d;
  }
  return Math.sqrt(s);
}

/** How bright the node's brightest star could look from the observer (smaller is more needed). */
export function nodeNeed(n: IndexNode, observer: Vec3): number {
  if (n.key === FAR_KEY || n.key === "") return -Infinity;
  const { centre, half } = nodeBox(n.key);
  const d = minDistanceToBox(observer, centre, half);
  const byBox = d === 0 ? -Infinity : n.brightest + 5 * Math.log10(d / 10);
  // Seen from the Sun no star below this node is brighter than sunMag, and none is nearer than sunR; from a point o
  // away, a star r from the Sun is at least r − o away, at least (1 − o/sunR) of r, so it is at most that much brighter.
  const o = Math.hypot(observer[0], observer[1], observer[2]);
  if (n.sunMag === undefined || n.sunR === undefined || !(o < n.sunR)) return byBox;
  // A node holding the observer stays wanted (its stars may be the nearest), unless the observer is no more than half
  // sunR from the Sun: then every star below it is farther from the observer than the Sun is. At the Sun, the corner
  // of eight boxes at every depth, this is what keeps a view from home from fetching all of them.
  if (d === 0 && o > n.sunR / 2) return byBox;
  return Math.max(byBox, n.sunMag + 5 * Math.log10(1 - o / n.sunR));
}

/** sunMag and sunR for each node of a tree, over the node and all below it (rounded outward to 0.001). */
export function sunBounds(tree: readonly OctNode[]): Map<string, { sunMag: number; sunR: number }> {
  const own = new Map<string, { m: number; r: number }>();
  for (const n of tree) {
    let m = Infinity;
    let r = Infinity;
    for (const s of n.stars) {
      const rs = vNorm(s.pos);
      r = Math.min(r, rs);
      m = Math.min(m, rs > 0 ? s.absMag + 5 * Math.log10(rs / 10) : -Infinity);
    }
    own.set(n.key, { m, r });
  }
  const out = new Map<string, { sunMag: number; sunR: number }>();
  for (const n of tree) {
    if (n.key === FAR_KEY) continue;
    let m = Infinity;
    let r = Infinity;
    for (const [k, v] of own) {
      if (k === FAR_KEY || !k.startsWith(n.key)) continue;
      m = Math.min(m, v.m);
      r = Math.min(r, v.r);
    }
    out.set(n.key, { sunMag: Math.floor(m * 1000) / 1000, sunR: Math.floor(r * 1000) / 1000 });
  }
  return out;
}

/** The keys of the tiles a view needs, most needed first. */
export function wanted(nodes: readonly IndexNode[], observer: Vec3, limitMag: number): string[] {
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const out: { key: string; need: number }[] = [];
  const visit = (key: string) => {
    const n = byKey.get(key);
    if (!n) return;
    const need = nodeNeed(n, observer);
    if (need > limitMag) return;
    out.push({ key, need });
    for (let o = 0; o < 8; o++) visit(key + String(o));
  };
  visit("");
  const far = byKey.get(FAR_KEY);
  if (far) out.push({ key: FAR_KEY, need: -Infinity });
  return out.sort((a, b) => a.need - b.need || a.key.length - b.key.length || (a.key < b.key ? -1 : 1)).map((x) => x.key);
}

// ---------------------------------------------------------------- tiles
export function tileCentre(key: string): Vec3 {
  return key === FAR_KEY ? [0, 0, 0] : nodeBox(key).centre;
}

export function encodeTile(key: string, source: number, stars: readonly CatStar[]): ArrayBuffer {
  if (key.length > 23) throw new Error("key too long");
  const n = stars.length;
  const buf = new ArrayBuffer(HEADER + n * 32 + n * 8);
  const dv = new DataView(buf);
  dv.setUint32(0, TILE_MAGIC, true);
  dv.setUint32(4, TILE_VERSION, true);
  dv.setUint32(8, n, true);
  dv.setUint32(12, source, true);
  const c = tileCentre(key);
  for (let k = 0; k < 3; k++) dv.setFloat64(16 + 8 * k, c[k]!, true);
  dv.setUint8(40, key.length);
  for (let i = 0; i < key.length; i++) dv.setUint8(41 + i, key.charCodeAt(i));
  const f = new Float32Array(buf, HEADER, n * 8);
  const ids = new Uint32Array(buf, HEADER + n * 32, n * 2);
  stars.forEach((s, i) => {
    f.set([s.pos[0] - c[0], s.pos[1] - c[1], s.pos[2] - c[2], s.vel[0], s.vel[1], s.vel[2], s.absMag, s.bv], i * 8);
    const id = BigInt(s.id);
    ids[2 * i] = Number(id & 0xffffffffn);
    ids[2 * i + 1] = Number(id >> 32n);
  });
  return buf;
}

export type Tile = {
  key: string;
  source: number;
  count: number;
  centre: Vec3;
  /** Absolute positions, float64, parsecs from the Sun at J2000.0. */
  pos: Float64Array;
  vel: Float32Array;
  absMag: Float32Array;
  bv: Float32Array;
  id(i: number): bigint;
};

export function decodeTile(buf: ArrayBuffer): Tile {
  const dv = new DataView(buf);
  if (buf.byteLength < HEADER || dv.getUint32(0, true) !== TILE_MAGIC) throw new Error("not a star tile");
  if (dv.getUint32(4, true) !== TILE_VERSION) throw new Error("unknown tile version");
  const n = dv.getUint32(8, true);
  if (buf.byteLength !== HEADER + n * 40) throw new Error("tile length does not match its count");
  const source = dv.getUint32(12, true);
  const centre: Vec3 = [dv.getFloat64(16, true), dv.getFloat64(24, true), dv.getFloat64(32, true)];
  const kl = dv.getUint8(40);
  let key = "";
  for (let i = 0; i < kl; i++) key += String.fromCharCode(dv.getUint8(41 + i));
  const f = new Float32Array(buf, HEADER, n * 8);
  const ids = new Uint32Array(buf, HEADER + n * 32, n * 2);
  const pos = new Float64Array(n * 3);
  const vel = new Float32Array(n * 3);
  const absMag = new Float32Array(n);
  const bv = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      pos[3 * i + k] = centre[k]! + f[8 * i + k]!;
      vel[3 * i + k] = f[8 * i + 3 + k]!;
    }
    absMag[i] = f[8 * i + 6]!;
    bv[i] = f[8 * i + 7]!;
  }
  return { key, source, count: n, centre, pos, vel, absMag, bv, id: (i) => (BigInt(ids[2 * i + 1]!) << 32n) | BigInt(ids[2 * i]!) };
}

// ---------------------------------------------------------------- duplicates
/** absMag, when given, lets the brightness rules run (Fable's U3 audit, B1); without it only the first two rules do. */
export type HygKey = { id: number; hip: number | null; pos: Vec3; absMag?: number };
export type GaiaKey = { sourceId: bigint; hip: number | null; pos: Vec3; absMag?: number };

/** Place match: directions within this angle… */
export const MATCH_ARCSEC = 3;
/** …and distances within this fraction. */
export const MATCH_DIST_FRACTION = 0.2;
/** …and, where both brightnesses are known, magnitudes from the Sun within this (U4, R1). */
export const MATCH_PLACE_MAG = 1;
/** Brightness match: directions within this angle and the same magnitude from the Sun, whatever the distances say. */
export const MATCH_BRIGHT_ARCSEC = 2;
export const MATCH_BRIGHT_MAG = 0.5;
/** Nearby match, for an HYG row with no Hipparcos number (rougher place): this angle, distance and magnitude. */
export const MATCH_NEAR_ARCSEC = 60;
export const MATCH_NEAR_DIST_FRACTION = 0.15;
export const MATCH_NEAR_MAG = 0.6;
/**
 * A Gaia star brighter than this from the Sun is taken as already in HYG. Hipparcos is complete well past it, so such a
 * star is a companion whose light the HYG row already holds, or a false source beside a bright star; Gaia's own
 * places and magnitudes are least reliable for such bright stars (Fable's U3 audit, B1).
 */
export const MATCH_NAKED_EYE = 6.5;
/** Close match (Fable's U3 re-audit, R1): this angle and this brightness from the Sun, whatever the distances. */
export const MATCH_CLOSE_ARCSEC = 5;
export const MATCH_CLOSE_MAG = 0.15;
/** Nearby match widened in distance (R1) when the brightness agrees closely. */
export const MATCH_NEAR_WIDE_DIST_FRACTION = 0.2;
export const MATCH_NEAR_WIDE_MAG = 0.3;
/**
 * A Hipparcos match whose two distances differ by more than this factor (R4): Gaia's parallax is the measurement, so
 * the star is kept from Gaia and its HYG row leaves HYG's tiles (a build without Gaia keeps it). Not for a star
 * brighter than MATCH_NAKED_EYE from the Sun: the home sky stays HYG's.
 */
export const MATCH_HIP_DIST_FACTOR = 1.5;

/** Magnitude seen from the Sun. */
const magFromSun = (absMag: number, r: number) => absMag + 5 * Math.log10(r / 10);

/**
 * A star in both catalogues is kept once, from HYG. First (U4, R4) a Hipparcos pair (by number, or by place within 5″
 * and 0.15 mag) whose distances differ by more than 1.5 times, fainter than 6.5 from the Sun, is kept from Gaia and
 * its HYG row is dropped (`dropHyg`, `moved`), one to one, closest first. Then, in order: the same Hipparcos number; the
 * same place (3″), distance (20%) and, where both are known, brightness from the Sun (1 mag, U4); the same place (2″)
 * and brightness (0.5 mag), whatever the distances; any Gaia star brighter than 6.5 from the Sun (MATCH_NAKED_EYE); and
 * last, for an HYG star not yet matched, the closest of: a place within 5″ and 0.15 mag (R1); a place within 60″ with
 * distance (15%) and brightness (0.6 mag) agreeing (HYG's rows with no Hipparcos number have rough places); or within
 * 60″ with distance (20%) and brightness (0.3 mag) agreeing (R1). The last rules take at most one Gaia star for each
 * HYG star, so the other star of a pair stays. The 5″ and 60″ limits are pinned by earlier tests (U4 STATUS).
 * byPlace counts every match that is not by number; byBrightness, byNakedEye and byNearby count the newer rules in it.
 */
export function matchDuplicates<G extends GaiaKey>(
  hyg: readonly HygKey[],
  gaia: readonly G[],
): { byHip: number; byPlace: number; byBrightness: number; byNearby: number; byNakedEye: number; byHipparcosDistance: number; dropHyg: number[]; moved: [number, G][]; keep: G[] } {
  const hipToId = new Map<number, number>();
  const hipToStar = new Map<number, HygKey>();
  for (const h of hyg) if (h.hip !== null) {
    hipToId.set(h.hip, h.id);
    hipToStar.set(h.hip, h);
  }
  let byHipparcosDistance = 0;
  const dropHyg: number[] = [];
  const moved: [number, G][] = [];
  const keepByHip = new Set<number>();
  /** HYG stars already standing for a Gaia star: the wide rule does not give them a second. */
  const used = new Set<number>();
  // A grid of unit directions, cells about 0.01 rad (2,063″), so a match looks only at neighbouring cells.
  const CELL = 0.01;
  const cellOf = (u: Vec3) => u.map((x) => Math.floor(x / CELL)) as [number, number, number];
  const grid = new Map<string, HygKey[]>();
  for (const h of hyg) {
    const r = vNorm(h.pos);
    if (!(r > 0)) continue;
    const c = cellOf([h.pos[0] / r, h.pos[1] / r, h.pos[2] / r]);
    const k = c.join(",");
    let l = grid.get(k);
    if (!l) grid.set(k, (l = []));
    l.push(h);
  }
  const rad = (as: number) => (as * Math.PI) / 648000;
  // R4 first (Fable's U3 re-audit), so a dropped HYG row is no place match for any other Gaia star: the same star by
  // Hipparcos number, or by place (5″) and brightness (0.15 mag) for an HYG row with a Hipparcos number, whose two
  // distances differ more than 1.5 times. Gaia's parallax stands. One HYG row per Gaia star, the closest first.
  const hipFar = new Set<number>();
  const dropped = new Set<number>();
  const farHyg = new Map<number, number>();
  {
    const cand: { gi: number; h: HygKey; score: number }[] = [];
    gaia.forEach((g, gi) => {
      if (g.absMag === undefined) return;
      const rg = vNorm(g.pos);
      const mg = magFromSun(g.absMag, rg);
      if (mg < MATCH_NAKED_EYE) return;
      const far = (h: HygKey) => {
        const rh = vNorm(h.pos);
        return Math.max(rg / rh, rh / rg) > MATCH_HIP_DIST_FACTOR;
      };
      const byNumber = g.hip === null ? undefined : hipToStar.get(g.hip);
      if (byNumber) {
        if (far(byNumber)) cand.push({ gi, h: byNumber, score: 0 });
        return;
      }
      const c = cellOf([g.pos[0] / rg, g.pos[1] / rg, g.pos[2] / rg]);
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++)
            for (const h of grid.get(`${c[0] + dx},${c[1] + dy},${c[2] + dz}`) ?? []) {
              if (h.hip === null || h.absMag === undefined || !far(h)) continue;
              const ang = angleBetween(h.pos, g.pos);
              const dm = Math.abs(mg - magFromSun(h.absMag, vNorm(h.pos)));
              if (ang <= rad(MATCH_CLOSE_ARCSEC) && dm <= MATCH_CLOSE_MAG) cand.push({ gi, h, score: 1 + ang / rad(MATCH_CLOSE_ARCSEC) + dm / MATCH_CLOSE_MAG });
            }
    });
    cand.sort((a, b) => a.score - b.score || a.gi - b.gi);
    for (const c of cand) {
      if (hipFar.has(c.gi) || dropped.has(c.h.id)) continue;
      hipFar.add(c.gi);
      dropped.add(c.h.id);
      farHyg.set(c.gi, c.h.id);
    }
  }
  const limit = rad(MATCH_ARCSEC);
  let byHip = 0;
  let byPlace = 0;
  let byBrightness = 0;
  let byNearby = 0;
  let byNakedEye = 0;
  const keep: G[] = [];
  const wide: { gi: number; h: HygKey; score: number }[] = [];
  const pending = new Set<number>();
  gaia.forEach((g, gi) => {
    if (hipFar.has(gi)) {
      byHipparcosDistance++;
      dropHyg.push(farHyg.get(gi)!);
      moved.push([farHyg.get(gi)!, g]);
      keepByHip.add(gi);
      return;
    }
    if (g.hip !== null && hipToId.has(g.hip)) {
      byHip++;
      used.add(hipToId.get(g.hip)!);
      return;
    }
    const r = vNorm(g.pos);
    const c = cellOf([g.pos[0] / r, g.pos[1] / r, g.pos[2] / r]);
    const mg = g.absMag === undefined ? undefined : magFromSun(g.absMag, r);
    let rule: "place" | "bright" | undefined;
    let by: HygKey | undefined;
    for (let dx = -1; dx <= 1 && rule !== "place"; dx++)
      for (let dy = -1; dy <= 1 && rule !== "place"; dy++)
        for (let dz = -1; dz <= 1 && rule !== "place"; dz++) {
          for (const h of grid.get(`${c[0] + dx},${c[1] + dy},${c[2] + dz}`) ?? []) {
            if (dropped.has(h.id)) continue;
            const rh = vNorm(h.pos);
            const ang = angleBetween(h.pos, g.pos);
            // A place match is not one star when the brightness says otherwise (U4, R1: a faint companion 2″ away
            // took the HYG row of the bright star beside it).
            const sameLight = mg === undefined || h.absMag === undefined || Math.abs(mg - magFromSun(h.absMag, rh)) <= MATCH_PLACE_MAG;
            if (ang <= limit && Math.abs(r - rh) <= MATCH_DIST_FRACTION * rh && sameLight) {
              rule = "place";
              by = h;
              break;
            }
            if (mg === undefined || h.absMag === undefined) continue;
            const dm = Math.abs(mg - magFromSun(h.absMag, rh));
            if (ang <= rad(MATCH_BRIGHT_ARCSEC) && dm <= MATCH_BRIGHT_MAG) [rule, by] = ["bright", h];
            else if (ang <= rad(MATCH_NEAR_ARCSEC) && Math.abs(r - rh) <= MATCH_NEAR_DIST_FRACTION * rh && dm <= MATCH_NEAR_MAG)
              wide.push({ gi, h, score: ang / rad(MATCH_NEAR_ARCSEC) + Math.abs(r - rh) / (MATCH_NEAR_DIST_FRACTION * rh) + dm / MATCH_NEAR_MAG });
            else if (
              (ang <= rad(MATCH_CLOSE_ARCSEC) && dm <= MATCH_CLOSE_MAG) ||
              (ang <= rad(MATCH_NEAR_ARCSEC) && Math.abs(r - rh) <= MATCH_NEAR_WIDE_DIST_FRACTION * rh && dm <= MATCH_NEAR_WIDE_MAG)
            )
              // R1 (U4): ranked after every match of the rule above, closest first.
              wide.push({ gi, h, score: 10 + ang / rad(MATCH_NEAR_ARCSEC) + dm / MATCH_NEAR_MAG });
          }
        }
    if (by) used.add(by.id);
    if (rule === "place") byPlace++;
    else if (rule === "bright") {
      byPlace++;
      byBrightness++;
    } else if (mg !== undefined && mg < MATCH_NAKED_EYE) {
      byPlace++;
      byNakedEye++;
    } else pending.add(gi);
  });
  // The wide rule, one to one, closest pairs first (place, distance and brightness, each as a share of its limit).
  const taken = new Set<number>();
  const absorbed = new Set<number>();
  wide.sort((a, b) => a.score - b.score || a.gi - b.gi);
  for (const w of wide) {
    if (!pending.has(w.gi) || absorbed.has(w.gi) || taken.has(w.h.id) || used.has(w.h.id)) continue;
    taken.add(w.h.id);
    absorbed.add(w.gi);
    byPlace++;
    byNearby++;
  }
  gaia.forEach((g, gi) => {
    if (keepByHip.has(gi) || (pending.has(gi) && !absorbed.has(gi))) keep.push(g);
  });
  return { byHip, byPlace, byBrightness, byNearby, byNakedEye, byHipparcosDistance, dropHyg, moved, keep };
}


export * from "./galaxies.ts";
