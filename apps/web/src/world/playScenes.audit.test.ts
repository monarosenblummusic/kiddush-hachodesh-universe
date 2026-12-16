/** U6-AUDIT B1, B2, S1, S3d: the pole's direction, the seasons of the years 0 to 99, and 15 Nisan against the equinox. */
import { describe, expect, it } from "vitest";
import { JERUSALEM, bodyPosition, earthPole, equinox, jdOfCivilStart, observerPosition, perihelion } from "@khu/ephemeris";
import { civilFromJd, jdFromCivil } from "@khu/time";
import { SCENE_TABLE, abovePole, pesachAfterEquinox, sceneStart } from "./playScenes.ts";
import { nextEvent } from "./playCalendar.ts";

type V = { x: number; y: number; z: number };
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = (a: V) => Math.sqrt(dot(a, a));
const deg = (a: V, b: V) => (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b))))) * 180) / Math.PI;
/** a with its part along the unit vector n taken away: what an eye looking down n sees. */
const flat = (a: V, n: V) => {
  const k = dot(a, n);
  return { x: a.x - k * n.x, y: a.y - k * n.y, z: a.z - k * n.z };
};
const fromAngles = (az: number, el: number) => ({ x: Math.cos(el) * Math.cos(az), y: Math.cos(el) * Math.sin(az), z: Math.sin(el) });

describe("B1: the Earth's north pole and the view above it", () => {
  const noon = sceneStart(1, jdFromCivil({ year: 2027, month: 1, day: 1 }));

  it("points toward ecliptic longitude 90°, 66.56° above the ecliptic, in our time", () => {
    const p = earthPole(noon);
    expect(len(p)).toBeCloseTo(1, 9);
    expect(p.y).toBeGreaterThan(0.39);
    expect((Math.asin(p.z) * 180) / Math.PI).toBeCloseTo(66.56, 1);
  });

  it("scene 1 looks down the pole of its date", () => {
    const v = { ...SCENE_TABLE[1].view!, ...abovePole(noon) };
    expect(deg(fromAngles(v.az, v.el), earthPole(noon))).toBeLessThan(1e-9);
    // The table's own angles (used by nothing but a fallback) are within half a degree of the pole now.
    expect(deg(fromAngles(SCENE_TABLE[1].view!.az, SCENE_TABLE[1].view!.el), earthPole(noon))).toBeLessThan(0.5);
  });

  it("at Jerusalem's noon its line and the Sun's line agree on the picture within 0.1°", () => {
    const n = earthPole(noon);
    const j = observerPosition(noon, JERUSALEM);
    const s = bodyPosition("Sun", noon);
    const e = bodyPosition("Earth", noon);
    const sun = { x: s.x - e.x, y: s.y - e.y, z: s.z - e.z };
    expect(deg(flat(j, n), flat(sun, n))).toBeLessThan(0.1);
  });

  it("is 66.56° from the Sun at the June solstice and 113.44° at the December solstice", () => {
    for (const [which, want] of [["june", 66.56], ["december", 113.44]] as const) {
      const t = equinox(2027, which);
      const s = bodyPosition("Sun", t);
      const e = bodyPosition("Earth", t);
      expect(deg(earthPole(t), { x: s.x - e.x, y: s.y - e.y, z: s.z - e.z })).toBeCloseTo(want, 1);
    }
  });

  it("S1: precession moves the pole on other dates (about 26° in 2999 BCE)", () => {
    const far = jdFromCivil({ year: -2998, month: 6, day: 1 });
    const d = deg(earthPole(far), earthPole(jdFromCivil({ year: 2000, month: 1, day: 1 })));
    expect(d).toBeGreaterThan(20);
    expect(d).toBeLessThan(30);
  });
});

describe("B2: the seasons and perihelion of the years 0 to 99", () => {
  it("1 January is built from the year's own number", () => {
    expect(jdOfCivilStart(2000)).toBe(2451544.5);
    expect(jdOfCivilStart(30)).toBeLessThan(jdOfCivilStart(1930) - 365 * 1899);
    expect(jdOfCivilStart(1) - jdOfCivilStart(0)).toBe(366);
  });

  it.each([30, 66, 99])("the four seasons of year %i fall in it, in order", (y) => {
    const s = (["march", "june", "september", "december"] as const).map((w) => equinox(y, w));
    for (const t of s) expect(civilFromJd(t).year).toBe(y);
    expect(civilFromJd(s[0]!).month).toBe(3);
    for (let i = 1; i < 4; i++) expect(s[i]! - s[i - 1]!).toBeGreaterThan(88);
    expect(civilFromJd(perihelion(y)).year).toBe(y);
  });

  it("the next equinox or solstice after 1 February 30 CE is in March 30 CE", () => {
    const e = nextEvent("season", jdFromCivil({ year: 30, month: 2, day: 1 }))!;
    const c = civilFromJd(e.jd);
    expect([c.year, c.month]).toEqual([30, 3]);
  });

  it("the March equinox of 2027 has not moved", () => {
    expect(Math.abs(equinox(2027, "march") - jdFromCivil({ year: 2027, month: 3, day: 20, hour: 20, minute: 25 }))).toBeLessThan(1 / 1440);
  });
});

describe("S3d: 15 Nisan against the March equinox", () => {
  it("5777: 15 Nisan (11 April 2017) is 22 days after the equinox (20 March 2017, 10:29 UT)", () => {
    expect(Math.round(pesachAfterEquinox(5777))).toBe(22);
  });
});
