/**
 * Builds the asteroid files (U5, docs/U5-PLAN.md section 1) from the JPL Small-Body Database Query API:
 *
 *   apps/web/public/data/smallbodies/asteroids.bin   50,000 bodies on two-body orbits (format: packages/ephemeris smallBodyFile.ts)
 *   apps/web/public/data/smallbodies/asteroids.json  the names of the brightest, the gap histogram, the counts
 *
 *   node data/build/asteroids.ts     (needs the network; downloads into data/build/.cache)
 *
 * Classes and quotas: the main belt (SBDB classes IMB, MBA, OMB; Hildas are the OMB rows with 3.7 < a < 4.2 AU and
 * e < 0.3, a resonance class of their own), the Jupiter Trojans (TJN), the trans-Neptunian objects with a
 * well-determined orbit (TNO, condition code 0–4). Each class sorted by absolute magnitude H (brightest first), then
 * interleaved so that any prefix holds each class in proportion. The gap histogram counts every numbered main-belt
 * asteroid; the spacing figure is the median distance from each numbered main-belt asteroid to its nearest neighbour
 * on one date, from the same download.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EPOCH_BASE, SMALL_CLASSES, encodeSmallBodies, smallBodyPlaces, type SmallBodyFile } from "../../packages/ephemeris/src/smallBodyFile.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "apps", "web", "public", "data", "smallbodies");
const CACHE = join(HERE, ".cache");
const API = "https://ssd-api.jpl.nasa.gov/sbdb_query.api";
const FIELDS = "spkid,full_name,name,class,a,e,i,om,w,ma,epoch,H,diameter,condition_code";
const QUOTA = { belt: 42_000, trojan: 5_000, kuiper: 3_000 };
const READ = "16 December 2026";

type Row = { spkid: number; fullName: string; name: string | null; cls: string; a: number; e: number; i: number; om: number; w: number; ma: number; epoch: number; H: number; diameter: number | null; cc: number };

async function query(params: Record<string, string>, file: string): Promise<{ fields: string[]; data: (string | number | null)[][] }> {
  mkdirSync(CACHE, { recursive: true });
  const p = join(CACHE, file.replace(/\.json$/, "-fp.json"));
  if (existsSync(p)) return JSON.parse(readFileSync(p, "utf8"));
  // Full precision (U5 audit S1): without it every element comes rounded to about four figures, and the gap chart's
  // 0.01 AU bins alternate high and low.
  const url = `${API}?${new URLSearchParams({ ...params, "full-prec": "true" })}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  const text = await res.text();
  writeFileSync(p, text);
  return JSON.parse(text);
}

function rows(d: { fields: string[]; data: (string | number | null)[][] }): Row[] {
  const ix = (k: string) => d.fields.indexOf(k);
  const num = (v: unknown) => (v === null || v === "" ? NaN : Number(v));
  return d.data.map((r) => ({
    spkid: num(r[ix("spkid")]),
    fullName: String(r[ix("full_name")]).trim(),
    name: (r[ix("name")] as string | null) ?? null,
    cls: String(r[ix("class")]),
    a: num(r[ix("a")]),
    e: num(r[ix("e")]),
    i: num(r[ix("i")]),
    om: num(r[ix("om")]),
    w: num(r[ix("w")]),
    ma: num(r[ix("ma")]),
    epoch: num(r[ix("epoch")]),
    H: num(r[ix("H")]),
    diameter: Number.isFinite(num(r[ix("diameter")])) ? num(r[ix("diameter")]) : null,
    cc: num(r[ix("condition_code")]),
  }));
}

const ok = (r: Row) => [r.a, r.e, r.i, r.om, r.w, r.ma, r.epoch, r.H].every(Number.isFinite) && r.e < 1 && r.a > 0;

// The brightest numbered main-belt asteroids (H < 14.8 gives more than the quota), all Trojans, the TNOs.
const beltBright = (await Promise.all(["IMB", "MBA", "OMB"].map((c) => query({ fields: FIELDS, "sb-kind": "a", "sb-ns": "n", "sb-class": c, "sb-cdata": '{"AND":["H|LT|14.8"]}' }, `sbdb-${c}-bright.json`)))).flatMap(rows).filter(ok);
const trojans = rows(await query({ fields: FIELDS, "sb-kind": "a", "sb-class": "TJN" }, "sbdb-TJN.json")).filter(ok);
const tnos = rows(await query({ fields: FIELDS, "sb-kind": "a", "sb-class": "TNO", "sb-cdata": '{"AND":["condition_code|LE|4"]}' }, "sbdb-TNO.json")).filter(ok);
// Every numbered main-belt asteroid, for the gap histogram and the spacing.
const beltAll = (await Promise.all(["IMB", "MBA", "OMB"].map((c) => query({ fields: "a,e,i,om,w,ma,epoch", "sb-kind": "a", "sb-ns": "n", "sb-class": c }, `sbdb-${c}-all.json`)))).flatMap((d) =>
  d.data.map((r) => r.map(Number)),
);

const isHilda = (r: Row) => r.cls === "OMB" && r.a > 3.7 && r.a < 4.2 && r.e < 0.3;
const byH = (x: Row, y: Row) => x.H - y.H || x.spkid - y.spkid;
const belt = beltBright.sort(byH).slice(0, QUOTA.belt);
const lists: Record<(typeof SMALL_CLASSES)[number], Row[]> = {
  belt: belt.filter((r) => !isHilda(r)),
  hilda: belt.filter(isHilda),
  trojan: trojans.sort(byH).slice(0, QUOTA.trojan),
  kuiper: tnos.sort(byH).slice(0, QUOTA.kuiper),
};
// Interleave: each row's place is its rank in its class divided by its class's size.
const all = SMALL_CLASSES.flatMap((c) => lists[c].map((r, k) => ({ r, c, key: (k + 0.5) / lists[c].length })));
all.sort((x, y) => x.key - y.key);
const D = Math.PI / 180;
const n = all.length;
const f: Omit<SmallBodyFile, "count"> = {
  a: new Float32Array(all.map((x) => x.r.a)),
  e: new Float32Array(all.map((x) => x.r.e)),
  i: new Float32Array(all.map((x) => x.r.i * D)),
  node: new Float32Array(all.map((x) => x.r.om * D)),
  peri: new Float32Array(all.map((x) => x.r.w * D)),
  m0: new Float32Array(all.map((x) => x.r.ma * D)),
  epoch: new Float32Array(all.map((x) => x.r.epoch - EPOCH_BASE)),
  h: new Float32Array(all.map((x) => x.r.H)),
  cls: new Uint8Array(all.map((x) => SMALL_CLASSES.indexOf(x.c))),
};
const bin = encodeSmallBodies(f);

// Names: the 400 brightest named bodies, as IAU writes them (Latin script), with their index in the file.
const named = all
  .map((x, index) => ({ x, index }))
  .filter(({ x }) => x.r.name)
  .sort((p, q) => byH(p.x.r, q.x.r))
  .slice(0, 400)
  .map(({ x, index }) => ({ index, name: x.r.name!, designation: x.r.fullName, H: x.r.H, diameterKm: x.r.diameter, cls: x.c }));

// The gap histogram: every numbered main-belt asteroid, 1.8 to 4.2 AU, bins of 0.01 AU.
const BIN = 0.01;
const FROM = 1.8;
const hist = new Array(Math.round((4.2 - FROM) / BIN)).fill(0) as number[];
for (const r of beltAll) {
  const k = Math.floor((r[0]! - FROM) / BIN);
  if (k >= 0 && k < hist.length) hist[k]!++;
}

// Spacing: places of every numbered main-belt asteroid at EPOCH_BASE, nearest neighbour on a grid of 0.05 AU cells.
const full: SmallBodyFile = {
  count: beltAll.length,
  a: new Float32Array(beltAll.map((r) => r[0]!)),
  e: new Float32Array(beltAll.map((r) => r[1]!)),
  i: new Float32Array(beltAll.map((r) => r[2]! * D)),
  node: new Float32Array(beltAll.map((r) => r[3]! * D)),
  peri: new Float32Array(beltAll.map((r) => r[4]! * D)),
  m0: new Float32Array(beltAll.map((r) => r[5]! * D)),
  epoch: new Float32Array(beltAll.map((r) => r[6]! - EPOCH_BASE)),
  h: new Float32Array(beltAll.length),
  cls: new Uint8Array(beltAll.length),
};
const P = new Float64Array(full.count * 3);
smallBodyPlaces(full, EPOCH_BASE, full.count, P);
const CELL = 0.05;
const grid = new Map<string, number[]>();
const cell = (k: number) => [Math.floor(P[3 * k]! / CELL), Math.floor(P[3 * k + 1]! / CELL), Math.floor(P[3 * k + 2]! / CELL)] as const;
for (let k = 0; k < full.count; k++) {
  const key = cell(k).join(",");
  (grid.get(key) ?? grid.set(key, []).get(key)!).push(k);
}
const nearest: number[] = [];
for (let k = 0; k < full.count; k += 7) {
  const [cx, cy, cz] = cell(k);
  let best = Infinity;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    for (const j of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
      if (j === k) continue;
      const d = Math.hypot(P[3 * j]! - P[3 * k]!, P[3 * j + 1]! - P[3 * k + 1]!, P[3 * j + 2]! - P[3 * k + 2]!);
      if (d < best) best = d;
    }
  }
  if (best < Infinity) nearest.push(best);
}
nearest.sort((x, y) => x - y);
const medianKm = nearest[Math.floor(nearest.length / 2)]! * 149_597_870.7;

const counts = Object.fromEntries(SMALL_CLASSES.map((c) => [c, lists[c].length]));
const json = {
  read: READ,
  source: "JPL Small-Body Database Query API",
  counts,
  numberedMainBelt: beltAll.length,
  spacing: { medianNearestKm: Math.round(medianKm), sample: nearest.length, ofNumbered: beltAll.length, atJd: EPOCH_BASE },
  gaps: { fromAu: FROM, binAu: BIN, counts: hist },
  named,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "asteroids.bin"), bin);
writeFileSync(join(OUT, "asteroids.json"), JSON.stringify(json));
const sha = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
console.log(JSON.stringify({ n, counts, numberedMainBelt: beltAll.length, medianNearestKm: Math.round(medianKm), binBytes: bin.length, binSha: sha(bin), jsonSha: sha(JSON.stringify(json)) }));

// The manifest (ARCHITECTURE 9): one entry per file, the source once.
const MANIFEST = join(OUT, "..", "manifest.json");
const m = JSON.parse(readFileSync(MANIFEST, "utf8")) as { files: { path: string }[] };
const source = {
  name: "JPL Small-Body Database",
  version: `Query API, read ${READ}`,
  url: API,
  licence: "US government work (public domain)",
  credit: "Orbits and magnitudes of asteroids and comets: NASA/JPL Solar System Dynamics, Small-Body Database.",
};
const entries = [
  { path: "smallbodies/asteroids.bin", description: `Asteroids on two-body orbits for drawing: the ${counts.belt} brightest of the main belt, ${counts.hilda} Hildas, ${counts.trojan} Jupiter Trojans and ${counts.kuiper} trans-Neptunian objects with well-determined orbits (condition code 0–4), interleaved by class (format in packages/ephemeris/src/smallBodyFile.ts)`, bytes: bin.length, sha256: sha(bin), count: n, source, builtBy: "data/build/asteroids.ts" },
  { path: "smallbodies/asteroids.json", description: `Names of the 400 brightest named bodies in the file; a histogram of the semi-major axes of all ${beltAll.length} numbered main-belt asteroids; the median distance to the nearest neighbour among them on JD ${EPOCH_BASE}`, bytes: Buffer.byteLength(JSON.stringify(json)), sha256: sha(JSON.stringify(json)), source, builtBy: "data/build/asteroids.ts" },
];
m.files = [...m.files.filter((f) => !f.path.startsWith("smallbodies/")), ...entries];
writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + "\n");
