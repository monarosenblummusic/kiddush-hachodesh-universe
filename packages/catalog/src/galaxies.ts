/**
 * The galaxy catalogue (ARCHITECTURE 9, U4): the 2MASS Redshift Survey (Huchra et al. 2012), Cosmicflows-4 (Tully et
 * al. 2023) and the Local Group table (McConnachie 2012), merged once per galaxy; the file the app loads whole; and the
 * counts Journey 7 asks for. Pure: no DOM, no three.
 */
import { angleBetween, eclToGalactic, equToEcl, radecToUnit, type Vec3 } from "@khu/sky";

/** Hubble constant for a distance from redshift where no measured distance exists (ARCHITECTURE 9). */
export const H0_KM_S_MPC = 70;
/** A 2MRS row and a Cosmicflows-4 row this close are one galaxy whatever their speeds. */
export const GAL_PAIR_ARCSEC = 10;
/** Out to this, they are one galaxy if their speeds agree (2MRS heliocentric cz against Cosmicflows-4's CMB-frame speed). */
export const GAL_PAIR_WIDE_ARCSEC = 60;
/** How far the two speeds may differ: the Sun's motion against the CMB alone is about 370 km/s. */
export const GAL_PAIR_DV = 1000;
/** A Local Group galaxy takes the place of catalogue rows within this many arcminutes, or twice its half-light radius … */
export const GAL_LG_ARCMIN = 2;
/** … whose speed is below this (km/s), so a distant galaxy seen behind a dwarf is kept. */
export const GAL_LG_V = 1000;

export type TwoMrsRow = { id: string; ra: number; dec: number; cz: number | null; kmag: number | null; type: string };
export type Cf4Row = { pgc: number; ra: number; dec: number; dm: number; vcmb: number };
export type LocalGroupRow = {
  name: string;
  other: string;
  subgroup: string;
  type: string;
  ra: number;
  dec: number;
  dKpc: number;
  vmag: number | null;
  r1Arcmin: number | null;
  hrv: number | null;
};
export type DistanceFrom = "localGroup" | "cf4" | "redshift";
export type Galaxy = {
  id: string;
  name?: string;
  /** J2000 ecliptic, from the Sun, megaparsecs. */
  pos: Vec3;
  dMpc: number;
  /** 2MRS total Ks magnitude, extinction corrected, when the galaxy is in 2MRS. */
  kmag: number | null;
  distanceFrom: DistanceFrom;
};
export type MergeReport = {
  twoMrs: number;
  cf4: number;
  localGroup: number;
  paired: number;
  replacedByLocalGroup: number;
  noRedshift: number;
  notReceding: number;
  galaxies: number;
};

const SOURCE_CODE: Record<DistanceFrom, number> = { localGroup: 1, cf4: 2, redshift: 3 };
const SOURCE_NAME: DistanceFrom[] = ["localGroup", "localGroup", "cf4", "redshift"];
const place = (ra: number, dec: number, dMpc: number): Vec3 => {
  const u = equToEcl(radecToUnit(ra, dec));
  return [u[0] * dMpc, u[1] * dMpc, u[2] * dMpc];
};
const ARCSEC = Math.PI / 180 / 3600;

/** A coarse grid on the sphere for neighbour searches, cells of `cellDeg` in right ascension and declination. */
function grid<T extends { ra: number; dec: number }>(rows: readonly T[], cellDeg: number) {
  const cells = new Map<string, number[]>();
  const key = (ra: number, dec: number) => `${Math.floor(((ra % 360) + 360) % 360 / cellDeg)}:${Math.floor((dec + 90) / cellDeg)}`;
  rows.forEach((r, i) => {
    const k = key(r.ra, r.dec);
    const c = cells.get(k);
    if (c) c.push(i);
    else cells.set(k, [i]);
  });
  const nx = Math.ceil(360 / cellDeg);
  return (ra: number, dec: number, radiusDeg: number): number[] => {
    const out: number[] = [];
    const cy = Math.floor((dec + 90) / cellDeg);
    const span = Math.ceil(radiusDeg / cellDeg);
    const cosd = Math.max(0.01, Math.cos(Math.min(89.9, Math.abs(dec) + radiusDeg) * (Math.PI / 180)));
    const spanX = Math.min(nx, Math.ceil(radiusDeg / cosd / cellDeg) + 1);
    const cx = Math.floor((((ra % 360) + 360) % 360) / cellDeg);
    for (let dy = -span; dy <= span; dy++)
      for (let dx = -spanX; dx <= spanX; dx++) {
        const c = cells.get(`${(((cx + dx) % nx) + nx) % nx}:${cy + dy}`);
        if (c) out.push(...c);
      }
    return [...new Set(out)];
  };
}

