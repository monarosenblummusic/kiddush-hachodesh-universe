/** U2-AUDIT S4: the `rim` air glow stays at the limb of a world seen whole, and fades out as the world fills the view. */
import { describe, expect, it } from "vitest";
import { AIR_STEPS, EARTH_SHELL_KM, MOON_CD_M2, RIM_FADE, SKY_DAY_CD_M2, SKY_KEY, SKY_MAX, SCALE_MAX, MOON_DRAWN_MAX, moonDisplay, GLOW_MAX, MOON_SHOWS, glowMax, SUN_CD_M2, earthAir, groundDisplayScale, rimFade, skyDisplayScale, skyGlowDirs, spaceDisplayScale, sunDisplay } from "./air.ts";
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
  const moonFace = (alt: number) => MOON_CD_M2 * Math.max(...horizonTint(alt));
  const scaleFor = (sun: ReturnType<typeof enu>, moon?: { dir: ReturnType<typeof enu>; alt: number }) => {
    const zen = Y(SCATTERING.skyLuminance(enu(90, 0), sun, 2));
    const glow = Math.max(...skyGlowDirs(sun).flatMap((d) => SCATTERING.skyLuminance(d, sun, 2))); // the brightest channel
    const sunAlt = (Math.asin(sun.z) * 180) / Math.PI;
    return groundDisplayScale(sunAlt, zen, glow, moon ? { moonCdM2: moonFace(moon.alt), skyCdM2: Math.max(...SCATTERING.skyLuminance(moon.dir, sun, 2)) } : undefined);
  };

  it("the Moon's and the Sun's surfaces are worked out from sourced numbers", () => {
    // The Moon: geometric albedo 0.12 (NSSDC, the body table) under 126,382 lux: 0.12/π × 126,382 ≈ 4,830 cd/m².
    expect(MOON_CD_M2).toBeCloseTo((0.12 / Math.PI) * 126382, -1);
    // The Sun: its lux over its solid angle, about 1.9 × 10⁹ cd/m².
    expect(SUN_CD_M2).toBeGreaterThan(1.5e9);
    expect(SUN_CD_M2).toBeLessThan(2.2e9);
  });

  it("the brightest sky near the horizon is drawn below white from sunset on, and never above a few times white by day", () => {
    expect(glowMax(0)).toBe(SKY_MAX);
    expect(glowMax(-10)).toBe(SKY_MAX);
    expect(glowMax(30)).toBe(GLOW_MAX);
    for (const sunAlt of [-12, -8, -6, -4.5, -2, 0, 2, 5, 10, 30, 60]) {
      const sun = enu(sunAlt, 250);
      const s = scaleFor(sun);
      const drawn = Math.max(...skyGlowDirs(sun).flatMap((d) => SCATTERING.skyLuminance(d, sun, 2))) * s;
      expect(drawn, `Sun ${sunAlt}°`).toBeLessThanOrEqual(glowMax(sunAlt) + 1e-9);
      if (sunAlt <= 0) expect(drawn, `Sun ${sunAlt}°`).toBeLessThanOrEqual(SKY_MAX + 1e-9);
    }
  });

  it("by day, with no Moon to show, the sky keeps its brightness: the zenith is drawn near SKY_KEY", () => {
    for (const sunAlt of [20, 34, 60]) {
      const sun = enu(sunAlt, 180);
      const zen = Y(SCATTERING.skyLuminance(enu(90, 0), sun, 2));
      expect(zen * scaleFor(sun), `Sun ${sunAlt}°`).toBeGreaterThan(0.8 * SKY_KEY);
    }
  });

  it("a daytime Moon the air hides does not darken the sky", () => {
    const sun = enu(10, 250);
    const dir = enu(5, 270); // 5° up, 20° from a Sun 10° up: the air outshines it
    expect(moonFace(5)).toBeLessThan(MOON_SHOWS * Math.max(...SCATTERING.skyLuminance(dir, sun, 2)));
    expect(scaleFor(sun, { dir, alt: 5 })).toBe(scaleFor(sun));
  });

  it("where the air says the Moon outshines its sky, it is drawn so: the sky there stays below white and the Moon well above it", () => {
    let lesson3 = 0;
    for (const sunAlt of [-10, -8, -6, -4.5, -3, -1, 0, 3, 10, 40])
      for (const moonAlt of [3, 5, 8, 12, 20, 40])
        for (const dAz of [5, 10, 20, 40, 90, 180]) {
          const sun = enu(sunAlt, 250);
          const moonDir = enu(moonAlt, 250 + dAz);
          const s = scaleFor(sun, { dir: moonDir, alt: moonAlt });
          const sky = Math.max(...SCATTERING.skyLuminance(moonDir, sun, 2));
          const moon = moonFace(moonAlt);
          // Lesson 3's evenings: the Sun 4.5° to 6° down, the Moon 8° to 12° up, 10° to 20° along. The air must say these show.
          const isLesson3 = sunAlt <= -4.5 && sunAlt >= -6 && moonAlt >= 8 && moonAlt <= 12 && dAz >= 10 && dAz <= 20;
          if (isLesson3) {
            expect(moon, `Lesson 3: Sun ${sunAlt}°, Moon ${moonAlt}° up, ${dAz}° along`).toBeGreaterThan(3 * sky);
            lesson3++;
          }
          if (moon <= 3 * sky) continue; // the air hides it (a Moon low beside the Sun by day): nothing to draw
          const where = `Sun ${sunAlt}°, Moon ${moonAlt}° up, ${dAz}° along`;
          expect(sky * s, where).toBeLessThanOrEqual(SKY_MAX + 1e-9);
          expect(Math.min(moon * s, MOON_DRAWN_MAX), where).toBeGreaterThan(2 * sky * s);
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

describe("U2-SCATTERING-AUDIT re-audit B2: the Moon and the scale stay finite in a dark sky", () => {
  const DEG = Math.PI / 180;
  const enu = (alt: number, az: number) => ({ x: Math.cos(alt * DEG) * Math.sin(az * DEG), y: Math.cos(alt * DEG) * Math.cos(az * DEG), z: Math.sin(alt * DEG) });
  const Y = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

  it("the drawing scale has a ceiling, whatever the Sun's depth", () => {
    for (const sunAlt of [-90, -60, -30, -18, -15, -12]) {
      const sun = enu(sunAlt, 250);
      const zen = Y(SCATTERING.skyLuminance(enu(90, 0), sun, 2));
      const glow = Math.max(...skyGlowDirs(sun).flatMap((d) => SCATTERING.skyLuminance(d, sun, 2)));
      const s = groundDisplayScale(sunAlt, zen, glow);
      expect(Number.isFinite(s), `Sun ${sunAlt}°`).toBe(true);
      expect(s, `Sun ${sunAlt}°`).toBeLessThanOrEqual(SCALE_MAX);
    }
    expect(groundDisplayScale(-60, 0, 0)).toBe(SCALE_MAX);
  });

  it("the Moon is drawn no brighter than MOON_DRAWN_MAX, about what the low tier draws, and always finite", () => {
    for (const s of [0, 1e-6, 1e-4, 1e-2, 1, SCALE_MAX, 1e9]) {
      const m = moonDisplay(s, [1, 1, 1]);
      for (const v of m) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeLessThanOrEqual(MOON_DRAWN_MAX);
      }
    }
    // In a dark sky the Moon is at its ceiling: as bright as the low tier draws it, not more.
    expect(moonDisplay(SCALE_MAX, [1, 1, 1])[0]).toBe(MOON_DRAWN_MAX);
    // The ceiling still leaves it more than twice the brightest sky allowed behind a Moon that shows (SKY_MAX).
    expect(MOON_DRAWN_MAX).toBeGreaterThan(2 * SKY_MAX);
  });
});
