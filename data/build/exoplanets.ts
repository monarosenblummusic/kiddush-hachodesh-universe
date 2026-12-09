/**
 * Builds apps/web/public/data/exoplanets.json (U3 item 6; ARCHITECTURE 9): the known planets of the stars in our
 * catalogue, from the NASA Exoplanet Archive's Planetary Systems Composite table (pinned query, hashed download).
 *
 *   node data/build/exoplanets.ts     (after data/build/catalog.ts; downloads into data/build/.cache)
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeTile } from "../../packages/catalog/src/index.ts";
import { groupHosts, parseExoCsv } from "./exoplanets-lib.ts";
import { parseHygCsv } from "./stars-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "apps", "web", "public", "data");
const CACHE = join(HERE, ".cache");

export const EXO_QUERY =
  "select pl_name,hostname,hip_name,gaia_dr3_id,sy_dist,ra,dec,pl_orbsmax,pl_orbper,pl_orbeccen,pl_orbincl,pl_rade,pl_bmasse,pl_tranmid,disc_year,discoverymethod,sy_pnum from pscomppars order by pl_name";
export const EXO = {
  name: "NASA Exoplanet Archive, Planetary Systems Composite Parameters (pscomppars)",
  version: "downloaded 9 December 2026",
  url: `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=csv&query=${encodeURIComponent(EXO_QUERY)}`,
  sha256: "e5fb496b13db11a7b1cfe4cd2bbae3dda8a81a893d343cdd3b33cc749ee2d0c5",
  licence: "Public; acknowledgement requested by the archive",
  credit:
    "This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.",
};

const sha256 = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
const p = join(CACHE, "pscomppars.csv");
let raw: Uint8Array;
if (existsSync(p)) raw = readFileSync(p);
else {
  const res = await fetch(EXO.url);
  if (!res.ok) throw new Error(`download failed: ${res.status}`);
  raw = new Uint8Array(await res.arrayBuffer());
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(p, raw);
}
const hash = sha256(raw);
if (hash !== EXO.sha256) throw new Error(`archive download hash is ${hash}, expected ${EXO.sha256}. Pin the new download deliberately.`);
const rows = parseExoCsv(new TextDecoder().decode(raw));

const hygByHip = new Map<number, number>();
for (const h of parseHygCsv(readFileSync(join(CACHE, "hygdata_v41.csv"), "utf8"))) if (h.hip !== null && h.id !== 0) hygByHip.set(h.hip, h.id);
const index = JSON.parse(readFileSync(join(OUT, "stars", "index.json"), "utf8")) as { sources: Record<string, { dir: string; nodes: { key: string }[] }> };
const gaiaIds = new Set<string>();
const gaia = index.sources.gaia;
if (gaia)
  for (const n of gaia.nodes) {
    const b = readFileSync(join(OUT, gaia.dir, `${n.key === "" ? "root" : n.key}.bin`));
    const t = decodeTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    for (let i = 0; i < t.count; i++) gaiaIds.add(String(t.id(i)));
  }

const { hosts, report } = groupHosts(rows, hygByHip, gaiaIds);
const json = JSON.stringify({ format: "khu-exoplanets-1", hosts });
writeFileSync(join(OUT, "exoplanets.json"), json);
const manifestPath = join(OUT, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { files: { path: string }[] };
const entry = {
  path: "exoplanets.json",
  description: `Known planets of ${report.matchedHosts} stars in the catalogue (${report.matchedPlanets} of the archive's ${report.planets} planets; hosts matched by Hipparcos number to HYG, ${report.byHip}, or by Gaia DR3 id to the Gaia tiles, ${report.byGaia})`,
  bytes: Buffer.byteLength(json),
  sha256: sha256(json),
  report,
  source: { ...EXO, sha256: hash },
  builtBy: "data/build/exoplanets.ts",
};
manifest.files = [...manifest.files.filter((f) => f.path !== entry.path), entry];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(entry.description, entry.bytes, "bytes; archive hash", hash);