const sep = (a: { ra: number; dec: number }, b: { ra: number; dec: number }) => angleBetween(radecToUnit(a.ra, a.dec), radecToUnit(b.ra, b.dec));
const byId = <T>(rows: readonly T[], id: (r: T) => string) => [...rows].sort((x, y) => (id(x) < id(y) ? -1 : id(x) > id(y) ? 1 : 0));

/** One galaxy per object: Local Group table first, then 2MRS and Cosmicflows-4 paired by place (closest first). */
export function mergeGalaxies(twoMrsIn: readonly TwoMrsRow[], cf4In: readonly Cf4Row[], lgIn: readonly LocalGroupRow[]): { galaxies: Galaxy[]; report: MergeReport } {
  const twoMrs = byId(twoMrsIn, (r) => r.id);
  const cf4 = byId(cf4In, (r) => String(r.pgc).padStart(9, "0"));
  const lg = byId(lgIn, (r) => r.name).filter((r) => r.name !== "The Galaxy");
  const near2 = grid(twoMrs, 1);
  const nearC = grid(cf4, 1);
  const used2 = new Set<number>();
  const usedC = new Set<number>();
  const galaxies: Galaxy[] = [];

  // 1. The Local Group table's galaxies, with their own distances; catalogue rows of the same galaxy are dropped.
  for (const g of lg) {
    const r = Math.max(GAL_LG_ARCMIN, 2 * (g.r1Arcmin ?? 0)) / 60;
    for (const i of near2(g.ra, g.dec, r)) {
      const t = twoMrs[i]!;
      if (sep(g, t) <= r * 3600 * ARCSEC && t.cz !== null && Math.abs(t.cz) < GAL_LG_V) used2.add(i);
    }
    for (const i of nearC(g.ra, g.dec, r)) {
      const c = cf4[i]!;
      if (sep(g, c) <= r * 3600 * ARCSEC && Math.abs(c.vcmb) < GAL_LG_V) usedC.add(i);
    }
    const dMpc = g.dKpc / 1000;
    galaxies.push({ id: g.name, name: g.name, pos: place(g.ra, g.dec, dMpc), dMpc, kmag: null, distanceFrom: "localGroup" });
  }
  const replacedByLocalGroup = used2.size + usedC.size;

  // 2. 2MRS with Cosmicflows-4, closest pairs first.
  const cands: { s: number; i: number; j: number }[] = [];
  twoMrs.forEach((t, i) => {
    if (used2.has(i)) return;
    for (const j of nearC(t.ra, t.dec, GAL_PAIR_WIDE_ARCSEC / 3600)) {
      if (usedC.has(j)) continue;
      const c = cf4[j]!;
      const s = sep(t, c) / ARCSEC;
      if (s <= GAL_PAIR_ARCSEC || (s <= GAL_PAIR_WIDE_ARCSEC && t.cz !== null && Math.abs(t.cz - c.vcmb) <= GAL_PAIR_DV)) cands.push({ s, i, j });
    }
  });
  cands.sort((a, b) => a.s - b.s || a.i - b.i || a.j - b.j);
  const pairOf2 = new Map<number, number>();
  const pairedC = new Set<number>();
  for (const c of cands) {
    if (pairOf2.has(c.i) || pairedC.has(c.j)) continue;
    pairOf2.set(c.i, c.j);
    pairedC.add(c.j);
  }

  let noRedshift = 0;
  let notReceding = 0;
  const cf4Galaxy = (c: Cf4Row, kmag: number | null): Galaxy => {
    const dMpc = 10 ** ((c.dm - 25) / 5);
    return { id: `PGC ${c.pgc}`, pos: place(c.ra, c.dec, dMpc), dMpc, kmag, distanceFrom: "cf4" };
  };
  const rest: Galaxy[] = [];
  twoMrs.forEach((t, i) => {
    if (used2.has(i)) return;
    const j = pairOf2.get(i);
    if (j !== undefined) return rest.push(cf4Galaxy(cf4[j]!, t.kmag));
    if (t.cz === null) return noRedshift++;
    if (t.cz <= 0) return notReceding++;
    const dMpc = t.cz / H0_KM_S_MPC;
    rest.push({ id: `2MASX J${t.id}`, pos: place(t.ra, t.dec, dMpc), dMpc, kmag: t.kmag, distanceFrom: "redshift" });
  });
  cf4.forEach((c, j) => {
    if (!usedC.has(j) && !pairedC.has(j)) rest.push(cf4Galaxy(c, null));
  });
  rest.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  galaxies.push(...rest);
  return {
    galaxies,
    report: {
      twoMrs: twoMrsIn.length,
      cf4: cf4In.length,
      localGroup: lg.length,
      paired: pairOf2.size,
      replacedByLocalGroup,
      noRedshift,
      notReceding,
      galaxies: galaxies.length,
    },
  };
}

