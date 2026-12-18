/**
 * V3 D3 (docs/V3-DESIGN.md): height maps for the Moon, Mars and Mercury, drawn at true scale.
 *
 *   node data/build/relief.ts
 *
 * Each height model is reduced by area to 1k and 2k (equirectangular, centred on 0°, east to the right, row 0 north)
 * and written as a 16-bit grey PNG of heights: metres = base + value × step. The step and base go into
 * apps/web/public/data/relief.json and the manifest. Downloads are pinned by hash and cached in
 * data/build/.cache/relief/ (Mars's model is 2.1 GB).
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { encodeGrey16Png, quantise, readTiffInfo, reduceHeights, rollHalfF } from "./relief-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(HERE, ".cache", "relief");
const DATA = join(HERE, "..", "..", "apps", "web", "public", "data");
const OUT = join(DATA, "relief");

/** The sizes built: 1k for a middling disc, 2k from FULL_SIZE_PX (render/surfaces.ts wantedSize). */
export const RELIEF_SIZES = [1024, 2048] as const;
/** Metres a step: fine beside a texel (the Moon's 2k texel is 5.3 km, so a step is a slope of 0.09°); 2 m cost a quarter more bytes. */
export const RELIEF_STEP_M = 8;

type Source = {
  map: string;
  body: string;
  url: string;
  sha256: string;
  page: string;
  /** Stored value to metres above the reference sphere (or Mars's areoid). */
  toMetres: (v: number) => number;
  /** The reference the heights are measured from, for the manifest. */
  reference: string;
  noData?: number;
  /** The source is centred on 180°. */
  roll?: boolean;
  why: string;
  source: { name: string; version: string; licence: string; credit: string; url: string };
};

const USGS_PAGE = "https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/";
const USGS_DEM = {
  name: "USGS Astrogeology global height models",
  version: "read 17 December 2026",
  licence: "USGS and NASA: public domain",
  credit: "Heights of Mars and Mercury: USGS Astrogeology Science Center, from the Mars Global Surveyor laser altimeter (MOLA; Smith et al.) and MESSENGER images (USGS global DEM, Becker et al. 2016).",
  url: USGS_PAGE,
};

export const RELIEF_SOURCES: Source[] = [
  {
    map: "moon-height", body: "Moon",
    url: "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_16_uint.tif",
    sha256: "45a2b32d56e81ed30db07fead8abc842b249b6511219d9ca2c53f81bc2dc5d62", page: "https://svs.gsfc.nasa.gov/4720",
    // Half-metres above a sphere of 1,727,400 m (the kit's page); the app's Moon is 1,737,400 m.
    toMetres: (v) => v / 2 - 10_000, reference: "the sphere of 1,737.4 km",
    why: "LOLA laser altimeter heights (LDEM 2015), at true scale",
    source: {
      name: "NASA SVS CGI Moon Kit", version: "ID 4720, read 16 December 2026", licence: "NASA Scientific Visualization Studio: public domain",
      credit: "The Moon: NASA's Scientific Visualization Studio, CGI Moon Kit (Ernie Wright, Noah Petro), from the LRO Camera (LROC WAC) colour mosaic and LOLA.",
      url: "https://svs.gsfc.nasa.gov/4720",
    },
  },
  {
    map: "mars-height", body: "Mars",
    url: "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Mars_MGS_MOLA_DEM_mosaic_global_463m.tif",
    sha256: "38a4eb0b4452855b8dabfac40a367b458555ab4c01b31235807ad0a53c031f4c", page: USGS_PAGE,
    toMetres: (v) => v, reference: "the areoid (Mars's mean sea level)", noData: -32768,
    why: "MOLA laser altimeter heights, at true scale",
    source: USGS_DEM,
  },
  {
    map: "mercury-height", body: "Mercury",
    url: "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Mercury_Messenger_USGS_DEM_Global_665m_v2.tif",
    sha256: "defce776241dcaf44cb0f081ee508c17dbea28aa5a22880bf7a5e8c25f96cbea", page: USGS_PAGE,
    // ISIS label: SignedWord, multiplier 0.5, centre longitude 180, east positive.
    toMetres: (v) => v / 2, reference: "the sphere of 2,439.4 km", noData: -32768, roll: true,
    why: "heights from MESSENGER stereo images, at true scale",
    source: USGS_DEM,
  },
];

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

