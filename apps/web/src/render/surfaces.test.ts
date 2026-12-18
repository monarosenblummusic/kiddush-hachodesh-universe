/** V1 (docs/VISUAL-PLAN.md; ARCHITECTURE 6.6, 11): which map a body wears, and the colour that keeps its brightness. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLOUR_MAP, FILLED_MOSAICS, MOON_MOSAICS, isLumaMap, lumaTarget, FULL_SIZE_PX, MAP_MIN_PX, MOON_MAP_MIN_PX, NEPTUNE_MEAN, SURFACE_WHY, TIER_MAX, WATER_MAX, lumaTint, lumaTinted, mapTint, meanColour, surfaceTag, wantedSize, type SurfaceIndex } from "./surfaces.ts";

const index = JSON.parse(readFileSync(new URL("../../public/data/surfaces.json", import.meta.url), "utf8")) as SurfaceIndex;
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

describe("surface maps in the app (V1)", () => {
  it("draws no map on a small disc, the 1k map on a middling one, the tier's largest on a big one, never past the source", () => {
    const all = [1024, 2048, 4096];
    expect(wantedSize(MAP_MIN_PX - 0.1, "high", all)).toBeNull();
    expect(wantedSize(MAP_MIN_PX, "high", all)).toBe(1024);
    expect(wantedSize(FULL_SIZE_PX - 1, "high", all)).toBe(1024);
    expect(wantedSize(FULL_SIZE_PX, "low", all)).toBe(1024);
    expect(wantedSize(FULL_SIZE_PX, "mid", all)).toBe(2048);
    expect(wantedSize(FULL_SIZE_PX, "high", all)).toBe(4096);
    expect(wantedSize(500, "high", [1024, 2048])).toBe(2048);
    expect(wantedSize(NaN, "high", all)).toBeNull();
    expect(wantedSize(MOON_MAP_MIN_PX - 1, "high", all, MOON_MAP_MIN_PX)).toBeNull();
    expect(TIER_MAX).toEqual({ low: 1024, mid: 2048, high: 4096 });
  });
  it("has a colour map, a reason and a class for every body it names, from the built index", () => {
    expect(index.format).toBe("khu-surfaces-1");
    for (const [body, map] of Object.entries(COLOUR_MAP)) {
      const m = index.maps[map]!;
      expect(m.body, map).toBe(body);
      expect(m.kind).toBe("colour");
      expect(SURFACE_WHY[map], map).toBeTruthy();
    }
    expect(surfaceTag(index.maps["moon"]!.tag)).toBe("real");
    expect(surfaceTag(index.maps["jupiter"]!.tag)).toBe("model");
    expect(surfaceTag(index.maps["neptune"]!.tag)).toBe("illustration");
    expect(index.maps["earth-water"]!.shown).toBe(false);
  });
  it("keeps a body's brightness: the map's mean times its tint has the plain colour's luminance, with the map's own hue", () => {
    const plain = [0.3, 0.2, 0.1];
    for (const map of ["mars", "jupiter", "moon", "earth-day"]) {
      const mean = index.maps[map]!.mean;
      const c = meanColour(map, mean, plain);
      expect(lum([c.r, c.g, c.b])).toBeCloseTo(lum(plain), 9);
      expect(c.r / c.g).toBeCloseTo(mean[0]! / mean[1]!, 9);
    }
  });
  it("turns Neptune to the pale green-blue of the 2024 reprocessing (V-A5), at its old brightness", () => {
    const mean = index.maps["neptune"]!.mean;
    const c = meanColour("neptune", mean, [0.1, 0.2, 0.8]);
    expect(lum([c.r, c.g, c.b])).toBeCloseTo(lum([0.1, 0.2, 0.8]), 9);
    expect(c.g / c.b).toBeCloseTo(NEPTUNE_MEAN[1] / NEPTUNE_MEAN[2], 9);
    // The map as published is deep blue; drawn, green is most of blue.
    expect(mean[1]! / mean[2]!).toBeLessThan(0.3);
    expect(c.g / c.b).toBeGreaterThan(0.75);
    const t = mapTint("neptune", mean, [0.1, 0.2, 0.8]);
    expect(t[0]).not.toBeCloseTo(t[2], 3);
  });
});

describe("surface reasons are written in both languages (V1)", () => {
  it("every reason a surface item can carry has an English and a Hebrew line that names the worlds", () => {
    const dir = new URL("../ui/locales/", import.meta.url);
    const keys = [...new Set([...Object.values(SURFACE_WHY), "surfaceArtist", "airHaze"])];
    for (const lang of ["en", "he"]) {
      const why = JSON.parse(readFileSync(new URL(`${lang}.json`, dir), "utf8")).hud.why as Record<string, string>;
      for (const k of keys) expect(why[k], `${lang} ${k}`).toMatch(/\{\{names\}\}/);
    }
  });
});

describe("V1A-AUDIT: Neptune in one hue, the water mask at 2k", () => {
  const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  it("a dark purple band and a bright green one come out the same hue as NEPTUNE_MEAN", () => {
    const mean = [0.04, 0.11, 0.47];
    const tint = lumaTint(mean, NEPTUNE_MEAN, [0.1, 0.2, 0.5]);
    for (const texel of [[0.1, 0.09, 0.18], [0.19, 0.46, 0.43], mean]) {
      const c = lumaTinted(texel, tint);
      expect(c[0] / c[2]).toBeCloseTo(NEPTUNE_MEAN[0] / NEPTUNE_MEAN[2], 10);
      expect(c[1] / c[2]).toBeCloseTo(NEPTUNE_MEAN[1] / NEPTUNE_MEAN[2], 10);
    }
    // A texel at the map's mean luminance is drawn at the plain colour's luminance.
    expect(lum(lumaTinted(mean, tint))).toBeCloseTo(lum([0.1, 0.2, 0.5]), 10);
  });
  it("the water mask never loads above 2k, whatever the tier", () => {
    expect(WATER_MAX).toBe(2048);
    expect(wantedSize(400, "high", [1024, 2048, 4096], 8, WATER_MAX)).toBe(2048);
    expect(wantedSize(400, "high", [1024, 2048, 4096])).toBe(4096);
  });
});

describe("V3 D4: maps on thirteen moons", () => {
  const MOONS = ["Io", "Europa", "Ganymede", "Callisto", "Enceladus", "Tethys", "Dione", "Rhea", "Iapetus", "Phobos", "Triton", "Pluto", "Charon"] as const;
  it("gives each of the thirteen a grey mosaic at 1k, tagged Model, with its own honesty sentence; Titan keeps its haze", () => {
    for (const b of MOONS) {
      const id = COLOUR_MAP[b]!;
      expect(MOON_MOSAICS.has(id), b).toBe(true);
      const m = index.maps[id]!;
      expect(m.body, b).toBe(b);
      expect(m.sizes, b).toEqual([1024]);
      expect(m.tag, b).toBe("Model");
      expect(m.mean[0]).toBeCloseTo(m.mean[1]!, 2);
      expect(m.mean[2]).toBeCloseTo(m.mean[1]!, 2);
      expect(SURFACE_WHY[id], b).toBe(id === "phobos" ? "surfaceMosaicPhobos" : id === "iapetus" ? "surfaceMosaicIapetus" : FILLED_MOSAICS.has(id) ? "surfaceMosaicFilled" : "surfaceMosaicTint");
      expect(isLumaMap(id), b).toBe(true);
    }
    expect(COLOUR_MAP.Titan).toBeUndefined();
    expect([...FILLED_MOSAICS].sort()).toEqual(["callisto", "charon", "europa", "ganymede", "pluto", "triton"]);
    expect(isLumaMap("moon")).toBe(false);
    expect(isLumaMap("neptune")).toBe(true);
  });
  it("draws a grey map in the moon's plain colour: every texel takes that hue, and the mean texel the plain colour's luminance", () => {
    const plain = [0.62, 0.5, 0.33];
    const target = lumaTarget("io", plain);
    expect(target).toEqual(plain);
    expect(lumaTarget("neptune", plain)).toBe(NEPTUNE_MEAN);
    const mean = [0.15, 0.15, 0.15];
    const tint = lumaTint(mean, target, plain);
    for (const g of [0.02, 0.15, 0.6]) {
      const c = lumaTinted([g, g, g], tint);
      expect(c[0] / c[2]).toBeCloseTo(plain[0]! / plain[2]!, 10);
      expect(c[1] / c[2]).toBeCloseTo(plain[1]! / plain[2]!, 10);
    }
    expect(lum(lumaTinted(mean, tint))).toBeCloseTo(lum(plain), 10);
    // Without the luma shader (no V1b exposure), the per-channel tint lands the mean on the plain colour too.
    const t = mapTint("io", mean, plain);
    for (let c = 0; c < 3; c++) expect(mean[c]! * t[c]!).toBeCloseTo(plain[c]!, 10);
  });
});
