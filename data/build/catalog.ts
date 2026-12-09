/**
 * Builds the U3 star catalogue (ARCHITECTURE 9.1, 9.2; U3 item 2) into apps/web/public/data/:
 *
 *   stars/index.json                  every tile of both trees: key, count, brightest and faintest M, bytes, hash
 *   stars/hyg/<key>.bin               HYG v4.1 tiles (CC BY-SA 4.0)
 *   stars/gaia/<key>.bin              Gaia nearby-star tiles (ESA/Gaia/DPAC; non-commercial, decision U3-A1)
 *   stars/nodist.bin                  HYG stars with no measured distance, as directions (home.bin's format)
 *   names/hyg/<key>.json              names and catalogue numbers of a HYG tile's stars, by HYG id
 *   names/proper.json                 every star with a proper name, for search: [HYG id, name, tile key]
 *
 * Gaia stars are kept in their own files, never mixed with HYG's (decision U3-A1). A star in both is kept once,
 * from HYG (matchDuplicates: by Hipparcos number, place and distance, place and brightness, naked-eye brightness, and a
 * wider place for an HYG star not yet matched; Fable's U3 audit B1). Set KHU_NO_GAIA=1 to build without Gaia (a paid or school version).
 *
 *   node data/build/catalog.ts        downloads into data/build/.cache (not committed), checks the pinned hashes
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FAR_KEY, SOURCE_GAIA, SOURCE_HYG, buildOctree, encodeTile, matchDuplicates, sunBounds, type CatStar } from "../../packages/catalog/src/index.ts";
import { gaiaRowToStar, hygNames, hygToCatStar, parseGcnsCsv, type StarNames } from "./catalog-lib.ts";
import { encodeHome, parseHygCsv } from "./stars-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const OUT = join(ROOT, "apps", "web", "public", "data");
const CACHE = join(HERE, ".cache");
export const CAPACITY = 1024;

const HYG = {
  name: "HYG database",
  version: "4.1",
  url: "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv",
  sha256: "d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd",
  licence: "CC BY-SA 4.0",
  credit: "HYG database by David Nash (astronexus.com), CC BY-SA 4.0. The processed star files are shared under the same licence.",
};
const GCNS_QUERY =
  "SELECT TOP 50000 g.source_id,g.ra,g.dec,g.parallax,g.pmra,g.pmdec,g.adoptedrv,g.phot_g_mean_mag,g.phot_bp_mean_mag,g.phot_rp_mean_mag," +
  "h.original_ext_source_id AS hip FROM external.gaiaedr3_gcns_main_1 AS g LEFT OUTER JOIN gaiaedr3.hipparcos2_best_neighbour AS h " +
  "ON h.source_id=g.source_id WHERE g.source_id > {after} ORDER BY g.source_id";
const GAIA = {
  name: "Gaia Catalogue of Nearby Stars (EDR3)",
  version: "GCNS, Gaia Collaboration, Smart et al. 2021, A&A 649, A6",
  url: "https://gea.esac.esa.int/tap-server/tap/sync (external.gaiaedr3_gcns_main_1 joined with gaiaedr3.hipparcos2_best_neighbour, all 331,312 rows by source_id)",
  sha256: "dbb2fab8adff1e5f5aadaaeb07daa8c07b69e2535b11a450700162c2c754d45d",
  licence: "ESA/Gaia/DPAC: free to use with credit; ESA archive terms CC BY-NC 3.0 IGO (commercial use needs ESA's permission)",
  credit:
    "This work has made use of data from the European Space Agency (ESA) mission Gaia (https://www.cosmos.esa.int/gaia), processed by the Gaia Data Processing and Analysis Consortium (DPAC). Gaia Catalogue of Nearby Stars: Gaia Collaboration, Smart et al. 2021, A&A 649, A6. Credit: ESA/Gaia/DPAC.",
  nonCommercial: true,
};
// The pinned hash of the concatenated GCNS pages (downloaded 9 December 2026); a different file stops the build.
const GCNS_SHA256 = "dbb2fab8adff1e5f5aadaaeb07daa8c07b69e2535b11a450700162c2c754d45d";

const sha256 = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");

async function cached(name: string, fetcher: () => Promise<Uint8Array>): Promise<Uint8Array> {
  const p = join(CACHE, name);
  if (existsSync(p)) return readFileSync(p);
  const b = await fetcher();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(p, b);
  return b;
}

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function fetchGcns(): Promise<Uint8Array> {
  let after = "0";
  let header: string;
  const rows: string[] = [];
  for (;;) {
    const q = GCNS_QUERY.replace("{after}", after);
    const url = `https://gea.esac.esa.int/tap-server/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=csv&QUERY=${encodeURIComponent(q)}`;
    const text = new TextDecoder().decode(await fetchBytes(url));
    const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
    header = lines[0]!;
    const page = lines.slice(1);
    rows.push(...page);
    console.log(`GCNS: ${rows.length} rows`);
    if (page.length < 50000) break;
    after = page[page.length - 1]!.split(",")[0]!;
  }
  return new TextEncoder().encode([header, ...rows].join("\n") + "\n");
}

const tileName = (key: string) => (key === "" ? "root" : key);

type IndexEntry = { key: string; count: number; brightest: number; faintest: number; sunMag?: number; sunR?: number; bytes: number; sha256: string };

function writeTree(dir: string, source: number, stars: CatStar[]): IndexEntry[] {
  const path = join(OUT, "stars", dir);
  rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
  const out: IndexEntry[] = [];
  const tree = buildOctree(stars, CAPACITY);
  const sun = sunBounds(tree);
  for (const n of tree) {
    const buf = new Uint8Array(encodeTile(n.key, source, n.stars));
    writeFileSync(join(path, `${tileName(n.key)}.bin`), buf);
    // Rounded outward so the wanted rule never drops a star for a rounding.
    const brightest = Math.floor(n.stars[0]!.absMag * 1000) / 1000;
    const faintest = Math.ceil(n.stars[n.stars.length - 1]!.absMag * 1000) / 1000;
    out.push({ key: n.key, count: n.stars.length, brightest, faintest, ...sun.get(n.key), bytes: buf.byteLength, sha256: sha256(buf) });
  }
  return out;
}

// ---------------------------------------------------------------- HYG
const hygRaw = await cached("hygdata_v41.csv", () => fetchBytes(HYG.url));
if (sha256(hygRaw) !== HYG.sha256) throw new Error(`HYG hash is ${sha256(hygRaw)}, expected ${HYG.sha256}`);
const hygText = new TextDecoder().decode(hygRaw);
const hygAll = parseHygCsv(hygText).filter((s) => s.id !== 0);
const hygKnown = hygAll.filter((s) => s.distPc !== null);
const hygUnknown = hygAll.filter((s) => s.distPc === null).sort((a, b) => a.mag - b.mag || a.id - b.id);
let hygStars = hygKnown.map(hygToCatStar);
/** R4 (U4): HYG rows whose Gaia parallax replaces Hipparcos's, by HYG id, with the Gaia source id that stands for them. */
const movedToGaia = new Map<number, bigint>();

