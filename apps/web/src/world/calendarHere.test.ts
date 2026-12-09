/**
 * U2 item 10, JOURNEYS 5: "a calendar anywhere". Every number of sections 5.4–5.6 is checked against
 * docs/reference/journeys-numbers.json, and the Earth's cycles against vector CYC-02 (through the calendar lab).
 */
import { describe, expect, it } from "vitest";
import numbers from "../../../../docs/reference/journeys-numbers.json";
import vectors from "../../../../docs/reference/sky-vectors.json";
import { calendarLab } from "@khu/physics";
import { CALENDAR_WORLDS, hasCalendar, lessonFor, moonsFor, worldCalendar } from "./calendarHere.ts";

type N = { id: string; value: unknown; tolerance: number | number[] };
const num = (id: string) => (numbers.numbers as N[]).find((n) => n.id === id)!;
const tol = (n: N, i: number) => (Array.isArray(n.tolerance) ? n.tolerance[i]! : n.tolerance);

const ROWS = [
  ["Earth", "Moon"],
  ["Mars", "Phobos"],
  ["Mars", "Deimos"],
  ["Jupiter", "Io"],
  ["Jupiter", "Ganymede"],
  ["Jupiter", "Callisto"],
  ["Saturn", "Titan"],
  ["Uranus", "Titania"],
  ["Neptune", "Triton"],
  ["Pluto", "Charon"],
] as const;

describe("each world's days, months and years (JOURNEYS 5.4)", () => {
  for (const [world, moon] of ROWS) {
    it(`${world} and ${moon} [CA-${world}-${moon}]`, () => {
      const c = worldCalendar(world, moon);
      const n = num(`CA-${world}-${moon}`);
      const want = n.value as number[];
      const got = [c.yearDays, c.dayDays * 24, c.daysInYear, c.month!.days, c.month!.localDays, c.month!.perYear];
      got.forEach((g, i) => expect(Math.abs(g - want[i]!), `${world}/${moon} column ${i}`).toBeLessThanOrEqual(tol(n, i) + 1e-9));
      expect(c.month!.tag).toBe("model");
    });
    it(`${world} and ${moon}: the best leap cycles [CA-${world}-${moon}-cycles]`, () => {
      const c = worldCalendar(world, moon);
      expect(c.month!.cycles.map((x) => [x.months, x.years, x.leftOverDays])).toEqual(num(`CA-${world}-${moon}-cycles`).value);
    });
  }
  it("days only, for the Earth and Mars [CA-Earth-days-cycles] [CA-Mars-days-cycles]", () => {
    for (const w of ["Earth", "Mars"] as const) expect(worldCalendar(w, null).dayCycles.map((x) => [x.months, x.years, x.leftOverDays])).toEqual(num(`CA-${w}-days-cycles`).value);
  });
  it("where the day is the strange one: Mercury and Venus have no month [CA-Mercury] [CA-Venus]", () => {
    for (const w of ["Mercury", "Venus"] as const) {
      const c = worldCalendar(w, null);
      const want = num(`CA-${w}`).value as number[];
      expect(c.yearDays).toBeCloseTo(want[0]!, 3);
      expect(c.dayDays).toBeCloseTo(want[1]!, 2);
      expect(c.daysInYear).toBeCloseTo(want[2]!, 3);
      expect(c.month).toBeNull();
      expect(moonsFor(w)).toEqual([]);
    }
  });
  it("the Moon as a world: its day is our month, 12.3683 of them in a year [CA-Moon]", () => {
    const c = worldCalendar("Moon", null);
    const want = num("CA-Moon").value as number[];
    expect(c.dayDays).toBeCloseTo(want[0]!, 6);
    expect(c.daysInYear).toBeCloseTo(want[1]!, 4);
    // "Exactly our problem, and exactly our answer: 235 days in 19 years."
    expect(c.dayCycles.some((x) => x.months === 235 && x.years === 19)).toBe(true);
  });
  it("three moons circle backwards [CA-retrograde]; Pluto's month is one day [CA-Pluto-lock]", () => {
    const tilt = num("CA-retrograde").value as number[];
    (["Titania", "Triton", "Charon"] as const).forEach((m, i) => {
      const w = m === "Titania" ? "Uranus" : m === "Triton" ? "Neptune" : "Pluto";
      const c = worldCalendar(w, m);
      expect(c.month!.retrograde).toBe(true);
      expect(c.month!.tiltDeg).toBeCloseTo(tilt[i]!, 1);
      expect(c.month!.days).toBeLessThan(c.month!.orbitDays);
    });
    expect(worldCalendar("Pluto", "Charon").month!.localDays).toBeCloseTo(1, 3);
    expect(worldCalendar("Saturn", "Titan").month!.orbitDays).toBeCloseTo(num("CA-Titan-days").value as number, 3);
  });
  it("the Earth's answer through the calendar lab equals vector CYC-02", () => {
    const v = (vectors as unknown as { cycles: { id: string; input: { x: number; count: number }; expected: number[][] }[] }).cycles.find((x) => x.id === "CYC-02")!;
    const c = worldCalendar("Earth", "Moon");
    expect(Math.abs(c.month!.perYear - v.input.x)).toBeLessThan(1e-6);
    expect(calendarLab(c.yearDays, c.month!.days, v.input.count).map((x) => [x.months, x.years])).toEqual(v.expected);
    expect(c.month!.cycles.map((x) => [x.months, x.years])).toEqual(v.expected.slice(0, 6));
  });
  it("which worlds open the panel: those with ground or cloud tops; the Sun and the small bodies do not", () => {
    for (const w of ["Earth", "Mars", "Moon", "Jupiter", "Pluto", "Titan"]) expect(hasCalendar(w), w).toBe(true);
    for (const w of ["Sun", "Ceres", "Halley", "Voyager1"]) expect(hasCalendar(w), w).toBe(false);
    expect(CALENDAR_WORLDS).toContain("Neptune");
    expect(moonsFor("Jupiter")[0]).toBe("Io");
  });
});