async function fetchPinned(url: string, expect: string): Promise<string> {
  const p = join(CACHE, url.split("/").pop()!);
  if (!existsSync(p)) {
    mkdirSync(CACHE, { recursive: true });
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(`download failed: ${res.status} ${url}`);
    await pipeline(Readable.fromWeb(res.body as never), createWriteStream(p));
  }
  const h = createHash("sha256");
  await pipeline(createReadStream(p), h);
  const got = h.digest("hex");
  if (got !== expect) throw new Error(`${url}: hash ${got}, expected ${expect}. Pin the new download deliberately.`);
  return p;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build();

async function build(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const entries: Record<string, unknown>[] = [];
  const maps: Record<string, unknown> = {};
  for (const s of RELIEF_SOURCES) {
    const path = await fetchPinned(s.url, s.sha256);
    const info = readTiffInfo(path);
    let lo = Infinity;
    let hi = -Infinity;
    const built: { size: number; m: Float64Array }[] = [];
    for (const size of RELIEF_SIZES) {
      let m = reduceHeights(path, info, size, size / 2, s.toMetres, s.noData);
      if (s.roll) m = rollHalfF(m, size, size / 2);
      for (const x of m) {
        if (Number.isNaN(x)) throw new Error(`${s.map}: a texel with no data`);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
      built.push({ size, m });
    }
    // One base for every size, a whole number of steps below the lowest point.
    const base = Math.floor(lo / RELIEF_STEP_M) * RELIEF_STEP_M;
    for (const { size, m } of built) {
      const out = encodeGrey16Png(quantise(m, base, RELIEF_STEP_M), size, size / 2);
      const name = `${s.map}-${size / 1024}k.png`;
      writeFileSync(join(OUT, name), out);
      entries.push({
        path: `relief/${name}`, bytes: out.length, sha256: sha(out), builtBy: "data/build/relief.ts",
        description: `${s.body}, heights, ${size} × ${size / 2}, equirectangular, 16-bit grey PNG: metres above ${s.reference} = ${base} + value × ${RELIEF_STEP_M}. ${s.why}.`,
        map: s.map, body: s.body, kind: "height", size, tag: "Real data", why: s.why, stepM: RELIEF_STEP_M, baseM: base,
        rangeM: [Math.round(lo), Math.round(hi)], shown: true, encoding: "linear", centreLonE: 0, eastRight: true, page: s.page,
        source: s.source, download: { url: s.url, sha256: s.sha256 },
      });
      console.log(`relief/${name}`, (out.length / 1024).toFixed(0), "KB", Math.round(lo), "…", Math.round(hi), "m");
    }
    maps[s.map] = { body: s.body, sizes: [...RELIEF_SIZES], stepM: RELIEF_STEP_M, baseM: base, rangeM: [Math.round(lo), Math.round(hi)] };
  }
  // The app's index of the height maps, apart from surfaces.json (whose rows are the drawn maps of data/build/textures.ts).
  writeFileSync(join(DATA, "relief.json"), JSON.stringify({ format: "khu-relief-1", maps }) + "\n");
  const MANIFEST = join(DATA, "manifest.json");
  const mf = JSON.parse(readFileSync(MANIFEST, "utf8")) as { files: { builtBy?: string }[] };
  mf.files = [...mf.files.filter((f) => f.builtBy !== "data/build/relief.ts"), ...entries];
  writeFileSync(MANIFEST, JSON.stringify(mf, null, 2) + "\n");
}