// ---------------------------------------------------------------- Gaia
const useGaia = process.env.KHU_NO_GAIA !== "1";
let gaiaStars: CatStar[] = [];
let gaiaReport = {} as Record<string, number | string>;
let gcnsHash = "";
if (useGaia) {
  const raw = await cached("gcns.csv", fetchGcns);
  gcnsHash = sha256(raw);
  if (gcnsHash !== GCNS_SHA256) throw new Error(`GCNS hash is ${gcnsHash}, expected ${GCNS_SHA256}. Pin the new download deliberately.`);
  const allRows = parseGcnsCsv(new TextDecoder().decode(raw));
  // A row with no G magnitude cannot be given a brightness: left out and counted.
  const rows = allRows.filter((r) => Number.isFinite(r.g) && r.parallax > 0);
  const conv = rows.map(gaiaRowToStar);
  const m = matchDuplicates(
    hygStars.map((s, i) => ({ id: s.id as number, hip: hygKnown[i]!.hip, pos: s.pos, absMag: s.absMag })),
    conv.map((c, i) => ({ sourceId: c.star.id, hip: rows[i]!.hip, pos: c.star.pos, absMag: c.star.absMag, star: c.star })),
  );
  gaiaStars = m.keep.map((k) => k.star);
  // R4 (Fable's U3 re-audit): where Hipparcos and Gaia disagree on the distance more than 1.5 times, Gaia's stands.
  const dropped = new Set(m.dropHyg);
  for (const [id, g] of m.moved) movedToGaia.set(id, g.star.id);
  hygStars = hygStars.filter((s) => !dropped.has(s.id as number));
  gaiaReport = {
    rows: allRows.length,
    noMagnitudeLeftOut: allRows.length - rows.length,
    mergedByHipparcos: m.byHip,
    mergedByPlace: m.byPlace,
    mergedByPlaceOfThoseByBrightness: m.byBrightness,
    mergedByPlaceOfThoseNakedEye: m.byNakedEye,
    mergedByPlaceOfThoseNearby: m.byNearby,
    keptFromGaiaOverHipparcosDistance: m.byHipparcosDistance,
    kept: gaiaStars.length,
    noColourTakenSunLike: conv.filter((c) => c.noColour).length,
    colourOutsideFitRange: conv.filter((c) => c.colourFlagged).length,
  };
}

// ---------------------------------------------------------------- write
const index = {
  version: 1,
  rootSizePc: 2048,
  capacity: CAPACITY,
  epoch: 2000,
  farKey: FAR_KEY,
  format: "packages/catalog/src/index.ts",
  sources: {
    hyg: { dir: "stars/hyg", code: SOURCE_HYG, nodes: writeTree("hyg", SOURCE_HYG, hygStars) },
    ...(useGaia ? { gaia: { dir: "stars/gaia", code: SOURCE_GAIA, nonCommercial: true, nodes: writeTree("gaia", SOURCE_GAIA, gaiaStars) } } : {}),
  },
};
if (!useGaia) rmSync(join(OUT, "stars", "gaia"), { recursive: true, force: true });
writeFileSync(join(OUT, "stars", "index.json"), JSON.stringify(index) + "\n");

