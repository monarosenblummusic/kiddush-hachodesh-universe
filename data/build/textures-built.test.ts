/**
 * V0 (docs/VISUAL-PLAN.md; ARCHITECTURE 9 and 11): the built surface maps are what the manifest says, every one names
 * its source, licence, credit and honesty class, and the download stays within the plan's budget.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { TEXTURE_SIZES, lumQuantileLinear, meanLinear, toLinear, type TextureEntry } from "./textures-lib.ts";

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
      if (e.source.licence === "CC BY 4.0") expect(e.source.credit, e.path).toMatch(/creativecommons\.org\/licenses\/by\/4\.0.*Resized, converted/);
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

/** Linear RGB of a 1k map, and a probe averaging 5 × 5 pixels round a latitude and an east longitude. */
async function map1k(m: string) {
  const e = tex.find((x) => x.map === m && x.size === 1024)!;
  const r = await sharp(join(DATA, e.path)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { e, ...r };
}
type Px = Awaited<ReturnType<typeof map1k>>;
function at(p: Px, latDeg: number, lonEDeg: number): [number, number, number] {
  const { width: w, height: h, channels: ch } = p.info;
  const dir = p.e.eastRight ? 1 : -1;
  const cx = Math.round((0.5 + (dir * (lonEDeg - p.e.centreLonE)) / 360) * w);
  const cy = Math.round((0.5 - latDeg / 180) * h);
  const s = [0, 0, 0];
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const i = (((cy + dy + h) % h) * w + ((cx + dx + w) % w)) * ch;
      for (let c = 0; c < 3; c++) s[c]! += toLinear(p.data[i + c]! / 255) / 25;
    }
  return s as [number, number, number];
}
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

