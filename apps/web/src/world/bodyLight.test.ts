/** V1b: reflectance laws, albedos and tints (docs/V1B-DESIGN.md D5 and section 3). */
import { describe, expect, it } from "vitest";
import { COLOUR_MAP } from "../render/surfaces.ts";
import { PLANET_ALBEDO } from "../render/eye.ts";
import { EARTH_HAZE } from "../render/layers/EarthMoonLayer.ts";
import { WHITE } from "../render/exposure.ts";
import {
  EARTH_HAZE_V1B, GEOMETRIC_ALBEDO, albedoLumaTint, albedoTint, fullDiscMean, geometricAlbedo, lawL, lawOf, lunarWeight, reflectance, reflectanceScale,
} from "./bodyLight.ts";
import type { BodyId } from "@khu/ephemeris";

const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/** The law's mean over the disc at full phase, by numbers (μ0 = μ = cos of the angle from the disc's centre). */
function discMeanNumeric(L: number, k: number): number {
  let s = 0;
  let w = 0;
  const n = 4000;
  for (let i = 0; i < n; i++) {
    const r = (i + 0.5) / n;
    const mu = Math.sqrt(1 - r * r);
    s += reflectance(mu, mu, L, k) * r;
    w += r;
  }
  return s / w;
}

describe("reflectance laws", () => {
  it("the disc's mean at full phase is 2/3 for Lambert, 1 for the lunar law, 5/6 for Minnaert k = 0.7", () => {
    for (const [L, k] of [[0, 1], [1, 1], [0, 0.7]] as const) expect(discMeanNumeric(L, k)).toBeCloseTo(fullDiscMean(L, k), 2);
    expect(fullDiscMean(0, 1)).toBeCloseTo(2 / 3, 6);
    expect(fullDiscMean(1, 1)).toBe(1);
  });
  it("the full Moon is flat and a giant at full phase is darker at its limb", () => {
    const L = lawL(lawOf("Moon"), 2);
    const at = (r: number, LL: number, k = 1) => {
      const mu = Math.sqrt(1 - r * r);
      return reflectance(mu, mu, LL, k);
    };
    expect(at(0.95, L) / at(0, L)).toBeGreaterThanOrEqual(0.9);
    expect(at(0.9, lawL(lawOf("Jupiter"), 2)) / at(0, 0)).toBeLessThanOrEqual(0.5);
  });
  it("the lunar weight runs from 1 at full phase towards 0, and the night side sends nothing", () => {
    expect(lunarWeight(0)).toBe(1);
    for (let a = 0; a <= 180; a += 5) {
      expect(lunarWeight(a)).toBeGreaterThanOrEqual(0);
      expect(lunarWeight(a)).toBeLessThanOrEqual(1);
    }
    expect(lunarWeight(150)).toBeLessThan(0.1);
    expect(reflectance(-0.1, 0.5, 1, 1)).toBe(0);
  });
  it("the Earth, Venus and the giants are Lambert; Mars is Minnaert; the Moon and Mercury lunar-Lambert", () => {
    for (const b of ["Earth", "Venus", "Jupiter", "Saturn", "Uranus", "Neptune"] as BodyId[]) expect(lawOf(b)).toEqual({ lunar: false, k: 1 });
    expect(lawOf("Mars").lunar).toBe(false);
    expect(lawOf("Moon").lunar).toBe(true);
    expect(lawOf("Mercury").lunar).toBe(true);
  });
});

describe("albedo", () => {
  it("the planets' geometric albedos are the ones the eye already uses (NSSDC)", () => {
    expect(GEOMETRIC_ALBEDO).toEqual(PLANET_ALBEDO);
  });
  it("every world with a surface map has an albedo, and no reflectance scale passes 1", () => {
    for (const b of Object.keys(COLOUR_MAP) as BodyId[]) {
      expect(geometricAlbedo(b), b).toBeGreaterThan(0);
      expect(reflectanceScale(b), b).toBeLessThanOrEqual(1);
    }
    expect(reflectanceScale("Moon")).toBeCloseTo(0.12, 6);
    expect(reflectanceScale("Jupiter")).toBeCloseTo(0.538 * 1.5, 6);
    expect(reflectanceScale("Venus")).toBe(1);
  });
  it("a map's tint brings its mean to the albedo; Neptune's keeps one hue at that luminance", () => {
    const mean = [0.06, 0.05, 0.04];
    const t = albedoTint(mean, 0.3);
    expect(lum(mean.map((m, i) => m * t[i]!))).toBeCloseTo(0.3, 6);
    const target = [0.33, 0.58, 0.72];
    const n = albedoLumaTint([0.04, 0.11, 0.47], target, 0.66);
    expect(n[1] / n[2]).toBeCloseTo(target[1]! / target[2]!, 6);
    expect(lum(n) * lum([0.04, 0.11, 0.47])).toBeCloseTo(0.66, 6);
  });
});

describe("the Earth on the low tier", () => {
  it("open ocean draws within 10% of its value of 16 December (the haze retuned for the new exposure)", () => {
    const before = lum(EARTH_HAZE) * (2.4 / Math.PI);
    const after = lum(EARTH_HAZE_V1B) * WHITE;
    expect(Math.abs(after / before - 1)).toBeLessThan(0.1);
  });
});
