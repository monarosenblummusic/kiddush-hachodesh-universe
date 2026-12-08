import { describe, expect, it } from "vitest";
import { JERUSALEM, horizontal, refraction } from "@khu/ephemeris";
import { jdFromCivil } from "@khu/time";
import { GRADIENT, MOON_GROUND_FACTOR, TELESCOPE_FOV_DEG, liftAltitude, liftEnu, moonGroundFactor, starLimitMag, starPoint } from "./sky.ts";

const DEG = Math.PI / 180;
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const enu = (altDeg: number, azDeg: number) => ({
  x: Math.cos(altDeg * DEG) * Math.sin(azDeg * DEG),
  y: Math.cos(altDeg * DEG) * Math.cos(azDeg * DEG),
  z: Math.sin(altDeg * DEG),
});

describe("the gradient sky (ARCHITECTURE 5.6)", () => {
  it("is tagged Illustration", () => {
    expect(GRADIENT.tag).toBe("illustration");
  });

  it("is blue by day, and its colours stay within 0..1", () => {
    const c = GRADIENT.colour(45, 90, 40);
    expect(c[2]).toBeGreaterThan(c[0]);
    for (const sunAlt of [60, 10, 0, -3, -6, -9, -12, -15, -18, -30])
      for (const viewAlt of [0, 5, 20, 60, 90])
        for (const fromSun of [0, 10, 45, 90, 180]) for (const ch of GRADIENT.colour(viewAlt, fromSun, sunAlt)) {
          expect(ch).toBeGreaterThanOrEqual(0);
          expect(ch).toBeLessThanOrEqual(1);
        }
  });

  it("darkens as the Sun sinks, everywhere in the sky", () => {
    for (const viewAlt of [0, 10, 45, 90])
      for (const fromSun of [5, 60, 170]) {
        let last = Infinity;
        for (let sunAlt = 20; sunAlt >= -25; sunAlt -= 0.5) {
          const l = lum(GRADIENT.colour(viewAlt, fromSun, sunAlt));
          expect(l).toBeLessThanOrEqual(last + 1e-12);
          last = l;
        }
      }
  });

  it("is black at night once the Sun is 18° down", () => {
    expect(lum(GRADIENT.colour(30, 90, -18))).toBeLessThan(0.01);
  });

  it("in twilight, is brightest low in the sky over the place the Sun went down", () => {
    const sunAlt = -4;
    const overSun = lum(GRADIENT.colour(2, 4, sunAlt));
    expect(overSun).toBeGreaterThan(lum(GRADIENT.colour(2, 170, sunAlt)));
    expect(overSun).toBeGreaterThan(lum(GRADIENT.colour(80, 84, sunAlt)));
  });

  it("changes smoothly: no jump bigger than 3% for a tenth of a degree of the Sun", () => {
    for (let sunAlt = 10; sunAlt >= -20; sunAlt -= 0.1) {
      const a = GRADIENT.colour(5, 20, sunAlt);
      const b = GRADIENT.colour(5, 20, sunAlt - 0.1);
      for (let i = 0; i < 3; i++) expect(Math.abs(a[i]! - b[i]!)).toBeLessThan(0.03);
    }
  });
});

describe("refraction in the picture (ARCHITECTURE 5.6)", () => {
  it("lifts a body by what horizontal() adds to its numbers", () => {
    const t = jdFromCivil({ year: 2028, month: 4, day: 25, hour: 16, minute: 30 });
    for (const body of ["Moon", "Sun"] as const) {
      const airless = horizontal(body, t, JERUSALEM, false);
      const seen = horizontal(body, t, JERUSALEM, true);
      expect(liftAltitude(airless.alt)).toBeCloseTo(seen.alt, 9);
      const lifted = liftEnu(enu(airless.alt, airless.az));
      expect(Math.asin(lifted.z) / DEG).toBeCloseTo(seen.alt, 6);
      expect(((Math.atan2(lifted.x, lifted.y) / DEG + 360) % 360)).toBeCloseTo(airless.az, 6);
    }
  });

  it("keeps the length of the vector, and does nothing high up", () => {
    const v = { x: 3, y: 4, z: 0.1 };
    const l = liftEnu(v);
    expect(Math.hypot(l.x, l.y, l.z)).toBeCloseTo(Math.hypot(v.x, v.y, v.z), 9);
    expect(liftAltitude(89.9) - 89.9).toBeLessThan(0.001);
    expect(liftAltitude(0)).toBeCloseTo(refraction(0), 12);
  });
});

describe("which stars show (before the exposure of U2)", () => {
  it("from space, or under a dark sky, to magnitude 6.5", () => {
    expect(starLimitMag(null)).toBe(6.5);
    expect(starLimitMag(-18)).toBe(6.5);
    expect(starLimitMag(-30)).toBe(6.5);
  });

  it("none by day; the brightest come out first as the Sun sinks", () => {
    expect(starLimitMag(5)).toBeLessThan(-1.5);
    let last = -Infinity;
    for (let a = 5; a >= -18; a -= 0.25) {
      const m = starLimitMag(a);
      expect(m).toBeGreaterThanOrEqual(last);
      last = m;
    }
    expect(starLimitMag(-6)).toBeGreaterThan(-1);
    expect(starLimitMag(-6)).toBeLessThan(2);
  });

  it("a star at the limit is invisible, brighter ones are bigger and more opaque", () => {
    expect(starPoint(6.5, 6.5).alpha).toBe(0);
    const a = starPoint(0, 6.5);
    const b = starPoint(4, 6.5);
    expect(a.alpha).toBeGreaterThan(b.alpha);
    expect(a.sizePx).toBeGreaterThan(b.sizePx);
    expect(a.alpha).toBeLessThanOrEqual(1);
  });
});

describe("the Moon in the ground view (ARCHITECTURE 4.5)", () => {
  it("is drawn 3× larger standing, and at true size in the telescope or from space", () => {
    expect(MOON_GROUND_FACTOR).toBe(3);
    expect(moonGroundFactor(true, 45)).toBe(3);
    expect(moonGroundFactor(true, TELESCOPE_FOV_DEG)).toBe(1);
    expect(moonGroundFactor(false, 45)).toBe(1);
  });
});