describe("surface maps: means and places (V0-AUDIT S2, S7)", () => {
  it("each map's mean is the mean of its largest file, and every size of a map holds the same light (reduced in linear light)", async () => {
    for (const m of new Set(tex.filter((e) => e.kind !== "rings").map((e) => e.map))) {
      const sizes = tex.filter((e) => e.map === m).sort((a, b) => a.size - b.size);
      const means: number[] = [];
      for (const e of sizes) {
        const r = await sharp(join(DATA, e.path)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const mean = meanLinear(r.data, r.info.width, r.info.height, r.info.channels);
        means.push(lum(mean));
        expect(e.mean, e.path).toEqual(sizes[sizes.length - 1]!.mean);
        if (e === sizes[sizes.length - 1]) for (let c = 0; c < 3; c++) expect(mean[c]!, e.path).toBeCloseTo(e.mean[c]!, 9);
      }
      // The night lights are sparse bright points, where lossy compression costs a few per cent; everything else agrees to 1.5%.
      const tol = m === "earth-night" ? 0.06 : 0.015;
      for (const x of means) expect(Math.abs(x / means[means.length - 1]! - 1), m).toBeLessThan(tol);
    }
  }, 60_000);
  it("puts known places where the manifest's longitude convention says (Earth, Moon, Mars, Jupiter)", async () => {
    const water = await map1k("earth-water");
    expect(lum(at(water, 0, -150)), "Pacific is water").toBeGreaterThan(0.8);
    expect(lum(at(water, 22, 10)), "Sahara is land").toBeLessThan(0.05);
    const day = await map1k("earth-day");
    const sahara = at(day, 22, 10), pacific = at(day, 0, -150);
    expect(sahara[0]).toBeGreaterThan(sahara[2]);
    expect(pacific[2]).toBeGreaterThan(pacific[0]);
    const mars = await map1k("mars");
    expect(lum(at(mars, 10, 70)), "Syrtis Major is darker than Hellas").toBeLessThan(lum(at(mars, -42, 70)));
    const moon = await map1k("moon");
    expect(lum(at(moon, 35, -20)), "Mare Imbrium is darker than the highlands round Tycho").toBeLessThan(lum(at(moon, -43, -11)) * 0.8);
    const jup = await map1k("jupiter");
    const red = (c: readonly number[]) => c[0]! / (c[2]! + 1e-6);
    expect(red(at(jup, -22, -50)), "the Great Red Spot near 50° W").toBeGreaterThan(red(at(jup, -22, 130)) * 1.2);
  }, 30_000);
});

describe("surface index for the app (V1)", () => {
  it("data/surfaces.json lists every shown or model map in the manifest, with the same tag, why, mean and sizes", () => {
    const idx = JSON.parse(readFileSync(join(DATA, "surfaces.json"), "utf8")) as {
      format: string;
      maps: Record<string, { body: string; kind: string; sizes: number[]; tag: string; why: string; mean: number[]; shown: boolean }>;
    };
    expect(idx.format).toBe("khu-surfaces-1");
    const rows = tex.filter((e) => e.kind !== "rings");
    const names = [...new Set(rows.map((e) => e.map))].sort();
    expect(Object.keys(idx.maps).sort()).toEqual(names);
    for (const name of names) {
      const mine = rows.filter((e) => e.map === name);
      const m = idx.maps[name]!;
      expect(m.sizes, name).toEqual([...new Set(mine.map((e) => e.size))].sort((a, b) => a - b));
      expect(m.tag, name).toBe(mine[0]!.tag);
      expect(m.why, name).toBe(mine[0]!.why);
      expect(m.body, name).toBe(mine[0]!.body);
      expect(m.shown, name).toBe(mine[0]!.shown);
      expect(m.mean, name).toEqual(mine[0]!.mean);
    }
  });
});

describe("the longitude convention the app assumes (V1A-AUDIT S6)", () => {
  it("every map is centred on longitude 0 with east to the right, as SphereGeometry's u = 0.5 at +X expects", () => {
    for (const e of tex.filter((f) => f.kind !== "rings")) {
      expect(e.centreLonE, e.path).toBe(0);
      expect(e.eastRight, e.path).toBe(true);
    }
  });
});

describe("each map's 99th-percentile luminance (V1B-AUDIT B2)", () => {
  it("data/surfaces.json's p99 is the largest built size's own, as the mean is", async () => {
    const idx = JSON.parse(readFileSync(join(DATA, "surfaces.json"), "utf8")) as { maps: Record<string, { sizes: number[]; p99: number }> };
    for (const [name, m] of Object.entries(idx.maps)) {
      const big = Math.max(...m.sizes);
      const r = await sharp(join(DATA, "textures", `${name}-${big / 1024}k.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      expect(m.p99, name).toBe(lumQuantileLinear(r.data, r.info.width, r.info.height, r.info.channels, 0.99));
    }
  }, 120_000);
});

describe("V3 D4: the thirteen moon maps", () => {
  const FILLED = ["europa", "ganymede", "callisto", "triton", "pluto", "charon"];
  it("leaves no black ground: unseen ground is filled with the mean of the seen", async () => {
    // Pluto's source stretch writes the darkest of Cthulhu at 1 to 15 of 255, real data: about 2% of its map.
    for (const m of FILLED) {
      const { data, info } = await map1k(m);
      let black = 0;
      for (let i = 0; i < data.length; i += info.channels) if (data[i]! < 4) black++;
      expect(black / (info.width * info.height), m).toBeLessThan(0.025);
    }
    // Pluto's and Charon's south was in polar night at the 2015 flyby (a third of Pluto's source is no data): flat, at the mean.
    for (const m of ["pluto", "charon"]) {
      const p = await map1k(m);
      const v = [-150, -90, -30, 30, 90, 150].map((lon) => lum(at(p, -75, lon)));
      expect(Math.max(...v) - Math.min(...v), m).toBeLessThan(0.01);
      for (const x of v) expect(Math.abs(x / lum(p.e.mean) - 1), m).toBeLessThan(0.1);
    }
  });
  it("puts Triton's seen hemisphere north in the app's frame, whose pole is Triton's retrograde orbit's (IAU south)", async () => {
    const p = await map1k("triton");
    // Voyager 2 saw the summer (IAU south) hemisphere; turned over, it lies north. The filled half is flat.
    const spread = (lat: number) => {
      const v = [-150, -90, -30, 30, 90, 150].map((lon) => lum(at(p, lat, lon)));
      return Math.max(...v) - Math.min(...v);
    };
    expect(spread(-60)).toBeLessThan(0.01);
    expect(spread(30)).toBeGreaterThan(0.03);
  });
});
