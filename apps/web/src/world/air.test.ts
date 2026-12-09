/** U2-AUDIT S4: the `rim` air glow stays at the limb of a world seen whole, and fades out as the world fills the view. */
import { describe, expect, it } from "vitest";
import { AIR_STEPS, EARTH_SHELL_KM, RIM_FADE, SKY_DAY_CD_M2, SKY_KEY, earthAir, rimFade, skyDisplayScale, spaceDisplayScale } from "./air.ts";

describe("rimFade", () => {
  it("is whole from afar, nothing close up, and never goes back up as you near", () => {
    expect(rimFade(10)).toBe(1);
    expect(rimFade(RIM_FADE.full)).toBe(1);
    expect(rimFade(RIM_FADE.gone)).toBe(0);
    expect(rimFade(1.0001)).toBe(0);
    let last = 0;
    for (let r = 1; r <= 4; r += 0.05) {
      const f = rimFade(r);
      expect(f).toBeGreaterThanOrEqual(last);
      last = f;
    }
  });
  it("is gone by the time the world is 40° or more in radius on the sky (it fills most of a 45° view)", () => {
    expect(Math.asin(1 / RIM_FADE.gone) * (180 / Math.PI)).toBeGreaterThanOrEqual(40);
  });
});

describe("the Earth's air by tier (ARCHITECTURE 5.6, 11; STATUS step 12)", () => {
  it("the low tier keeps the gradient; mid draws scattering coarse, high fine", () => {
    expect(earthAir("low")).toBe("gradient");
    expect(earthAir("mid")).toBe("scattering");
    expect(earthAir("high")).toBe("scattering");
    expect(AIR_STEPS.high).toBeGreaterThan(AIR_STEPS.mid);
  });
  it("the shell from space is the source's 100 km of air", () => {
    expect(EARTH_SHELL_KM).toBe(100);
  });
});

describe("how bright the sky is drawn (a drawing decision: the eye adapts only partly)", () => {
  it("a day sky at its zenith is drawn at SKY_KEY", () => {
    expect(SKY_DAY_CD_M2 * skyDisplayScale(SKY_DAY_CD_M2)).toBeCloseTo(SKY_KEY, 9);
  });
  it("a darker sky is drawn darker, though less so than it is (the eye adapts)", () => {
    let last = Infinity;
    for (const l of [1e4, 1e3, 100, 10, 1, 0.1, 0.01, 1e-3]) {
      const shown = l * skyDisplayScale(l);
      expect(shown).toBeLessThan(last);
      last = shown;
    }
    // Civil twilight's end (a zenith of about 2.6 cd/m², world/scattering.ts) is a deep blue, not black.
    const civil = 2.6 * skyDisplayScale(2.6);
    expect(civil).toBeGreaterThan(0.02);
    expect(civil).toBeLessThan(SKY_KEY / 2);
  });
  it("a night sky is all but black", () => {
    expect(2e-4 * skyDisplayScale(2e-4)).toBeLessThan(0.01);
    expect(1e-6 * skyDisplayScale(1e-6)).toBeLessThan(0.01);
  });
  it("from space the air is drawn on the same scale as the sunlit ground under it", () => {
    // Ground of albedo 0.3 under an overhead Sun: radiance 0.3/π per lux.
    expect((0.3 / Math.PI) * spaceDisplayScale).toBeCloseTo(0.7, 9);
  });
});
