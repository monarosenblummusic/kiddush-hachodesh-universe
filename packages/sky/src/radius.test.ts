/**
 * SPEC-SKY 3.7 (added in U3): how big a star is. Vectors in docs/reference/sky-radius-vectors.json.
 * Never change an expected value to make a test pass (CLAUDE.md).
 */
import { describe, expect, it } from "vitest";
import doc from "../../../docs/reference/sky-radius-vectors.json";
import { bolometricCorrection, starLuminosity, starRadius, starRadiusTag, bvToTemperature, T_SUN_K, M_V_SUN } from "./index.ts";

type Vector = { id: string; fn: string; input: Record<string, number>; expected: number | { radius: number; tag: string }; tolerance: number };
const vectors = (doc as unknown as { radius: Vector[] }).radius;

describe("star radius vectors (RAD-01 … 11)", () => {
  it("has 11 vectors", () => expect(vectors.length).toBe(11));
  for (const v of vectors) {
    it(`${v.id} ${v.fn}`, () => {
      if (v.fn === "bolometric_correction") {
        expect(Math.abs(bolometricCorrection(v.input.t_kelvin!) - (v.expected as number))).toBeLessThanOrEqual(v.tolerance + 1e-12);
      } else {
        const e = v.expected as { radius: number; tag: string };
        expect(Math.abs(starRadius(v.input.abs_mag!, v.input.bv!) - e.radius)).toBeLessThanOrEqual(v.tolerance + 1e-12);
        expect(starRadiusTag(v.input.abs_mag!, v.input.bv!)).toBe(e.tag);
      }
    });
  }
});

describe("the rule's own properties", () => {
  it("the Sun's luminosity at the Sun's temperature is exactly 1", () => {
    expect(starLuminosity(M_V_SUN, T_SUN_K)).toBe(1);
  });
  it("a star 5 magnitudes brighter at the same colour is 10 times wider", () => {
    expect(starRadius(-0.17, 0.3) / starRadius(4.83, 0.3)).toBeCloseTo(10, 10);
  });
  it("hotter at the same luminosity means smaller", () => {
    const t1 = bvToTemperature(0.0);
    const t2 = bvToTemperature(1.0);
    expect(t1).toBeGreaterThan(t2);
    // Same M_V: the cooler star has the larger radius.
    expect(starRadius(1, 1.0)).toBeGreaterThan(starRadius(1, 0.0));
  });
  it("radius is finite and positive across the whole clamped colour range", () => {
    for (let bv = -0.5; bv <= 2.1; bv += 0.05) for (const m of [-8, 0, 5, 15]) {
      const r = starRadius(m, bv);
      expect(Number.isFinite(r) && r > 0, `bv ${bv} M ${m}`).toBe(true);
    }
  });
});
