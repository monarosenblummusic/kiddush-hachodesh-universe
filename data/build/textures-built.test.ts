/**
 * V0 (docs/VISUAL-PLAN.md; ARCHITECTURE 9 and 11): the built surface maps are what the manifest says, every one names
 * its source, licence, credit and honesty class, and the download stays within the plan's budget.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEXTURE_SIZES, type TextureEntry } from "./textures-lib.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
type Entry = TextureEntry & { path: string; bytes: number; sha256: string };
const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: Entry[] };
const tex = manifest.files.filter((f) => f.path.startsWith("textures/"));

describe("surface maps (V0)", () => {
  it("every file on disk is in the manifest and every manifest entry is on disk, with its hash", () => {
    const onDisk = readdirSync(join(DATA, "textures")).sort();
    expect(tex.map((e) => e.path.slice("textures/".length)).sort()).toEqual(onDisk);
    for (const e of tex) {
      const b = readFileSync(join(DATA, e.path));
      expect(b.length, e.path).toBe(e.bytes);
      expect(createHash("sha256").update(b).digest("hex"), e.path).toBe(e.sha256);
    }
  });
  it("names a source, a licence, a credit, a pinned download and an honesty class for every map", () => {
    for (const e of tex) {
      expect(e.source.licence, e.path).toMatch(/public domain|CC BY 4\.0/);
      expect(e.source.credit.length, e.path).toBeGreaterThan(20);
      expect(e.download.sha256, e.path).toMatch(/^[0-9a-f]{64}$/);
      expect(["Real data", "Model", "Illustration"]).toContain(e.tag);
      expect(e.why.length, e.path).toBeGreaterThan(10);
      if (e.source.licence === "CC BY 4.0") expect(e.source.credit, e.path).toMatch(/Resized and converted/);
    }
  });
  it("gives each of the eight planets and the Moon a 1k colour map, and every size is a tier's", () => {
    for (const b of ["Mercury", "Venus", "Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"])
      expect(tex.some((e) => e.body === b && e.kind === "colour" && e.size === 1024), b).toBe(true);
    for (const e of tex.filter((e) => e.kind !== "rings")) {
      expect(TEXTURE_SIZES as readonly number[]).toContain(e.size);
      expect(existsSync(join(DATA, "textures", `${e.map}-${e.size / 1024}k.webp`))).toBe(true);
    }
  });
  it("draws the surfaces made by an artist as Illustration and real mosaics as Real data (VISUAL-PLAN, honesty tag)", () => {
    const tag = (m: string) => new Set(tex.filter((e) => e.map === m).map((e) => e.tag));
    for (const m of ["venus-clouds", "saturn", "uranus", "neptune", "saturn-rings"]) expect([...tag(m)]).toEqual(["Illustration"]);
    for (const m of ["earth-day", "earth-night", "moon", "mars"]) expect([...tag(m)]).toEqual(["Real data"]);
    expect([...tag("jupiter")]).toEqual(["Model"]);
  });
  it("stays within the download budget: 1k maps under 150 KB each, any one map under 2.5 MB, all of them under 12 MB", () => {
    for (const e of tex) {
      if (e.size === 1024) expect(e.bytes, e.path).toBeLessThan(150 * 1024);
      expect(e.bytes, e.path).toBeLessThan(2.5 * 1024 * 1024);
    }
    expect(tex.reduce((a, e) => a + e.bytes, 0)).toBeLessThan(12e6);
  });
  it("stores a mean colour in linear light, between 0 and 1", () => {
    for (const e of tex) for (const c of e.mean) expect(c >= 0 && c <= 1, e.path).toBe(true);
  });
});
