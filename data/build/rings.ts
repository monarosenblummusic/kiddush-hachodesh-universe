/**
 * V3 (docs/V3-DESIGN.md D1): writes Saturn's ring profile for the app, from the strip data/build/textures.ts built.
 *   apps/web/public/data/textures/saturn-rings-colour.png   colour per sample, sRGB, 4096 × 1
 *   apps/web/public/data/textures/saturn-rings-tau.png      normal optical depth per sample, 8-bit, √-encoded (rings-lib)
 * and their rows in the manifest. Run: node data/build/rings.ts (after textures.ts, which leaves these rows alone).
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { PROFILE_IN_KM, PROFILE_OUT_KM, PROFILE_SAMPLES, RING_GAPS, RING_REGIONS, buildColour, buildTau, encodeTau } from "./rings-lib.ts";
import { meanLinear } from "./textures-lib.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
const STRIP = join(DATA, "textures", "saturn-rings.png");
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: Record<string, unknown>[] };
const stripRow = manifest.files.find((f) => f.path === "textures/saturn-rings.png")!;
const stripBytes = readFileSync(STRIP);
if (sha(stripBytes) !== stripRow.sha256) throw new Error("saturn-rings.png differs from its manifest row: run data/build/textures.ts first");

const px = await sharp(stripBytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const n = px.info.width;
const alpha = new Float64Array(n);
const rgb = new Uint8Array(n * 3);
for (let i = 0; i < n; i++) {
  alpha[i] = px.data[i * 4 + 3]! / 255;
  for (let c = 0; c < 3; c++) rgb[i * 3 + c] = px.data[i * 4 + c]!;
}

const tau = buildTau(alpha);
const tauBytes = Uint8Array.from(tau, encodeTau);
const colour = buildColour(rgb, alpha);
const tauPng = await sharp(Buffer.from(tauBytes), { raw: { width: PROFILE_SAMPLES, height: 1, channels: 1 } }).png({ compressionLevel: 9 }).toBuffer();
const colourPng = await sharp(Buffer.from(colour), { raw: { width: PROFILE_SAMPLES, height: 1, channels: 3 } }).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(DATA, "textures", "saturn-rings-tau.png"), tauPng);
writeFileSync(join(DATA, "textures", "saturn-rings-colour.png"), colourPng);

const span = `${PROFILE_SAMPLES} samples from ${PROFILE_IN_KM.toLocaleString("en")} km (the C ring's inner edge) to ${PROFILE_OUT_KM.toLocaleString("en")} km (the A ring's outer edge)`;
const common = {
  builtBy: "data/build/rings.ts", body: "Saturn", kind: "rings", size: PROFILE_SAMPLES, tag: "Illustration", shown: true, centreLonE: 0, eastRight: true,
  lonNote: "A radial strip, inner edge on the left",
  page: stripRow.page, source: stripRow.source, download: stripRow.download,
};
const rows = [
  {
    path: "textures/saturn-rings-colour.png", bytes: colourPng.length, sha256: sha(colourPng), ...common, map: "saturn-rings-colour",
    description: `Saturn's rings' colour, ${span}, from saturn-rings.png placed by its fitted radii.`,
    why: "Colour drawn by the map's author",
    mean: meanLinear(colour, PROFILE_SAMPLES, 1, 3), encoding: "sRGB",
  },
  {
    path: "textures/saturn-rings-tau.png", bytes: tauPng.length, sha256: sha(tauPng), ...common, map: "saturn-rings-tau",
    description: `Saturn's rings' normal optical depth, ${span}, stored as round(255 √(τ / 8)). Each ring's mean: ${RING_REGIONS.map((g) => `${g.name} ${g.tau} (${g.source})`).join("; ")}. Gaps empty: ${RING_GAPS.map((g) => g.name).join(", ")}. Structure within each ring from the map author's transparency.`,
    why: "Each ring's mean optical depth from published values; the fine structure is the map author's",
    mean: [0, 0, 0], encoding: "linear",
  },
];
manifest.files = [...manifest.files.filter((f) => f.builtBy !== "data/build/rings.ts"), ...rows];
writeFileSync(join(DATA, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
for (const r of rows) console.log(r.path, r.bytes, "bytes");
