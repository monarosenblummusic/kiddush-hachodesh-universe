/** U2-AUDIT S4: the `rim` air glow stays at the limb of a world seen whole, and fades out as the world fills the view. */
import { describe, expect, it } from "vitest";
import { AIR_STEPS, EARTH_SHELL_KM, MOON_CD_M2, RIM_FADE, SKY_DAY_CD_M2, SKY_KEY, SKY_MAX, SUN_CD_M2, earthAir, groundDisplayScale, rimFade, skyDisplayScale, skyGlowDirs, spaceDisplayScale, sunDisplay } from "./air.ts";
import { SCATTERING, horizonTint } from "./scattering.ts";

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

describe("U2-SCATTERING-AUDIT B1: the sky, the Moon and the Sun on one drawing scale", () => {
  const DEG = Math.PI / 180;
  const enu = (alt: number, az: number) => ({ x: Math.cos(alt * DEG) * Math.sin(az * DEG), y: Math.cos(alt * DEG) * Math.cos(az * DEG), z: Math.sin(alt * DEG) });
  const Y = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  const scaleFor = (sun: ReturnType<typeof enu>) => {
    const zen = Y(SCATTERING.skyLuminance(enu(90, 0), sun, 2));
    const glow = Math.max(...skyGlowDirs(sun).flatMap((d) => SCATTERING.skyLuminance(d, sun, 2))); // the brightest channel
    return groundDisplayScale(zen, glow);
  };

  it("the Moon's and the Sun's surfaces are worked out from sourced numbers", () => {
    // The Moon: geometric albedo 0.12 (NSSDC, the body table) under 126,382 lux: 0.12/π × 126,382 ≈ 4,830 cd/m².
    expect(MOON_CD_M2).toBeCloseTo((0.12 / Math.PI) * 126382, -1);
    // The Sun: its lux over its solid angle, about 1.9 × 10⁹ cd/m².
    expect(SUN_CD_M2).toBeGreaterThan(1.5e9);
    expect(SUN_CD_M2).toBeLessThan(2.2e9);
  });

  it("the brightest sky near the horizon is never drawn above SKY_MAX, so what is brighter still shows against it", () => {
    for (const sunAlt of [-12, -8, -6, -4.5, -2, 0, 2, 5, 10, 30, 60]) {
      const sun = enu(sunAlt, 250);
      const s = scaleFor(sun);
      expect(Math.max(...skyGlowDirs(sun).flatMap((d) => SCATTERING.skyLuminance(d, sun, 2))) * s, `Sun ${sunAlt}°`).toBeLessThanOrEqual(SKY_MAX + 1e-9);
    }
  });

  it("where the air says the Moon outshines its sky, it is drawn so: the sky there stays below white and the Moon well above it", () => {
    let lesson3 = 0;
    for (const sunAlt of [-10, -8, -6, -4.5, -3, -1, 0, 3, 10, 40])
      for (const moonAlt of [3, 5, 8, 12, 20, 40])
        for (const dAz of [5, 10, 20, 40, 90, 180]) {
          const sun = enu(sunAlt, 250);
          const moonDir = enu(moonAlt, 250 + dAz);
          const s = scaleFor(sun);
          const sky = Math.max(...SCATTERING.skyLuminance(moonDir, sun, 2));
          const t = horizonTint(moonAlt);
          const moon = MOON_CD_M2 * Math.max(t[0], t[1]);
          // Lesson 3's evenings: the Sun 4.5° to 6° down, the Moon 8° to 12° up, 10° to 20° along. The air must say these show.
          const isLesson3 = sunAlt <= -4.5 && sunAlt >= -6 && moonAlt >= 8 && moonAlt <= 12 && dAz >= 10 && dAz <= 20;
          if (isLesson3) {
            expect(moon, `Lesson 3: Sun ${sunAlt}°, Moon ${moonAlt}° up, ${dAz}° along`).toBeGreaterThan(3 * sky);
            lesson3++;
          }
          if (moon <= 3 * sky) continue; // the air hides it (a Moon low beside the Sun by day): nothing to draw
          const where = `Sun ${sunAlt}°, Moon ${moonAlt}° up, ${dAz}° along`;
          expect(sky * s, where).toBeLessThanOrEqual(SKY_MAX + 1e-9);
          expect(moon * s, where).toBeGreaterThan(2 * sky * s);
        }
    expect(lesson3).toBe(8);
  });

  it("the Sun's disc is never darker than the sky round it", () => {
    for (const sunAlt of [0.5, 2, 5, 10, 30, 60]) {
      const sun = enu(sunAlt, 250);
      const s = scaleFor(sun);
      const t = horizonTint(sunAlt);
      const near = SCATTERING.skyLuminance(enu(sunAlt + 1, 250), sun, 2);
      for (let c = 0; c < 3; c++) expect(Math.min(sunDisplay(s, t)[c]!, 1), `Sun ${sunAlt}°`).toBeGreaterThanOrEqual(Math.min(near[c]! * s, 1));
    }
  });
});
