/**
 * The bridge test (ARCHITECTURE 8 and 12.1): the Rambam's true Sun, true Moon and the
 * Moon's latitude stay within fixed bounds of the modern sky, on every evening of the
 * years 4938–4948 and 5780–5790. A regression in either engine breaks it.
 *
 * The real instant is the Calculator's pin, 20 minutes after sunset in Jerusalem on the
 * evening that begins the Hebrew date. Longitudes are of date (eclipticOfDate), never J2000.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { EPOCH_EDAY, hebrewToEday, monthLength, monthOrder, visibility } from "@khu/calendar";
import { eclipticOfDate } from "@khu/ephemeris";
import { pinTarget } from "./modes/calculator/pin.ts";

const ARCSEC_PER_DEG = 3600;
const BOUND_SUN_DEG = 1;
const BOUND_MOON_DEG = 2;
const BOUND_LAT_ARCMIN = 30;

/** Signed difference a − b on a circle, degrees, in −180..180. */
const diffDeg = (a: number, b: number) => ((a - b + 540) % 360) - 180;

type Stats = { evenings: number; moonEvenings: number; sunMax: number; sunMean: number; moonMax: number; latMax: number };

function bridge(firstYear: number, lastYear: number): Stats {
  let evenings = 0;
  let moonEvenings = 0;
  let sunSum = 0;
  let sunMax = 0;
  let moonMax = 0;
  let latMax = 0;
  for (let y = firstYear; y <= lastYear; y++) {
    for (const m of monthOrder(y)) {
      for (let d = 1; d <= monthLength(y, m); d++) {
        const eday = hebrewToEday(y, m, d);
        if (eday < EPOCH_EDAY) continue; // the Rambam's tables start on 3 Nisan 4938 (SPEC-RAMBAM 4.2)
        const pin = pinTarget(eday);
        if (pin.kind !== "pinned") throw new Error(`no evening for ${y}-${m}-${d}`);
        const v = visibility(y, m, d);
        const sun = eclipticOfDate("Sun", pin.jd);
        const dSun = diffDeg(v.trueSun / ARCSEC_PER_DEG, sun.lon);
        evenings++;
        sunSum += dSun;
        sunMax = Math.max(sunMax, Math.abs(dSun));
        if (v.status === "OK") {
          const moon = eclipticOfDate("Moon", pin.jd);
          const dMoon = diffDeg(v.trueMoon! / ARCSEC_PER_DEG, moon.lon);
          const dLat = (v.lat1! / ARCSEC_PER_DEG - moon.lat) * 60;
          moonEvenings++;
          moonMax = Math.max(moonMax, Math.abs(dMoon));
          latMax = Math.max(latMax, Math.abs(dLat));
        }
      }
    }
  }
  return { evenings, moonEvenings, sunMax, sunMean: sunSum / evenings, moonMax, latMax };
}

describe.each([
  [4938, 4948],
  [5780, 5790],
])("the bridge, years %i–%i (ARCHITECTURE 8)", (first, last) => {
  let s: Stats;
  beforeAll(() => {
    s = bridge(first, last);
  });

  it("covers every evening, and the Moon on every evening the Rambam computes it", () => {
    expect(s.evenings).toBeGreaterThan(10.4 * 353); // 4938 starts at 3 Nisan
    expect(s.moonEvenings).toBeGreaterThan(11 * 12);
  });

  it("the Rambam's true Sun is within 1° of the modern Sun, half a degree ahead on average", () => {
    expect(s.sunMax).toBeLessThan(BOUND_SUN_DEG);
    expect(s.sunMean).toBeGreaterThan(0.4);
    expect(s.sunMean).toBeLessThan(0.75);
  });

  it("the Rambam's true Moon is within 2° of the modern Moon", () => {
    expect(s.moonMax).toBeLessThan(BOUND_MOON_DEG);
  });

  it("the Rambam's latitude of the Moon is within 30′ of the modern latitude", () => {
    expect(s.latMax).toBeLessThan(BOUND_LAT_ARCMIN);
  });
});
