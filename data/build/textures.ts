/**
 * Builds the surface maps of the worlds (V0, docs/VISUAL-PLAN.md; ARCHITECTURE 9 and 11):
 *
 *   apps/web/public/data/textures/<map>-<size>.webp   equirectangular, 2:1, sizes 1k / 2k / 4k (one per tier),
 *                                                     never larger than the source
 *   apps/web/public/data/textures/saturn-rings.png    Saturn's rings as one radial strip (colour and alpha)
 *
 *   node data/build/textures.ts     (needs the network once; downloads into data/build/.cache/textures)
 *
 * Every source is pinned by URL and SHA-256 and read at its source page on the date given. Each map carries the
 * honesty class it earns (ARCHITECTURE 6.6, the surface row proposed in VISUAL-PLAN): a spacecraft mosaic is Real
 * data; a real pattern of another date or a tint chosen by a person is Model; a map made by an artist is
 * Illustration. The mean colour of each map (linear sRGB, weighted by the area of each row) is stored so a body can
 * be drawn in it before its map arrives and so a point and a disc agree.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { TEXTURE_SIZES, lumQuantileLinear, meanLinear, sizesFor, type TextureEntry } from "./textures-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "apps", "web", "public", "data", "textures");
const CACHE = join(HERE, ".cache", "textures");
const READ = "16 December 2026";

type Tag = TextureEntry["tag"];
type Src = {
  map: string;
  body: string;
  kind: TextureEntry["kind"];
  url: string;
  page: string;
  sha256: string;
  tag: Tag;
  why: string;
  source: { name: string; version: string; licence: string; credit: string; url: string };
  /** False for a map that is never drawn as a picture (the water mask): it is not an item of the honesty tag. */
  shown?: boolean;
  /** Single channel maps (night lights, water) are written grey. */
  grey?: boolean;
  /**
   * Source values at or below this (0–255) are set to black and the rest stretched to keep white: the clouds' clear
   * sky is JPEG noise of a few levels, which reads as a faint veil when the map is used as cover and, reduced at
   * different sizes, held 1.6 % more light at 2k than at 4k (textures-built.test.ts).
   */
  blackPoint?: number;
  /** Longitude at the map's centre, degrees east, and whether longitude grows to the right. Checked in V1 by a feature's place. */
  centreLonE: number;
  eastRight: boolean;
  lonNote?: string;
};

const NASA_PD = "NASA image, not subject to copyright in the United States (public domain); credit requested";
const SSS = (what: string) => ({
  name: "Solar System Scope textures",
  version: `read ${READ}`,
  licence: "CC BY 4.0",
  credit: `${what}: Solar System Scope (www.solarsystemscope.com), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Resized, converted and, for the rings, reduced to one line, and for Neptune redrawn in one pale colour (after Irwin and others 2024), for this app.`,
  url: "https://www.solarsystemscope.com/textures/",
});
const sssSrc = SSS("Maps of Mercury, Venus's clouds, Saturn, its rings, Uranus and Neptune, the Earth's water mask and the Earth's clouds");

