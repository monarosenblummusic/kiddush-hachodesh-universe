/**
 * PHASE3-AUDIT S2 and ARCHITECTURE 8 ("Drawing"): the Rambam's quantities drawn where they live on the sky, one
 * station at a time, beside the real Sun and Moon, and tagged as his calculation.
 */
import { describe, expect, it } from "vitest";
import { eclipticOfDate } from "@khu/ephemeris";
import { pinTarget } from "../calculator/pin.ts";
import { hebrewToEday } from "@khu/calendar";
import { j2000LonOf, rambamSky } from "./rambamSky.ts";

const B1 = [4938, 2, 2] as const;
const pin = pinTarget(hebrewToEday(...B1));
const jd = pin.kind === "pinned" ? pin.jd : Number.NaN;
const ids = (stage: number) => rambamSky(...B1, stage).marks.map((p) => p.id);

describe("the Rambam's sky (PHASE3-AUDIT S2)", () => {
  it("lights up with the stations: the Suns, then the Moons, then the head and latitude, then the first longitude", () => {
    expect(ids(0)).toEqual([]);
    expect(ids(1)).toEqual(["meanSun", "trueSun"]);
    expect(ids(2)).toEqual(["meanSun", "trueSun", "meanMoon"]);
    expect(ids(3)).toEqual(["meanSun", "trueSun", "meanMoon", "trueMoon"]);
    expect(ids(4)).toEqual(["meanSun", "trueSun", "meanMoon", "trueMoon", "head", "moonLat"]);
    expect(rambamSky(...B1, 4).arcs.map((a) => a.id)).toEqual(["latitude"]);
    expect(rambamSky(...B1, 5).arcs.map((a) => a.id)).toEqual(["latitude", "long1"]);
    expect(ids(9)).toEqual(ids(5));
  });

  it("puts each mark at his value: true Sun 37°09′, true Moon 48°36′, head 177°30′, latitude 3°53′ south", () => {
    const at = (id: string) => rambamSky(...B1, 9).marks.find((p) => p.id === id)!;
    // His values to the minute he states them (the marks keep his seconds).
    const minute = (x: number, want: number) => expect(Math.abs(x - want), `${x} against ${want}`).toBeLessThanOrEqual(1 / 60);
    minute(at("trueSun").lonDeg, 37 + 9 / 60);
    minute(at("trueMoon").lonDeg, 48 + 36 / 60);
    minute(at("head").lonDeg, 177.5);
    minute(at("moonLat").latDeg, -(3 + 53 / 60));
    const long1 = rambamSky(...B1, 9).arcs.find((a) => a.id === "long1")!;
    expect(long1.toLonDeg - long1.fromLonDeg).toBeCloseTo(11 + 27 / 60, 1);
  });

  it("draws his longitudes, which are of date, on the J2000 sky the app draws (ARCHITECTURE 8: never J2000 for him)", () => {
    // The real Sun of date, carried to J2000, lands on the real Sun's J2000 direction.
    const ofDate = eclipticOfDate("Sun", jd).lon;
    const shift = j2000LonOf(ofDate, jd) - ofDate;
    // About 11.5° of precession between 1178 and 2000: the same star has the larger longitude in J2000.
    expect(shift).toBeGreaterThan(11);
    expect(shift).toBeLessThan(12);
  });

  it("stands beside the real Sun and Moon, not on them: the gap is visible", () => {
    const sky = rambamSky(...B1, 9);
    const sun = eclipticOfDate("Sun", jd).lon;
    const moon = eclipticOfDate("Moon", jd).lon;
    const at = (id: string) => sky.marks.find((p) => p.id === id)!.lonDeg;
    expect(Math.abs(at("trueSun") - sun)).toBeGreaterThan(0.1);
    expect(Math.abs(at("trueSun") - sun)).toBeLessThan(1);
    expect(Math.abs(at("trueMoon") - moon)).toBeLessThan(2);
  });
});