describe("the line under the rings (JOURNEYS 5.6): its numbers are computed, and so are its fixed words", () => {
  const cycles = (w: string, m: Parameters<typeof worldCalendar>[1]) => worldCalendar(w, m).month!.cycles.map((x) => [x.months, x.years]);
  it("the numbers it fills in", () => {
    expect(lessonFor(worldCalendar("Earth", "Moon"))!.values).toEqual({ short12: "10.8751", left19: "0.0867" });
    expect(lessonFor(worldCalendar("Mars", "Phobos"))!.values).toEqual({ local: "0.311", perYear: "2,153" });
    expect(lessonFor(worldCalendar("Mars", "Deimos"))!.values).toEqual({ local: "1.231", left6: "0.0373" });
    expect(lessonFor(worldCalendar("Mars", null))!.values).toEqual({ days: "668.59" });
    expect(lessonFor(worldCalendar("Saturn", "Titan"))!.values).toEqual({ perYear: "672.982", over: "0.2806", orbit: "15.945", month: "15.9691" });
    expect(lessonFor(worldCalendar("Uranus", "Titania"))!.values).toEqual({ tilt: "97.8" });
    expect(lessonFor(worldCalendar("Pluto", "Charon"))!.values).toEqual({ spin: "6.3872", orbit: "6.3872" });
    expect(num("CA-Pluto-lock").value).toEqual([6.3872, 6.3872]);
    expect(lessonFor(worldCalendar("Moon", null))!.values).toEqual({ day: "29.530589", perYear: "12.3683" });
  });
  it("the words it keeps: 235 in 19; 1,461 days in 4 years; 3,259 months in 6; 673; 3,343 days in 5 to 0.0307; Mercury's two-year day; Venus under two days; Charon's month one day", () => {
    expect(cycles("Earth", "Moon")).toContainEqual([235, 19]);
    expect(worldCalendar("Earth", null).dayCycles.map((x) => [x.months, x.years])).toContainEqual([1461, 4]);
    expect(cycles("Mars", "Deimos")).toContainEqual([3259, 6]);
    expect(cycles("Saturn", "Titan")[1]).toEqual([673, 1]);
    expect(worldCalendar("Mars", null).dayCycles.map((x) => [x.months, x.years, x.leftOverDays])).toContainEqual([3343, 5, -0.0307]);
    expect(worldCalendar("Mercury", null).daysInYear).toBeCloseTo(0.5, 2);
    expect(worldCalendar("Venus", null).daysInYear).toBeLessThan(2);
    expect(Math.round(worldCalendar("Pluto", "Charon").month!.localDays)).toBe(1);
    expect(worldCalendar("Neptune", "Triton").month!.retrograde).toBe(true);
    expect(moonsFor("Jupiter").slice(0, 1)).toEqual(["Io"]);
  });
});