/* ---------- the file: "KHUG", version, count, then count × (x, y, z, Ks) float32, then count × source byte ---------- */

export const GALAXY_MAGIC = 0x4755484b; // "KHUG"
export const GALAXY_VERSION = 1;

export function encodeGalaxies(galaxies: readonly Galaxy[]): ArrayBuffer {
  const n = galaxies.length;
  const buf = new ArrayBuffer(12 + n * 16 + n);
  const dv = new DataView(buf);
  dv.setUint32(0, GALAXY_MAGIC, true);
  dv.setUint32(4, GALAXY_VERSION, true);
  dv.setUint32(8, n, true);
  const f = new Float32Array(buf, 12, n * 4);
  const s = new Uint8Array(buf, 12 + n * 16, n);
  galaxies.forEach((g, i) => {
    f[i * 4] = g.pos[0];
    f[i * 4 + 1] = g.pos[1];
    f[i * 4 + 2] = g.pos[2];
    f[i * 4 + 3] = g.kmag ?? Number.NaN;
    s[i] = SOURCE_CODE[g.distanceFrom];
  });
  return buf;
}

export type GalaxyFile = { count: number; pos: Float32Array; kmag: Float32Array; source: (i: number) => DistanceFrom };

export function decodeGalaxies(buf: ArrayBuffer): GalaxyFile {
  const dv = new DataView(buf);
  if (buf.byteLength < 12 || dv.getUint32(0, true) !== GALAXY_MAGIC) throw new Error("not a galaxy file");
  if (dv.getUint32(4, true) !== GALAXY_VERSION) throw new Error(`galaxy file version ${dv.getUint32(4, true)}`);
  const n = dv.getUint32(8, true);
  if (buf.byteLength !== 12 + n * 17) throw new Error("galaxy file has the wrong length");
  const f = new Float32Array(buf, 12, n * 4);
  const pos = new Float32Array(n * 3);
  const kmag = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = f[i * 4]!;
    pos[i * 3 + 1] = f[i * 4 + 1]!;
    pos[i * 3 + 2] = f[i * 4 + 2]!;
    kmag[i] = f[i * 4 + 3]!;
  }
  const s = new Uint8Array(buf, 12 + n * 16, n);
  return { count: n, pos, kmag, source: (i) => SOURCE_NAME[s[i]!] ?? "redshift" };
}

/* ---------- counts (JOURNEYS 7) ---------- */

type Placed = { pos: Vec3 | readonly [number, number, number] };

/** Galaxies within `bandDeg` of the galactic plane, as seen from the Sun, and the rest. */
export function countInBand(galaxies: readonly Placed[], bandDeg: number): { inside: number; outside: number } {
  let inside = 0;
  for (const g of galaxies) if (Math.abs(eclToGalactic(g.pos as Vec3).b) < bandDeg) inside++;
  return { inside, outside: galaxies.length - inside };
}

/** Galaxies within `radiusDeg` of a J2000 ecliptic direction, as seen from the Sun. */
export function countInCone(galaxies: readonly Placed[], dir: Vec3, radiusDeg: number): number {
  const r = (radiusDeg * Math.PI) / 180;
  let n = 0;
  for (const g of galaxies) if (angleBetween(g.pos as Vec3, dir) <= r) n++;
  return n;
}