export const SOURCES: Src[] = [
  {
    map: "earth-day", body: "Earth", kind: "colour",
    url: "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x5400x2700.jpg",
    page: "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/",
    sha256: "f55226d46d27e05511f2118dc6aa24f5dbf9b6b2cddc87cc6e0e7dd067c00b11",
    tag: "Real data", why: "Cloud-free composite of satellite images of July 2004, not of today",
    source: { name: "NASA Blue Marble Next Generation", version: "July 2004, read " + READ, licence: NASA_PD, credit: "The Earth by day: NASA Earth Observatory, Blue Marble Next Generation (Reto Stöckli, NASA Goddard Space Flight Center).", url: "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" },
    centreLonE: 0, eastRight: true,
  },
  {
    map: "earth-night", body: "Earth", kind: "night", grey: true,
    url: "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg",
    page: "https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/",
    sha256: "3fbc8aae3529dc1ebfcf3aa9361bd3dfc11d19950a6af6d8ed2df61bd8b0134d",
    tag: "Real data", why: "Composite of 2016 night images (Suomi NPP VIIRS)",
    source: { name: "NASA Black Marble", version: "2016, read " + READ, licence: NASA_PD, credit: "The Earth at night: NASA Earth Observatory, Black Marble 2016 (Suomi NPP VIIRS).", url: "https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/" },
    centreLonE: 0, eastRight: true,
  },
  {
    map: "earth-water", body: "Earth", kind: "water", grey: true,
    url: "https://www.solarsystemscope.com/textures/download/8k_earth_specular_map.tif",
    page: "https://www.solarsystemscope.com/textures/",
    sha256: "194e67ef7f14dd50b402a1a6f8c7ed55810e16515b95f7736091951efe8dc3fb",
    tag: "Model", why: "Where water is, used only to place the Sun's reflection; not itself drawn (VISUAL-PLAN flag V0-6)", shown: false,
    source: sssSrc, centreLonE: 0, eastRight: true,
  },
  {
    map: "moon", body: "Moon", kind: "colour",
    url: "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_16bit_srgb_4k.tif",
    page: "https://svs.gsfc.nasa.gov/4720",
    sha256: "9731fa8af425b6c2f88f277ecca82bf8c603f3743894f64ed7b25c5bfefa22ff",
    tag: "Real data", why: "LRO camera colour mosaic, normalised to one lighting (Hapke)",
    source: { name: "NASA SVS CGI Moon Kit", version: "ID 4720, read " + READ, licence: "NASA Scientific Visualization Studio: public domain", credit: "The Moon: NASA's Scientific Visualization Studio, CGI Moon Kit (Ernie Wright, Noah Petro), from the LRO Camera (LROC WAC) colour mosaic and LOLA.", url: "https://svs.gsfc.nasa.gov/4720" },
    centreLonE: 0, eastRight: true,
  },
  {
    map: "mars", body: "Mars", kind: "colour",
    url: "https://planetarymaps.usgs.gov/mosaic/Mars_Viking_ClrMosaic_global_925m.tif",
    page: "https://astrogeology.usgs.gov/search/map/mars_viking_global_color_mosaic_925m",
    sha256: "5b3c6bea36cec0ec65b9ce5927db6b1c555c5fae60a227c774f9fcaecdf5bb33",
    tag: "Real data", why: "Viking Orbiter mosaic from red and violet filters, green synthesised from their average by USGS; the polar caps are those of one season",
    source: { name: "USGS Astrogeology, Mars Viking colour mosaic", version: "925 m per pixel, read " + READ, licence: "USGS: public domain", credit: "Mars: USGS Astrogeology Science Center, Viking Orbiter global colour mosaic (NASA/JPL/USGS).", url: "https://astrogeology.usgs.gov/search/map/mars_viking_global_color_mosaic_925m" },
    centreLonE: 0, eastRight: true,
  },
  {
    map: "jupiter", body: "Jupiter", kind: "colour",
    url: "https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia07/pia07782/PIA07782.tif",
    page: "https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/",
    sha256: "f92ffc7a2fa0235c47ec8f1f168dd36bffeb6acc318292b237878a00a48cf7d9",
    tag: "Model", why: "Real Cassini map of December 2000; the clouds and the Great Red Spot have moved since",
    source: { name: "NASA/JPL/Space Science Institute, Cassini map of Jupiter", version: "PIA07782, read " + READ, licence: NASA_PD, credit: "Jupiter: NASA/JPL/Space Science Institute, Cassini cylindrical map of December 2000 (PIA07782).", url: "https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/" },
    centreLonE: 0, eastRight: true, lonNote: "The source's gridded figure (PIA07782_fig2) labels longitude 180…0…180 west, growing to the left, with 0° at the centre: so east is to the right. The longitude system (System III or another) is not stated; the Great Red Spot sits near 50° W on this map",
  },
  {
    map: "mercury", body: "Mercury", kind: "colour",
    url: "https://www.solarsystemscope.com/textures/download/8k_mercury.jpg",
    page: "https://www.solarsystemscope.com/textures/", sha256: "5c8bd885ae3571c6ba2cd34b3446b9c6d767e314bf0ee8c1d5c147cadd388fc3",
    tag: "Model", why: "Built on MESSENGER data, colour set by the map's author", source: sssSrc, centreLonE: 0, eastRight: true,
    lonNote: "Solar System Scope publishes no longitude; centre and direction judged from rayed craters (V0 audit). USGS's MESSENGER colour mosaic (MD3) was not used: its page says it shows 1000, 750 and 430 nm, not what the eye would see",
  },
  {
    map: "venus-clouds", body: "Venus", kind: "colour",
    url: "https://www.solarsystemscope.com/textures/download/4k_venus_atmosphere.jpg",
    page: "https://www.solarsystemscope.com/textures/", sha256: "a14aeba3c6ad7a56f989bb32008dec548077aeded420495b34df98f2dc14ba91",
    tag: "Illustration", why: "Cloud tops drawn by the map's author", source: sssSrc, centreLonE: 0, eastRight: true,
  },
  {
    map: "saturn", body: "Saturn", kind: "colour",
    url: "https://www.solarsystemscope.com/textures/download/8k_saturn.jpg",
    page: "https://www.solarsystemscope.com/textures/", sha256: "0d39a4a490c87c3edabe00a3881a29bb3418364178c79c534fe0986e97e09853",
    tag: "Illustration", why: "Bands drawn by the map's author from Cassini images", source: sssSrc, centreLonE: 0, eastRight: true,
  },
  {
    map: "uranus", body: "Uranus", kind: "colour",
    url: "https://www.solarsystemscope.com/textures/download/2k_uranus.jpg",
    page: "https://www.solarsystemscope.com/textures/", sha256: "d15239d46f82d3ea13d2b260b5b29b2a382f42f2916dae0694d0387b1204a09d",
    tag: "Illustration", why: "Drawn by the map's author; Voyager 2 saw one hemisphere in one season", source: sssSrc, centreLonE: 0, eastRight: true,
  },
  {
    map: "neptune", body: "Neptune", kind: "colour",
    url: "https://www.solarsystemscope.com/textures/download/2k_neptune.jpg",
    page: "https://www.solarsystemscope.com/textures/", sha256: "cb42ea82709741d28b0af44d8b283cbc6dbd0c521a7f0e1e1e010ade00977df6",
    tag: "Illustration", why: "Drawn by the map's author", source: sssSrc, centreLonE: 0, eastRight: true,
  },
  {
    // V3 (docs/V3-DESIGN.md D2): drawn on a shell over the Earth behind a switch, off by default (owner, V-A4).
    map: "earth-clouds", body: "Earth", kind: "clouds", grey: true, blackPoint: 8,
    url: "https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg",
    page: "https://www.solarsystemscope.com/textures/", sha256: "c792eca228989d36ebb45d3ea6ff1198be5e21a25d70d2fbcb2124ffd14ba7f5",
    tag: "Illustration", why: "Clouds of one moment, frozen; not today's clouds", source: sssSrc, centreLonE: 0, eastRight: true,
    lonNote: "Read 17 December 2026. Its coastlines are not in the file; placed like the Solar System Scope day map it was made with",
  },
];

