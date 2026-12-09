/**
 * The calendar lab of ARCHITECTURE 7.5: given a year and a month (or a day), the best leap cycles by
 * continued fractions, each with what is left over. "A calendar anywhere" (JOURNEYS 5) hands it each
 * world's two numbers. For the Earth its answer must equal vector CYC-02 of sky-vectors.json.
 */
import { describe, expect, it } from "vitest";
import sky from "../../../docs/reference/sky-vectors.json";
import journeys from "../../../docs/reference/journeys-numbers.json";
import { calendarLab, convergents, drift } from "./index.ts";

type Num = { id: string; value: unknown };
const numbers = new Map((journeys as unknown as { numbers: Num[] }).numbers.map((n) => [n.id, n.value]));
const cyc = (sky as unknown as { cycles: { id: string; input: { x: number; count: number }; expected: number[][] }[] }).cycles;

/** The Earth's month, as SPEC-SKY 11 builds it from the sidereal month and year (vector CYC-01). */
const EARTH_MONTH = 1 / Math.abs(1 / 27.321662 - 1 / 365.256363);
const TROPICAL = 365.2422; // STORYBOARDS Lesson 10, the year of the seasons used by journeys_numbers.py

describe("convergents", () => {
  it("CYC-02: the Earth's best leap cycles, 235 in 19 among them", () => {
    const v = cyc.find((c) => c.id === "CYC-02")!;
    expect(convergents(v.input.x, v.input.count)).toEqual(v.expected);
  });
  it("stops when the fraction runs out", () => {
    expect(convergents(2.5, 6)).toEqual([[2, 1], [5, 2]]);
    expect(convergents(3, 6)).toEqual([[3, 1]]);
  });
  it("refuses a count below one and a value that is not a positive finite number", () => {
    expect(() => convergents(2.5, 0)).toThrow();
    expect(() => convergents(Number.NaN, 3)).toThrow();
    expect(() => convergents(-1, 3)).toThrow();
  });
});

describe("calendarLab(year, month)", () => {
  it("the Earth: equal to CYC-02, with the left-over days of [CA-Earth-Moon-cycles]", () => {
    const got = calendarLab(TROPICAL, EARTH_MONTH, 6);
    expect(got.map((c) => [c.months, c.years, c.leftOverDays])).toEqual(numbers.get("CA-Earth-Moon-cycles"));
    const v = cyc.find((c) => c.id === "CYC-02")!;
    expect(got.map((c) => [c.months, c.years])).toEqual(v.expected.slice(0, 6));
  });
  it("days in years: [CA-Earth-days-cycles], 1,461 days in 4 years among them", () => {
    const got = calendarLab(TROPICAL, 1, 6);
    expect(got.map((c) => [c.months, c.years, c.leftOverDays])).toEqual(numbers.get("CA-Earth-days-cycles"));
  });
  it("Mars by its days: [CA-Mars-days-cycles]", () => {
    const got = calendarLab(686.972, 24.6597 / 24, 6);
    expect(got.map((c) => [c.months, c.years, c.leftOverDays])).toEqual(numbers.get("CA-Mars-days-cycles"));
  });
  it("the sign: plus means the months fall short and a leap month is owed", () => {
    const [first] = calendarLab(TROPICAL, EARTH_MONTH, 1);
    expect(first!.leftOverDays).toBeGreaterThan(10);
    expect(first!.months).toBe(12);
  });
});

describe("drift", () => {
  it("twelve months a year run 10.88 days a year ahead of the seasons", () => {
    expect(drift(TROPICAL, EARTH_MONTH, 12)).toBeCloseTo(10.8751, 4);
  });
});
