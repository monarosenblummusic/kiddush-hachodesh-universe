/**
 * Builds apps/web/public/data/stars/home.bin and its manifest entry (ARCHITECTURE 9.1, 9.2).
 *
 *   node data/build/home-stars.ts            downloads HYG v4.1 into data/build/.cache (not committed)
 *   node data/build/home-stars.ts <file.csv> uses a copy already on disk
 *
 * The source is pinned by its SHA-256; a different file stops the build.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeHome, parseHygCsv, selectHome, HOME_LIMIT_MAG } from "./stars-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const OUT_DIR = join(ROOT, "apps", "web", "public", "data");
const SOURCE = {
  name: "HYG database",
  version: "4.1",
  url: "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv",
  sha256: "d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd",
  licence: "CC BY-SA 4.0",
  credit: "HYG database by David Nash (astronexus.com), CC BY-SA 4.0. The processed star files are shared under the same licence.",
};

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

async function source(): Promise<Uint8Array> {
  const local = process.argv[2];
  if (local) return readFileSync(local);
  const cache = join(HERE, ".cache", "hygdata_v41.csv");
  if (existsSync(cache)) return readFileSync(cache);
  const res = await fetch(SOURCE.url);
  if (!res.ok) throw new Error(`download failed: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  mkdirSync(dirname(cache), { recursive: true });
  writeFileSync(cache, bytes);
  return bytes;
}

const raw = await source();
const got = sha256(raw);
if (got !== SOURCE.sha256) throw new Error(`HYG file hash is ${got}, expected ${SOURCE.sha256}. Pin the new version deliberately.`);
const home = selectHome(parseHygCsv(new TextDecoder().decode(raw)));
const out = new Uint8Array(encodeHome(home));
mkdirSync(join(OUT_DIR, "stars"), { recursive: true });
writeFileSync(join(OUT_DIR, "stars", "home.bin"), out);

const manifestPath = join(OUT_DIR, "manifest.json");
type Entry = { path: string };
const manifest: { files: Entry[] } = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { files: [] };
const entry = {
  path: "stars/home.bin",
  description: `Stars of magnitude ${HOME_LIMIT_MAG} or brighter seen from the Sun, brightest first (format in data/build/stars-lib.ts)`,
  bytes: out.byteLength,
  sha256: sha256(out),
  count: home.known.length + home.unknown.length,
  unknownDistance: home.unknown.length,
  source: SOURCE,
  builtBy: "data/build/home-stars.ts",
};
manifest.files = [...manifest.files.filter((f) => f.path !== entry.path), entry];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`home.bin: ${entry.count} stars (${entry.unknownDistance} without a distance), ${out.byteLength} bytes`);