export const RINGS = {
  url: "https://www.solarsystemscope.com/textures/download/8k_saturn_ring_alpha.png",
  sha256: "f1f826933c9ff87d64ecf0518d6256b8ed990b003722794f67e96e3d2b876ae4",
  width: 4096,
};

const sha = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");

async function fetchPinned(url: string, expect: string): Promise<Buffer> {
  const p = join(CACHE, url.split("/").pop()!);
  if (!existsSync(p)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(p, new Uint8Array(await res.arrayBuffer()));
  }
  const raw = readFileSync(p);
  const h = sha(raw);
  if (h !== expect) throw new Error(`${url}: hash ${h}, expected ${expect}. Pin the new download deliberately.`);
  return raw;
}

/** `--only a,b`: build only these maps and keep every other row as it is (V3: one new map without rebuilding all). */
const onlyArg = process.argv.indexOf("--only");
const ONLY: string[] | null = onlyArg > 0 ? process.argv[onlyArg + 1]!.split(",") : null;

if (process.argv[1] === fileURLToPath(import.meta.url)) await build();

async function build(): Promise<void> {
mkdirSync(OUT, { recursive: true });
const entries: (TextureEntry & { path: string; bytes: number; sha256: string; description: string; builtBy: string })[] = [];
/** Per map, the 99th percentile of luminance by area (V1B-AUDIT B2), from the largest size, as the mean is. */
const p99s = new Map<string, number>();
for (const s of SOURCES) {
  if (ONLY && !ONLY.includes(s.map)) continue;
  const raw = await fetchPinned(s.url, s.sha256);
  const meta = await sharp(raw, { limitInputPixels: false }).metadata();
  const sizes = sizesFor(meta.width!);
  const built: { size: number; out: Buffer }[] = [];
  for (const size of sizes) {
    // Reduce in linear light (V0-AUDIT S2): gamma() decodes before the resize and encodes after, so a small map holds the same light as a large one.
    const src = sharp(raw, { limitInputPixels: false });
    if (s.blackPoint) src.linear(255 / (255 - s.blackPoint), (-s.blackPoint * 255) / (255 - s.blackPoint));
    let img = src.pipelineColourspace("rgb16").toColourspace("srgb").gamma(2.2).resize(size, size / 2, { fit: "fill", kernel: "lanczos3" });
    if (s.grey) img = img.greyscale();
    built.push({ size, out: await img.webp({ quality: s.grey ? 80 : 86, effort: 6 }).toBuffer() });
  }
  // One mean per map, from its largest size (V0-AUDIT R1a).
  const big = built[built.length - 1]!.out;
  const px = await sharp(big).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mean = meanLinear(px.data, px.info.width, px.info.height, px.info.channels);
  p99s.set(s.map, lumQuantileLinear(px.data, px.info.width, px.info.height, px.info.channels, 0.99));
  for (const { size, out } of built) {
    const name = `${s.map}-${size / 1024}k.webp`;
    writeFileSync(join(OUT, name), out);
    entries.push({
      path: `textures/${name}`, bytes: out.length, sha256: sha(out), builtBy: "data/build/textures.ts",
      description: `${s.body}, ${s.kind} map, ${size} × ${size / 2}, equirectangular. ${s.why}.`,
      map: s.map, body: s.body, kind: s.kind, size, tag: s.tag, why: s.why,
      mean, shown: s.shown ?? true, encoding: "sRGB",
      centreLonE: s.centreLonE, eastRight: s.eastRight, ...(s.lonNote ? { lonNote: s.lonNote } : {}), page: s.page,
      source: s.source, download: { url: s.url, sha256: s.sha256 },
    });
  }
}

// Saturn's rings: the source is 8192 × 500 with colour and alpha across the radius; collapse the rows to one strip.
if (!ONLY || ONLY.includes("saturn-rings")) {
  const raw = await fetchPinned(RINGS.url, RINGS.sha256);
  const out = await sharp(raw).resize(RINGS.width, 1, { fit: "fill", kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(join(OUT, "saturn-rings.png"), out);
  const px = await sharp(out).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  entries.push({
    path: "textures/saturn-rings.png", bytes: out.length, sha256: sha(out), builtBy: "data/build/textures.ts",
    description: `Saturn's rings, one radial strip of ${RINGS.width} samples from the inner to the outer edge: colour and transparency.`,
    map: "saturn-rings", body: "Saturn", kind: "rings", size: RINGS.width, tag: "Illustration",
    why: "Transparency drawn by the map's author, not a measured profile",
    mean: meanLinear(px.data, px.info.width, px.info.height, px.info.channels), shown: true, encoding: "sRGB", centreLonE: 0, eastRight: true,
    lonNote: "A radial strip, inner edge on the left. The source page gives no radii; V3 sets them from SATURN_RINGS and checks the Cassini Division's place. The mean ignores transparency and is not a colour",
    page: "https://www.solarsystemscope.com/textures/",
    source: sssSrc, download: { url: RINGS.url, sha256: RINGS.sha256 },
  });
}

// The app's index of the maps (V1): what each body has, at which sizes, its honesty class and mean colour, so a body is
// drawn in its mean colour and tagged before any map loads. Derived from the manifest rows; checked by textures-built.test.ts.
const maps: Record<string, { body: string; kind: string; sizes: number[]; tag: string; why: string; mean: number[]; p99: number; shown: boolean }> = {};
for (const e of entries) {
  if (e.kind === "rings") continue;
  const m = (maps[e.map] ??= { body: e.body, kind: e.kind, sizes: [], tag: e.tag, why: e.why, mean: e.mean, p99: p99s.get(e.map)!, shown: e.shown });
  m.sizes.push(e.size);
}
const SURFACES = join(OUT, "..", "surfaces.json");
const kept = ONLY ? (JSON.parse(readFileSync(SURFACES, "utf8")) as { maps: typeof maps }).maps : {};
for (const k of ONLY ?? []) delete kept[k];
writeFileSync(SURFACES, JSON.stringify({ format: "khu-surfaces-1", maps: { ...kept, ...maps } }) + "\n");

const MANIFEST = join(OUT, "..", "manifest.json");
const m = JSON.parse(readFileSync(MANIFEST, "utf8")) as { files: { path: string }[] };
// Rows written by another build (data/build/rings.ts) are kept.
const ours = (f: { path: string }) => f.path.startsWith("textures/") && (f as { builtBy?: string }).builtBy === "data/build/textures.ts";
m.files = [...m.files.filter((f) => !ours(f) || (ONLY !== null && !ONLY.includes((f as { map?: string }).map ?? ""))), ...entries];
writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + "\n");
const total = entries.reduce((a, e) => a + e.bytes, 0);
console.log(`${entries.length} files, ${(total / 1e6).toFixed(1)} MB; sizes ${TEXTURE_SIZES.join(", ")}`);
for (const e of entries) console.log(e.path, (e.bytes / 1024).toFixed(0), "KB", e.tag, e.mean.map((x) => x.toFixed(3)).join(" "));
}
