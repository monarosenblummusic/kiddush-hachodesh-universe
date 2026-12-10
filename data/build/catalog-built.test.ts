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
  // Fable's U3 audit, B1: about 650 stars were in both trees. Pinned on the built files.
  describe("no star is in both trees (Fable's U3 audit, B1)", () => {
    type S = { pos: Vec3; absMag: number; r: number; m: number };
    const read = (name: string) => {
      const src = index.sources[name]!;
      const out: S[] = [];
      for (const n of src.nodes) {
        const t = decodeTile(ab(readFileSync(file(src.dir, n.key))));
        for (let i = 0; i < t.count; i++) {
          const pos: Vec3 = [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!];
          out.push({ pos, absMag: t.absMag[i]!, r: vNorm(pos), m: apparentMagnitude(t.absMag[i]!, pos, [0, 0, 0]) });
        }
      }
      return out;
    };
    const hyg = read("hyg");
    const gaia = read("gaia");
    it("no Gaia-only star is brighter than magnitude 6.5 from the Sun (Hipparcos is complete past it)", () => {
      expect(gaia.filter((g) => g.m < 6.5).map((g) => `${g.m.toFixed(2)} at ${g.r.toFixed(2)} pc`)).toEqual([]);
    });
    // Two pairs that Gaia splits into two stars of about the same brightness where HYG has one row for one star:
    // the second Gaia star is real, so it stays. Named by Gaia's distance and magnitude, as the test prints them.
    const REAL_PAIRS: Record<string, string> = {
      "12.485 pc, m 13.65": "Gaia 5600272629670698880, 2″ from Gaia 5600272625752039296 (m 13.52), which HYG 118509 (m 13.38) stands for",
      "18.902 pc, m 12.73": "Gaia 991713927241075840, beside Gaia 991713931537805440 (m 12.63), which HYG 118438 (m 12.44) stands for; HYG's second row there (118439) says m 14.90",
    };
    it("inside 25 parsecs no Gaia star is within 30″, 10% in distance and 0.4 magnitude of an HYG star", () => {
      const lim = (30 * Math.PI) / 648000;
      const near = hyg.filter((h) => h.r < 27.5);
      const pairs = gaia
        .filter((g) => g.r < 25)
        .filter((g) => near.some((h) => Math.abs(g.r - h.r) <= 0.1 * h.r && Math.abs(g.m - h.m) <= 0.4 && angleBetween(g.pos, h.pos) <= lim))
        .map((g) => `${g.r.toFixed(3)} pc, m ${g.m.toFixed(2)}`);
      expect(pairs.filter((p) => !(p in REAL_PAIRS))).toEqual([]);
      expect(pairs.sort()).toEqual(Object.keys(REAL_PAIRS).sort());
    });
    // U4 (Fable's U3 re-audit, R1): the wider net. A grid of unit directions, cells of 0.001 rad (206″).
    const near = (list: S[], lim: number) => {
      const grid = new Map<string, S[]>();
      const key = (s: S, dx = 0, dy = 0, dz = 0) => s.pos.map((v, i) => Math.floor(v / s.r / 1e-3) + [dx, dy, dz][i]!).join(",");
      for (const h of list) grid.set(key(h), [...(grid.get(key(h)) ?? []), h]);
      return (g: S, ok: (h: S) => boolean) => {
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dz = -1; dz <= 1; dz++) for (const h of grid.get(key(g, dx, dy, dz)) ?? []) if (angleBetween(g.pos, h.pos) <= lim && ok(h)) return true;
        return false;
      };
    };
    it("R1: no Gaia star lies within 5″ of an HYG star of the same brightness from the Sun (0.15 magnitude), whatever the distances", () => {
      const lim = (5 * Math.PI) / 648000;
      const has = near(hyg, lim);
      const pairs = gaia.filter((g) => has(g, (h) => Math.abs(g.m - h.m) <= 0.15)).map((g) => `${g.r.toFixed(3)} pc, m ${g.m.toFixed(2)}`);
      expect(pairs.filter((p) => !(p in REAL_PAIRS))).toEqual([]);
    });
    it("R1: inside 25 parsecs no Gaia star lies within 60″, 20% in distance and 0.3 magnitude of an HYG star", () => {
      const lim = (60 * Math.PI) / 648000;
      const has = near(hyg.filter((h) => h.r < 31), lim);
      const pairs = gaia
        .filter((g) => g.r < 25)
        .filter((g) => has(g, (h) => Math.abs(g.r - h.r) <= 0.2 * h.r && Math.abs(g.m - h.m) <= 0.3))
        .map((g) => `${g.r.toFixed(3)} pc, m ${g.m.toFixed(2)}`);
      expect(pairs.filter((p) => !(p in REAL_PAIRS))).toEqual([]);
    });
  });
  it("R4: HYG 82472 (HIP 82724, 3.70 pc by Hipparcos) is not in HYG's tiles; Gaia's star is there at 62.8 pc", () => {
    const ids = new Set<number>();
    for (const n of index.sources.hyg!.nodes) {
      const t = decodeTile(ab(readFileSync(file(index.sources.hyg!.dir, n.key))));
      for (let i = 0; i < t.count; i++) ids.add(Number(t.id(i)));
    }
    expect(ids.has(82472)).toBe(false);
    expect(ids.has(32263)).toBe(true); // Sirius stays
    // HYG's direction for 82472 (ra 16.908863 h, dec −62.399734°), in J2000 ecliptic axes.
    const ra = (16.908863 * 15 * Math.PI) / 180;
    const dec = (-62.399734 * Math.PI) / 180;
    const eq: Vec3 = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
    const e = (23.4392911 * Math.PI) / 180;
    const dir: Vec3 = [eq[0], eq[1] * Math.cos(e) + eq[2] * Math.sin(e), -eq[1] * Math.sin(e) + eq[2] * Math.cos(e)];
    let best = Infinity;
    let dist = 0;
    for (const n of index.sources.gaia!.nodes) {
      const t = decodeTile(ab(readFileSync(file(index.sources.gaia!.dir, n.key))));
      for (let i = 0; i < t.count; i++) {
        const p: Vec3 = [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!];
        const a = angleBetween(p, dir);
        if (a < best) [best, dist] = [a, vNorm(p)];
      }
    }
    expect((best * 648000) / Math.PI).toBeLessThan(60);
    expect(dist).toBeCloseTo(62.8, 0);
  });
  it("R4: the merge report counts the stars kept from Gaia over Hipparcos's distance, and every row is accounted for", () => {
    const m = manifest.files.find((f) => f.path === "stars/gaia/")!.merge!;
    expect(m.keptFromGaiaOverHipparcosDistance).toBeGreaterThan(0);
    expect(m.mergedByHipparcos! + m.mergedByPlace! + m.kept! + m.noMagnitudeLeftOut!).toBe(m.rows);
    const h = manifest.files.find((f) => f.path === "stars/hyg/")!;
    expect(h.count! + m.keptFromGaiaOverHipparcosDistance!).toBe(109400);
  });
  it("R4: a planet host that moved to Gaia's tiles took its planets with it (HD 80606)", () => {
    const exo = JSON.parse(readFileSync(join(DATA, "exoplanets.json"), "utf8")) as { hosts: { star: string; name: string }[] };
    expect(exo.hosts.find((h) => h.name === "HD 80606")!.star.startsWith("gaia:")).toBe(true);
  });
  it("from home a view to 6.5 fetches only Gaia's root tile (Fable's U3 audit, S2: it fetched 57)", () => {
    expect(wanted(index.sources.gaia!.nodes, [0, 0, 0], 6.5)).toEqual([""]);
    for (const n of index.sources.gaia!.nodes) if (n.key !== FAR_KEY) expect(n.sunMag, n.key).toBeGreaterThan(6.5);
  });
  it("names: a tile's names file is there for every HYG tile; Sirius is found by name", () => {
    for (const n of index.sources.hyg!.nodes) expect(existsSync(join(DATA, "names", "hyg", `${n.key === "" ? "root" : n.key}.json`))).toBe(true);
    const proper = JSON.parse(readFileSync(join(DATA, "names", "proper.json"), "utf8")) as [number, string, string][];
    const sirius = proper.find((p) => p[1] === "Sirius")!;
    expect(sirius[0]).toBe(32263);
    const names = JSON.parse(readFileSync(join(DATA, "names", "hyg", `${sirius[2] === "" ? "root" : sirius[2]}.json`), "utf8"));
    expect(names["32263"].hip).toBe(32349);
  });
});
