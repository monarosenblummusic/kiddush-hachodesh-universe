/**
 * The built catalogue in apps/web/public/data (U3 item 2): every tile listed is there with its hash, the trees
 * hold what the manifest says, the licences are recorded, and the stars the vectors name came through unchanged.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FAR_KEY, decodeTile, wanted, type IndexNode } from "../../packages/catalog/src/index.ts";
import { REF_STARS } from "../../packages/sky/src/stars.fixture.ts";
import { apparentMagnitude, starStateFromRow, vNorm, angleBetween, type Vec3 } from "../../packages/sky/src/index.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
type Node = IndexNode & { bytes: number; sha256: string };
const index = JSON.parse(readFileSync(join(DATA, "stars", "index.json"), "utf8")) as {
  capacity: number;
  sources: Record<string, { dir: string; code: number; nonCommercial?: boolean; nodes: Node[] }>;
};
const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: { path: string; count?: number; source: { licence: string; credit: string; sha256: string }; merge?: Record<string, number> }[] };
const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const file = (dir: string, key: string) => join(DATA, dir, `${key === "" ? "root" : key}.bin`);

describe("the built star catalogue", () => {
  for (const [name, src] of Object.entries(index.sources)) {
    it(`${name}: every tile listed is on disk with its size and hash, and the counts add up to the manifest's`, () => {
      let total = 0;
      for (const n of src.nodes) {
        const b = readFileSync(file(src.dir, n.key));
        expect(b.byteLength).toBe(n.bytes);
        expect(createHash("sha256").update(b).digest("hex")).toBe(n.sha256);
        total += n.count;
      }
      const entry = manifest.files.find((f) => f.path === `${src.dir}/`)!;
      expect(entry.count).toBe(total);
    });
  }
  it("HYG and Gaia are in separate files, Gaia marked non-commercial and credited ESA/Gaia/DPAC (decision U3-A1)", () => {
    expect(index.sources.hyg!.dir).not.toBe(index.sources.gaia!.dir);
    expect(index.sources.gaia!.nonCommercial).toBe(true);
    const g = manifest.files.find((f) => f.path === "stars/gaia/")!;
    expect(g.source.credit).toContain("ESA/Gaia/DPAC");
    expect(g.source.licence).toContain("CC BY-NC 3.0 IGO");
    expect(manifest.files.find((f) => f.path === "stars/hyg/")!.source.licence).toBe("CC BY-SA 4.0");
  });
  it("the merge is reported: matched by Hipparcos number and by place, and the rest kept", () => {
    const m = manifest.files.find((f) => f.path === "stars/gaia/")!.merge!;
    expect(m.rows).toBe(331312);
    expect(m.mergedByHipparcos! + m.mergedByPlace! + m.kept! + m.noMagnitudeLeftOut!).toBe(m.rows);
    expect(m.noMagnitudeLeftOut).toBe(431);
    expect(m.mergedByHipparcos).toBeGreaterThan(10000);
  });
  // HYG's own x, y, z for Rigil Kentaurus differ from its ra and dec by about 1′ (3 × 10⁻⁴ rad); the tiles use x, y, z
  // as home.bin does, so the direction is matched to 1 milliradian and absolute magnitude and distance closely.
  it("the stars the vectors name came through unchanged (HYG v4.1 rows of sky_ref.py)", () => {
    const want = ["Polaris", "Betelgeuse", "Sirius", "Dubhe", "Alkaid", "Thuban", "Arcturus", "Rigil Kentaurus", "Vega"];
    const found = new Map<string, boolean>();
    const hyg = index.sources.hyg!;
    for (const n of hyg.nodes) {
      const t = decodeTile(ab(readFileSync(file(hyg.dir, n.key))));
      for (let i = 0; i < t.count; i++) {
        const p: Vec3 = [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!];
        for (const w of want) {
          const r = REF_STARS[w]!;
          const ref = starStateFromRow(r).r0;
          if (Math.abs(t.absMag[i]! - r.absmag) < 1e-4 && angleBetween(p, ref) < 1e-3 && Math.abs(vNorm(p) - r.dist_pc) < 1e-3 * r.dist_pc) found.set(w, true);
        }
      }
    }
    for (const w of want) expect(found.get(w), w).toBe(true);
  });
  for (const [obs, label] of [[[0, 0, 0], "the Sun"], [[-0.495, -0.84, -0.897], "Alpha Centauri"], [[60, -20, 35], "60 parsecs out"]] as [Vec3, string][]) {
    it(`from ${label} to magnitude 6.5 the wanted tiles hold every star a brute-force search of all tiles finds`, () => {
      for (const src of Object.values(index.sources)) {
        const keys = new Set(wanted(src.nodes, obs, 6.5));
        expect(keys.has(FAR_KEY) || !src.nodes.some((n) => n.key === FAR_KEY)).toBe(true);
        let brute = 0;
        let got = 0;
        for (const n of src.nodes) {
          const t = decodeTile(ab(readFileSync(file(src.dir, n.key))));
          for (let i = 0; i < t.count; i++) {
            if (apparentMagnitude(t.absMag[i]!, [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!], obs) > 6.5) continue;
            brute++;
            if (keys.has(n.key)) got++;
          }
        }
        expect(got).toBe(brute);
        // From the Sun, HYG gives 8,665 (home.bin's 8,714 known-distance stars use HYG's own apparent magnitude;
        // 49 of them sit at 6.5 within HYG's rounding of absmag and distance).
        if (label === "the Sun" && src.code === 1) expect(brute).toBe(8665);
      }
    });
  }
  it("names: a tile's names file is there for every HYG tile; Sirius is found by name", () => {
    for (const n of index.sources.hyg!.nodes) expect(existsSync(join(DATA, "names", "hyg", `${n.key === "" ? "root" : n.key}.json`))).toBe(true);
    const proper = JSON.parse(readFileSync(join(DATA, "names", "proper.json"), "utf8")) as [number, string, string][];
    const sirius = proper.find((p) => p[1] === "Sirius")!;
    expect(sirius[0]).toBe(32263);
    const names = JSON.parse(readFileSync(join(DATA, "names", "hyg", `${sirius[2] === "" ? "root" : sirius[2]}.json`), "utf8"));
    expect(names["32263"].hip).toBe(32349);
  });
});
