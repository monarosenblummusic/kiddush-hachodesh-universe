/**
 * The pure parts of the star build (ARCHITECTURE 9.1, 9.2): read HYG's CSV,
 * turn the J2000 equator into the J2000 ecliptic, choose the home file's stars,
 * and write them. No network, no files: home-stars.ts does that.
 *
 * home.bin, version 1, little-endian:
 *   header  4 × uint32: magic "KHUS", version 1, nKnown, nUnknown
 *   known   nKnown × 8 float32: x, y, z (parsecs from the Sun, J2000 ecliptic),
 *           vx, vy, vz (parsecs per year), absolute magnitude, colour index B−V
 *   unknown nUnknown × 8 float32: a unit direction, 0, 0, 0, apparent magnitude, B−V
 * Each part is ordered brightest first, by apparent magnitude seen from the Sun.
 */

export type V3 = { x: number; y: number; z: number };
export type HygStar = {
  id: number;
  hip: number | null;
  proper: string;
  mag: number;
  absmag: number;
  ci: number;
  /** null when HYG has no measured distance (it writes 100,000 pc). */
  distPc: number | null;
  /** J2000 equatorial, parsecs. */
  pos: V3;
  /** J2000 equatorial, parsecs per year. */
  vel: V3;
};

export const HOME_LIMIT_MAG = 6.5;
export const HOME_MAGIC = 0x5355484b; // "KHUS"
export const HOME_VERSION = 1;
/** HYG writes this distance when none is known. */
const NO_DISTANCE_PC = 100_000;

/** The obliquity of the J2000 ecliptic that astronomy-engine's Rotation_EQJ_ECL uses, degrees. */
export const OBLIQUITY_J2000_DEG = 23.4392911;
const EPS = (OBLIQUITY_J2000_DEG * Math.PI) / 180;

/** J2000 equatorial → J2000 ecliptic (a rotation about x by the obliquity). */
export function eqToEcl(v: V3): V3 {
  const c = Math.cos(EPS);
  const s = Math.sin(EPS);
  return { x: v.x, y: c * v.y + s * v.z, z: -s * v.y + c * v.z };
}

/** Splits one CSV line, honouring double quotes. */
export function splitCsv(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

export function parseHygCsv(text: string): HygStar[] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const head = splitCsv(lines[0]!);
  const col = (name: string) => {
    const i = head.indexOf(name);
    if (i < 0) throw new Error(`HYG column ${name} is missing`);
    return i;
  };
  const c = {
    id: col("id"), hip: col("hip"), proper: col("proper"), mag: col("mag"), absmag: col("absmag"), ci: col("ci"), dist: col("dist"),
    x: col("x"), y: col("y"), z: col("z"), vx: col("vx"), vy: col("vy"), vz: col("vz"),
  };
  const num = (s: string | undefined) => (s === undefined || s === "" ? Number.NaN : Number(s));
  return lines.slice(1).map((line) => {
    const f = splitCsv(line);
    const dist = num(f[c.dist]);
    const hip = num(f[c.hip]);
    return {
      id: num(f[c.id]),
      hip: Number.isFinite(hip) ? hip : null,
      proper: f[c.proper] ?? "",
      mag: num(f[c.mag]),
      absmag: num(f[c.absmag]),
      ci: Number.isFinite(num(f[c.ci])) ? num(f[c.ci]) : 0.65, // a Sun-like colour where HYG has none
      distPc: dist >= NO_DISTANCE_PC ? null : dist,
      pos: { x: num(f[c.x]), y: num(f[c.y]), z: num(f[c.z]) },
      vel: { x: num(f[c.vx]), y: num(f[c.vy]), z: num(f[c.vz]) },
    };
  });
}

export type Home = { known: HygStar[]; unknown: HygStar[] };

/** The stars of magnitude 6.5 or brighter seen from the Sun, the Sun left out, brightest first. */
export function selectHome(stars: HygStar[]): Home {
  const bright = stars.filter((s) => s.id !== 0 && s.mag <= HOME_LIMIT_MAG).sort((a, b) => a.mag - b.mag || a.id - b.id);
  return { known: bright.filter((s) => s.distPc !== null), unknown: bright.filter((s) => s.distPc === null) };
}

export function encodeHome(home: Home): ArrayBuffer {
  const n = home.known.length + home.unknown.length;
  const buf = new ArrayBuffer(16 + n * 32);
  new Uint32Array(buf, 0, 4).set([HOME_MAGIC, HOME_VERSION, home.known.length, home.unknown.length]);
  const f = new Float32Array(buf, 16);
  let k = 0;
  for (const s of home.known) {
    const p = eqToEcl(s.pos);
    const v = eqToEcl(s.vel);
    f.set([p.x, p.y, p.z, v.x, v.y, v.z, s.absmag, s.ci], k);
    k += 8;
  }
  for (const s of home.unknown) {
    const r = Math.hypot(s.pos.x, s.pos.y, s.pos.z);
    const p = eqToEcl({ x: s.pos.x / r, y: s.pos.y / r, z: s.pos.z / r });
    f.set([p.x, p.y, p.z, 0, 0, 0, s.mag, s.ci], k);
    k += 8;
  }
  return buf;
}
