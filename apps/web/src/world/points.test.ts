/** V2-DESIGN D2, D3: the Sun's limb, peak and glare (world/points.ts). */
import { describe, expect, it } from "vitest";
import { glareProfile, glareRadiusPx, glareShown, limbDarkening, limbDiscMean, sunPeak } from "./points.ts";

describe("the Sun's disc", () => {
  it("limb law: 1 at the centre, 0.3 at the limb, disc mean 0.805", () => {
    expect(limbDarkening(1)).toBeCloseTo(1, 12);
    expect(limbDarkening(0)).toBeCloseTo(0.3, 12);
    expect(Math.abs(limbDiscMean() - 0.805)).toBeLessThan(0.002);
    // The closed form against a numeric mean over the disc.
    let sum = 0;
    let n = 0;
    for (let i = 0; i < 400; i++)
      for (let j = 0; j < 400; j++) {
        const x = ((i + 0.5) / 400) * 2 - 1;
        const y = ((j + 0.5) / 400) * 2 - 1;
        const r2 = x * x + y * y;
        if (r2 > 1) continue;
        sum += limbDarkening(Math.sqrt(1 - r2));
        n++;
      }
    expect(Math.abs(sum / n - limbDiscMean())).toBeLessThan(0.002);
  });
  it("peak: 64 at 2 px, 1.6 at 24 px, falling in between", () => {
    expect(sunPeak(1)).toBeCloseTo(64, 9);
    expect(sunPeak(2)).toBeCloseTo(64, 9);
    expect(sunPeak(24)).toBeCloseTo(1.6, 9);
    expect(sunPeak(500)).toBeCloseTo(1.6, 9);
    let prev = sunPeak(2);
    for (let s = 2.5; s <= 24; s += 0.5) {
      const p = sunPeak(s);
      expect(p).toBeLessThanOrEqual(prev);
      prev = p;
    }
  });
});

describe("the low tier's glare", () => {
  it("reach: 0 at d ≤ 12, 51 px at 20.5, capped at 96", () => {
    expect(glareRadiusPx(12)).toBe(0);
    expect(glareRadiusPx(5)).toBe(0);
    expect(glareRadiusPx(20.5)).toBeCloseTo(51, 9);
    expect(glareRadiusPx(40)).toBe(96);
  });
  it("profile: 1 at the limb, half at 4 px, 0 at the reach", () => {
    expect(glareProfile(0, 51)).toBe(1);
    expect(glareProfile(4, 51)).toBeCloseTo(0.5, 2);
    expect(glareProfile(51, 51)).toBe(0);
  });
  it("is not drawn under 4 px of reach or over a 96 px disc", () => {
    expect(glareShown(3, 10)).toBe(false);
    expect(glareShown(51, 10)).toBe(true);
    expect(glareShown(51, 97)).toBe(false);
  });
});
