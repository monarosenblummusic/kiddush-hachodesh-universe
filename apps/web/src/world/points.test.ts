/** V2-DESIGN D2, D3: the Sun's limb, peak and glare (world/points.ts). */
import { describe, expect, it } from "vitest";
import { E0_LUX, bodyPoint, glareProfile, glareRadiusPx, glareShown, limbDarkening, limbDiscMean, pointColour, sunPeak } from "./points.ts";
import { starPoint } from "./sky.ts";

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


describe("D4: far worlds as points", () => {
  const luxOf = (mag: number) => E0_LUX * 10 ** (-0.4 * mag);
  it("a point is drawn as a star of its magnitude", () => {
    const p = bodyPoint(luxOf(2), 5, 0.4);
    const s = starPoint(2, 5);
    expect(p.mag).toBeCloseTo(2, 9);
    expect(p.sizePx).toBeCloseTo(s.sizePx, 9);
    expect(p.alpha).toBeCloseTo(s.alpha, 9);
  });
  it("fades out as its disc reaches 2 px, continuously", () => {
    expect(bodyPoint(luxOf(0), 5, 2).alpha).toBe(0);
    let prev = bodyPoint(luxOf(0), 5, 0.5).alpha;
    for (let px = 0.55; px <= 2; px += 0.05) {
      const a = bodyPoint(luxOf(0), 5, px).alpha;
      expect(prev - a).toBeLessThan(0.05);
      expect(a).toBeLessThanOrEqual(prev + 1e-12);
      prev = a;
    }
  });
  it("boost is 1 up to 12 magnitudes over the limit and 64 from 16.5", () => {
    expect(bodyPoint(luxOf(-6), 6, 0).boost).toBe(1);
    expect(bodyPoint(luxOf(-11), 6, 0).boost).toBe(64);
    expect(bodyPoint(luxOf(-26.7), 2, 0).boost).toBe(64);
  });
  it("Venus at −4.4 is larger and no dimmer than Sirius at −1.46 under one limit", () => {
    const venus = bodyPoint(luxOf(-4.4), 4, 0);
    const sirius = starPoint(-1.46, 4);
    expect(venus.sizePx).toBeGreaterThan(sirius.sizePx);
    expect(venus.alpha).toBeGreaterThanOrEqual(sirius.alpha);
  });
  it("is not drawn without light", () => {
    expect(bodyPoint(0, 6, 0).alpha).toBe(0);
  });
  it("colour: largest channel 1", () => {
    const c = pointColour([0.2, 0.3, 0.6]);
    expect(Math.max(...c)).toBe(1);
    expect(c[2]).toBeGreaterThan(c[0]);
  });
});
