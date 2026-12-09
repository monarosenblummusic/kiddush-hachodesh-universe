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
export type IndexNode = { key: string; count: number; brightest: number; faintest: number };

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
  return d === 0 ? -Infinity : n.brightest + 5 * Math.log10(d / 10);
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
export type HygKey = { id: number; hip: number | null; pos: Vec3 };
export type GaiaKey = { sourceId: bigint; hip: number | null; pos: Vec3 };

/** Place match: directions within this angle… */
export const MATCH_ARCSEC = 3;
/** …and distances within this fraction. */
export const MATCH_DIST_FRACTION = 0.2;

export function matchDuplicates<G extends GaiaKey>(hyg: readonly HygKey[], gaia: readonly G[]): { byHip: number; byPlace: number; keep: G[] } {
  const hips = new Set(hyg.filter((h) => h.hip !== null).map((h) => h.hip));
  // A grid of unit directions, cells about 0.01 rad, so a place match looks only at neighbouring cells.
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
  const limit = (MATCH_ARCSEC * Math.PI) / 648000;
  let byHip = 0;
  let byPlace = 0;
  const keep: G[] = [];
  for (const g of gaia) {
    if (g.hip !== null && hips.has(g.hip)) {
      byHip++;
      continue;
    }
    const r = vNorm(g.pos);
    const c = cellOf([g.pos[0] / r, g.pos[1] / r, g.pos[2] / r]);
    let found = false;
    for (let dx = -1; dx <= 1 && !found; dx++)
      for (let dy = -1; dy <= 1 && !found; dy++)
        for (let dz = -1; dz <= 1 && !found; dz++) {
          for (const h of grid.get(`${c[0] + dx},${c[1] + dy},${c[2] + dz}`) ?? []) {
            const rh = vNorm(h.pos);
            if (angleBetween(h.pos, g.pos) <= limit && Math.abs(r - rh) <= MATCH_DIST_FRACTION * rh) {
              found = true;
              break;
            }
          }
        }
    if (found) byPlace++;
    else keep.push(g);
  }
  return { byHip, byPlace, keep };
}