const nodist = new Uint8Array(encodeHome({ known: [], unknown: hygUnknown }));
writeFileSync(join(OUT, "stars", "nodist.bin"), nodist);

// Names: per HYG tile, and the proper names for search.
const names = hygNames(hygText);
const namesDir = join(OUT, "names", "hyg");
rmSync(namesDir, { recursive: true, force: true });
mkdirSync(namesDir, { recursive: true });
const proper: [number, string, string][] = [];
for (const n of buildOctree(hygStars, CAPACITY)) {
  const obj: Record<string, StarNames> = {};
  for (const s of n.stars) {
    const nm = names.get(s.id as number);
    if (!nm) continue;
    obj[String(s.id)] = nm;
    if (nm.proper) proper.push([s.id as number, nm.proper, n.key]);
  }
  writeFileSync(join(namesDir, `${tileName(n.key)}.json`), JSON.stringify(obj) + "\n");
}
proper.sort((a, b) => (a[1] < b[1] ? -1 : 1));
writeFileSync(join(OUT, "names", "proper.json"), JSON.stringify(proper) + "\n");

// Manifest.
const manifestPath = join(OUT, "manifest.json");
type Entry = { path: string };
const manifest: { files: Entry[]; libraries?: unknown[] } = JSON.parse(readFileSync(manifestPath, "utf8"));
const sum = (l: IndexEntry[]) => l.reduce((a, e) => a + e.bytes, 0);
const entries = [
  {
    path: "stars/hyg/",
    description: `HYG stars with a measured distance in an octree of ${index.sources.hyg.nodes.length} tiles (capacity ${CAPACITY}; format in packages/catalog/src/index.ts)`,
    bytes: sum(index.sources.hyg.nodes),
    count: hygStars.length,
    source: HYG,
    builtBy: "data/build/catalog.ts",
  },
  {
    path: "stars/nodist.bin",
    description: "HYG stars with no measured distance, as directions (home.bin's format, no known part)",
    bytes: nodist.byteLength,
    sha256: sha256(nodist),
    count: hygUnknown.length,
    source: HYG,
    builtBy: "data/build/catalog.ts",
  },
  {
    path: "names/hyg/",
    description: "Names and catalogue numbers of HYG stars, one file per tile, and names/proper.json for search",
    count: names.size,
    source: HYG,
    builtBy: "data/build/catalog.ts",
  },
  ...(useGaia
    ? [
        {
          path: "stars/gaia/",
          description: `Gaia nearby stars not already in HYG, in their own octree of ${index.sources.gaia!.nodes.length} tiles (decision U3-A1)`,
          bytes: sum(index.sources.gaia!.nodes),
          count: gaiaStars.length,
          merge: gaiaReport,
          source: { ...GAIA, sha256: gcnsHash },
          builtBy: "data/build/catalog.ts",
        },
      ]
    : []),
];
// Planets whose host moved to Gaia's tiles (R4) follow it: "hyg:<id>" becomes "gaia:<source id>".
{
  const exoPath = join(OUT, "exoplanets.json");
  if (existsSync(exoPath)) {
    const exo = JSON.parse(readFileSync(exoPath, "utf8")) as { hosts: { star: string }[] };
    let moved = 0;
    for (const h of exo.hosts) {
      const id = h.star.startsWith("hyg:") ? movedToGaia.get(Number(h.star.slice(4))) : undefined;
      if (id !== undefined) {
        h.star = `gaia:${id}`;
        moved++;
      }
    }
    if (moved > 0) {
      const text = JSON.stringify(exo);
      writeFileSync(exoPath, text);
      const e = manifest.files.find((f) => f.path === "exoplanets.json") as (Entry & { bytes: number; sha256: string; description: string; report: { byHip: number; byGaia: number } }) | undefined;
      if (e) {
        e.bytes = Buffer.byteLength(text);
        e.sha256 = sha256(text);
        e.report.byHip -= moved;
        e.report.byGaia += moved;
        e.description = e.description.replace(/to HYG, \d+, or by Gaia DR3 id to the Gaia tiles, \d+/, `to HYG, ${e.report.byHip}, or by Gaia DR3 id to the Gaia tiles, ${e.report.byGaia}`) + `; ${moved} moved with a star whose Gaia distance replaces Hipparcos's (R4)`;
      }
    }
  }
}
const ours = new Set(["stars/hyg/", "stars/nodist.bin", "names/hyg/", "stars/gaia/"]);
manifest.files = [...manifest.files.filter((f) => !ours.has(f.path)), ...entries];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

console.log(`HYG: ${hygStars.length} stars in ${index.sources.hyg.nodes.length} tiles, ${sum(index.sources.hyg.nodes)} bytes; ${hygUnknown.length} without a distance`);
if (useGaia) console.log(`Gaia: ${JSON.stringify(gaiaReport)}; ${index.sources.gaia!.nodes.length} tiles, ${sum(index.sources.gaia!.nodes)} bytes; GCNS hash ${gcnsHash}`);
