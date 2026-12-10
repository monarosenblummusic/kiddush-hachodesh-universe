/** Phase 4, Lesson 5 (STORYBOARDS 3): the Sun's year from Jerusalem, read off astronomy-engine. */
import { describe, expect, it } from "vitest";
import { civilFromJd, jdFromCivil } from "@khu/time";
import { JERUSALEM, dayLengthHours, perihelion, sunNoon } from "./index.ts";

const day = (year: number, month: number, d: number) => jdFromCivil({ year, month, day: d });

describe("the Sun's year from Jerusalem", () => {
  it("noon on the winter solstice 2026 stands 34.8° high, on the summer solstice 2027 81.7° (geometric)", () => {
    const w = sunNoon(day(2026, 12, 21), JERUSALEM);
    const s = sunNoon(day(2027, 6, 21), JERUSALEM);
    expect(w.altDeg).toBeCloseTo(34.81, 1);
    expect(s.altDeg).toBeCloseTo(81.66, 1);
    // Noon in Jerusalem is near 09:40 UT: the transit lies inside the civil day asked for.
    expect(w.jd - day(2026, 12, 21)).toBeGreaterThan(0.3);
    expect(w.jd - day(2026, 12, 21)).toBeLessThan(0.5);
  });

  it("the day lasts about 10.1 hours in midwinter and 14.2 in midsummer", () => {
    expect(dayLengthHours(day(2026, 12, 21), JERUSALEM)).toBeCloseTo(10.07, 1);
    expect(dayLengthHours(day(2027, 6, 21), JERUSALEM)).toBeCloseTo(14.22, 1);
  });

  it("the Earth is nearest the Sun on 3 January 2027", () => {
    const c = civilFromJd(perihelion(2027));
    expect([c.year, c.month, c.day]).toEqual([2027, 1, 3]);
  });
});
