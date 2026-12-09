/**
 * Builds apps/web/public/data/constellations.json (U3 item 5): the IAU constellations' stick figures from
 * d3-celestial (Olaf Frohn, BSD 3-Clause), each end tied to the HYG star at that place, with the star's place and
 * motion, so the lines are drawn from wherever you are and bend over deep time.
 *
 *   node data/build/constellations.ts     (after data/build/catalog.ts; downloads into data/build/.cache)
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeTile } from "../../packages/catalog/src/index.ts";
import { matchPlaces, type Candidate, type LinePlace } from "./constellations-lib.ts";
import { parseHygCsv } from "./stars-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const OUT = join(ROOT, "apps", "web", "public", "data");
const CACHE = join(HERE, ".cache");

export const D3 = {
  name: "d3-celestial constellation lines and names",
  version: "master, read 9 December 2026",
  url: "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/constellations.lines.json",
  namesUrl: "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/constellations.json",
  sha256: "294f66bef5d5cf50b1e17f16d2efa1d97a15131612c68dd935adef6e7373e13c",
  namesSha256: "ab4ae692027cbc042c0d6791a84456a65eb7c55656107fd00c58ff6e55d4d8b2",
  licence: "BSD 3-Clause",
  credit: "Constellation lines and names from d3-celestial, Copyright (c) 2015, Olaf Frohn, BSD 3-Clause licence.",
};
/** How far a line's end may sit from its star (degrees): HYG's places and d3-celestial's agree to well under this. */
export const MATCH_DEG = 0.3;
/** Only stars a line could be drawn to: brighter than this from the Sun. */
const MAG_LIMIT = 6.5;

const sha256 = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
async function cached(name: string, url: string, want: string): Promise<Uint8Array> {
  const p = join(CACHE, name);
  let b: Uint8Array;
  if (existsSync(p)) b = readFileSync(p);
  else {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
    b = new Uint8Array(await res.arrayBuffer());
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(p, b);
  }
  if (sha256(b) !== want) throw new Error(`${name} hash is ${sha256(b)}, expected ${want}. Pin the new download deliberately.`);
  return b;
}

const lines = JSON.parse(new TextDecoder().decode(await cached("constellations.lines.json", D3.url, D3.sha256))) as {
  features: { id: string; geometry: { coordinates: LinePlace[][] } }[];
};
await cached("constellations.json", D3.namesUrl, D3.namesSha256); // names go into the locales by hand; pinned here

// HYG's stars from the built tiles, at J2000.0 (LOCAL is J2000 ecliptic; turn to equatorial to compare).
const OBL = (23.4392911 * Math.PI) / 180;
const index = JSON.parse(readFileSync(join(OUT, "stars", "index.json"), "utf8")) as { sources: Record<string, { dir: string; nodes: { key: string }[] }> };
/** `key` null: a star with no measured distance, kept as a direction (its `pos` a unit vector, ecliptic). */
type Full = Candidate & { key: string | null; pos: number[]; vel: number[]; absMag: number | null; bv: number };
const stars: Full[] = [];
const hyg = index.sources.hyg!;
for (const n of hyg.nodes) {
  const b = readFileSync(join(OUT, hyg.dir, `${n.key === "" ? "root" : n.key}.bin`));
  const t = decodeTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  for (let i = 0; i < t.count; i++) {
    const [x, y, z] = [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!];
    const d = Math.hypot(x, y, z);
    if (!(d > 0)) continue;
    const mag = t.absMag[i]! + 5 * Math.log10(d / 10);
    if (mag > MAG_LIMIT) continue;
    const dir: [number, number, number] = [x / d, (y * Math.cos(OBL) - z * Math.sin(OBL)) / d, (y * Math.sin(OBL) + z * Math.cos(OBL)) / d];
    stars.push({ id: String(t.id(i)), dir, mag, key: n.key, pos: [x, y, z], vel: [t.vel[3 * i]!, t.vel[3 * i + 1]!, t.vel[3 * i + 2]!], absMag: t.absMag[i]!, bv: t.bv[i]! });
  }
}

// Stars HYG gives no distance stay where they are in every sky (ARCHITECTURE 9.2): lines may end on them too.
const hygCsv = readFileSync(join(CACHE, "hygdata_v41.csv"), "utf8");
for (const h of parseHygCsv(hygCsv)) {
  if (h.distPc !== null || h.id === 0 || h.mag > MAG_LIMIT) continue;
  const d = Math.hypot(h.pos.x, h.pos.y, h.pos.z);
  const e: [number, number, number] = [h.pos.x / d, h.pos.y / d, h.pos.z / d];
  const ecl = [e[0], e[1] * Math.cos(OBL) + e[2] * Math.sin(OBL), -e[1] * Math.sin(OBL) + e[2] * Math.cos(OBL)];
  stars.push({ id: String(h.id), dir: e, mag: h.mag, key: null, pos: ecl, vel: [0, 0, 0], absMag: null, bv: h.ci });
}

const used = new Map<string, number>();
const out: { lines: Record<string, number[][]>; stars: (string | number | null)[][] } = { lines: {}, stars: [] };
const byId = new Map(stars.map((s) => [s.id, s]));
let places = 0;
for (const f of lines.features) {
  for (const poly of f.geometry.coordinates) {
    places += poly.length;
    const ids = matchPlaces(poly, stars, MATCH_DEG);
    const idx = ids.map((id) => {
      let k = used.get(id);
      if (k === undefined) {
        const s = byId.get(id)!;
        k = out.stars.length;
        used.set(id, k);
        const r = (v: number) => Number(v.toPrecision(9));
        out.stars.push([s.id, s.key, ...s.pos.map(r), ...s.vel.map(r), s.absMag === null ? null : r(s.absMag), r(s.bv)]);
      }
      return k;
    });
    (out.lines[f.id] ??= []).push(idx);
  }
}
const json = JSON.stringify({ format: "khu-constellations-1", fields: ["hygId", "tile (null: no distance, x y z a direction)", "x", "y", "z", "vx", "vy", "vz", "absMag (null: no distance)", "bv"], ...out });
writeFileSync(join(OUT, "constellations.json"), json);

const manifestPath = join(OUT, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { files: { path: string }[] };
const entry = {
  path: "constellations.json",
  description: `IAU constellation stick figures, ${Object.keys(out.lines).length} constellations, ${places} line places tied to ${out.stars.length} HYG stars within ${MATCH_DEG}°`,
  bytes: Buffer.byteLength(json),
  sha256: sha256(json),
  source: D3,
  stars: "HYG database (see stars/hyg/)",
  builtBy: "data/build/constellations.ts",
};
manifest.files = [...manifest.files.filter((f) => f.path !== entry.path), entry];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(entry.description, entry.bytes, "bytes");
