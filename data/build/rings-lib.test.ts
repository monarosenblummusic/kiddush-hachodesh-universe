/** V3 D1: Saturn's ring profile (docs/V3-DESIGN.md), the functions and the built files. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import {
  PROFILE_IN_KM, PROFILE_OUT_KM, PROFILE_SAMPLES, RING_GAPS, RING_REGIONS, TAU_MAX,
  buildTau, decodeTau, encodeTau, inGap, profileRadiusKm, regionAt, stripIndex, stripRadiusKm, tauFromAlpha,
} from "./rings-lib.ts";

const TEX = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data", "textures");
const strip = async () => {
  const r = await sharp(readFileSync(join(TEX, "saturn-rings.png"))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return Float64Array.from({ length: r.info.width }, (_, i) => r.data[i * 4 + 3]! / 255);
};
const builtTau = async () => {
  const r = await sharp(readFileSync(join(TEX, "saturn-rings-tau.png"))).raw().toBuffer({ resolveWithObject: true });
  expect(r.info.width).toBe(PROFILE_SAMPLES);
  return Float64Array.from({ length: PROFILE_SAMPLES }, (_, i) => decodeTau(r.data[i * r.info.channels]!));
};

describe("the profile's regions and gaps", () => {
  it("covers the C ring's inner edge to the A ring's outer edge with no hole or overlap", () => {
    expect(RING_REGIONS[0]!.innerKm).toBe(PROFILE_IN_KM);
    expect(RING_REGIONS[RING_REGIONS.length - 1]!.outerKm).toBe(PROFILE_OUT_KM);
    for (let i = 1; i < RING_REGIONS.length; i++) expect(RING_REGIONS[i]!.innerKm).toBe(RING_REGIONS[i - 1]!.outerKm);
    for (let i = 0; i < PROFILE_SAMPLES; i++) expect(regionAt(profileRadiusKm(i))).toBeDefined();
  });
  it("draws each named gap empty, and every gap is at least a sample wide in the file", async () => {
    const tau = await builtTau();
    const step = (PROFILE_OUT_KM - PROFILE_IN_KM) / PROFILE_SAMPLES;
    for (const g of RING_GAPS) {
      expect(g.widthKm, g.name).toBeGreaterThan(2 * step);
      const i = Math.floor(((g.centreKm - PROFILE_IN_KM) / (PROFILE_OUT_KM - PROFILE_IN_KM)) * PROFILE_SAMPLES);
      expect(inGap(profileRadiusKm(i)), g.name).toBe(true);
      expect(tau[i], g.name).toBe(0);
    }
  });
});

describe("the strip's radii (fitted, V3-DESIGN D1)", () => {
  it("puts the strip's Encke and Keeler dips and its first light where NSSDC puts the gaps and the C ring's edge, within two or three samples", async () => {
    const a = await strip();
    const min = (lo: number, hi: number) => {
      let j = lo;
      for (let i = lo; i <= hi; i++) if (a[i]! < a[j]!) j = i;
      return j;
    };
    const step = stripRadiusKm(1) - stripRadiusKm(0);
    const encke = min(Math.round(stripIndex(133_000)), Math.round(stripIndex(134_200)));
    expect(Math.abs(stripRadiusKm(encke) - 133_589)).toBeLessThan(2 * step + 162);
    const keeler = min(Math.round(stripIndex(136_300)), Math.round(stripIndex(136_700)));
    expect(Math.abs(stripRadiusKm(keeler) - 136_505)).toBeLessThan(2 * step + 18);
    const first = a.findIndex((x) => x > 20 / 255);
    // The first light is a soft edge (alpha rises over a few samples): three samples.
    expect(Math.abs(stripRadiusKm(first) - 74_658)).toBeLessThan(3 * step);
  });
});

describe("optical depth", () => {
  it("reads a face-on transparency as τ, and stores τ to within 5 % from 0.05 up", () => {
    expect(tauFromAlpha(0)).toBe(0);
    expect(tauFromAlpha(1 - Math.exp(-0.7))).toBeCloseTo(0.7, 12);
    for (const t of [0.05, 0.1, 0.6, 2.5, 5]) expect(Math.abs(decodeTau(encodeTau(t)) / t - 1), String(t)).toBeLessThan(0.05);
    expect(decodeTau(encodeTau(99))).toBe(TAU_MAX);
  });
  it("gives each ring its chosen mean, gaps left out, in the function and in the built file", async () => {
    const fromFn = buildTau(await strip());
    const fromFile = await builtTau();
    for (const g of RING_REGIONS) {
      for (const [name, tau, tol] of [["fn", fromFn, 1e-9], ["file", fromFile, 0.04]] as const) {
        let s = 0;
        let n = 0;
        for (let i = 0; i < PROFILE_SAMPLES; i++) {
          const r = profileRadiusKm(i);
          if (regionAt(r) === g && !inGap(r)) { s += tau[i]!; n++; }
        }
        expect(Math.abs(s / n / g.tau - 1), `${g.name} ${name}`).toBeLessThan(tol);
      }
    }
  });
  it("keeps the B ring the most opaque and the C ring and Cassini Division nearly clear", async () => {
    const tau = await builtTau();
    const mean = (lo: number, hi: number) => {
      const xs = [...tau].filter((_, i) => profileRadiusKm(i) >= lo && profileRadiusKm(i) < hi);
      return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    expect(mean(95_000, 115_000)).toBeGreaterThan(1.5);
    expect(mean(80_000, 90_000)).toBeLessThan(0.2);
    expect(mean(118_000, 122_000)).toBeLessThan(0.2);
  });
});

describe("the app reads the profile with the same numbers (apps/web/src/render/rings.ts)", () => {
  const app = readFileSync(join(import.meta.dirname, "..", "..", "apps", "web", "src", "render", "rings.ts"), "utf8");
  const num = (name: string) => Number(new RegExp(`export const ${name} = ([0-9_.]+);`).exec(app)![1]!.replace(/_/g, ""));
  it("same span and encoding", () => {
    expect(num("RING_PROFILE_IN_KM")).toBe(PROFILE_IN_KM);
    expect(num("RING_PROFILE_OUT_KM")).toBe(PROFILE_OUT_KM);
    expect(num("RING_TAU_MAX")).toBe(TAU_MAX);
  });
  it("RING_STRIP_B_LUM is the colour file's B ring mean luminance (linear), and RING_OLD_B_LUM the old #d9c9a8's", async () => {
    const r = await sharp(readFileSync(join(TEX, "saturn-rings-colour.png"))).raw().toBuffer({ resolveWithObject: true });
    const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lum = (c: number[]) => 0.2126 * lin(c[0]!) + 0.7152 * lin(c[1]!) + 0.0722 * lin(c[2]!);
    let s = 0;
    let n = 0;
    for (let i = 0; i < PROFILE_SAMPLES; i++) {
      const rk = profileRadiusKm(i);
      if (rk < 92_000 || rk >= 117_580) continue;
      const k = i * r.info.channels;
      s += lum([r.data[k]!, r.data[k + 1]!, r.data[k + 2]!]);
      n++;
    }
    expect(num("RING_STRIP_B_LUM")).toBeCloseTo(s / n, 4);
    expect(num("RING_OLD_B_LUM")).toBeCloseTo(lum([0xd9, 0xc9, 0xa8]), 4);
  });
  it("V3A-AUDIT N3: a gap empties only its own region (the Huygens Gap stops at the B ring's edge)", async () => {
    const { inGap } = await import("./rings-lib.ts");
    expect(inGap(117_550)).toBe(false);
    expect(inGap(117_600)).toBe(true);
    expect(inGap(133_589)).toBe(true);
  });
});
