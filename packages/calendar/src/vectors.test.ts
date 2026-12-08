/**
 * Golden vectors: every value in docs/reference/rambam-vectors.json (SPEC-RAMBAM section 8).
 * Never change an expected value to make a test pass (CLAUDE.md). Stop and flag it in docs/STATUS.md.
 */
import { describe, expect, it } from "vitest";
import vectors from "../../../docs/reference/rambam-vectors.json";
import {
  JDN_OF_EDAY_0,
  edayToHebrew,
  hebrewToEday,
  isLeap,
  meanPositions,
  molad,
  monthLength,
  roshHashanah,
  talUmatarStart,
  tekufaAda,
  tekufaShmuel,
  visibility,
  yearLength,
  type Quarter,
} from "./index.ts";

/** Proleptic Gregorian from a JDN, integer only (Fliegel–Van Flandern). Test-local, so the test needs nothing from packages/time. */
function gregorian(jdn: number): string {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const DAY = 25920;
const HOUR = 1080;
const parts = (t: number) => ({
  weekday: (Math.floor(t / DAY) % 7) + 1,
  hours: Math.floor((t % DAY) / HOUR),
  parts: t % HOUR,
});

describe("8.2 molad, dechiyot and Rosh Hashanah", () => {
  const years = vectors.calendar.filter((v) => v.id.startsWith("A"));
  const months = vectors.calendar.filter((v) => v.id.startsWith("M"));
  it("has all 16 year vectors and 5 molad vectors", () => {
    expect(years).toHaveLength(16);
    expect(months).toHaveLength(5);
  });
  it.each(years.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const y = v.year;
    expect(isLeap(y)).toBe(v.leap);
    const t = molad(y, 0);
    expect(t).toBe(v.moladT);
    expect(parts(t)).toEqual({ weekday: v.moladWeekday, hours: v.moladHours, parts: v.moladParts });
    const rh = roshHashanah(y);
    expect(rh.eday).toBe(v.rhEday);
    expect(rh.rules).toEqual(v.rules);
    expect((rh.eday % 7) + 1).toBe(v.rhWeekday);
    expect(rh.eday + JDN_OF_EDAY_0).toBe(v.rhJdn);
    if (v.rhGregorian !== "—") expect(gregorian(v.rhJdn!)).toBe(v.rhGregorian);
    expect(yearLength(y)).toBe(v.yearLength);
  });
  it.each(months.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const t = molad(v.year, v.k!);
    expect(t).toBe(v.moladT);
    expect(parts(t)).toEqual({ weekday: v.moladWeekday, hours: v.moladHours, parts: v.moladParts });
  });
});

describe("8.3 date conversion", () => {
  it("has all 14 vectors", () => expect(vectors.dates).toHaveLength(14));
  it.each(vectors.dates.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    expect(hebrewToEday(v.y, v.m, v.d)).toBe(v.eday);
    expect(edayToHebrew(v.eday)).toEqual({ y: v.y, m: v.m, d: v.d });
    expect((v.eday % 7) + 1).toBe(v.weekday);
    expect(v.eday + JDN_OF_EDAY_0).toBe(v.jdn);
    expect(gregorian(v.jdn)).toBe(v.gregorian);
    expect(monthLength(v.y, v.m)).toBeGreaterThanOrEqual(v.d);
  });
});

describe("8.4 tekufot", () => {
  const shmuel = vectors.tekufot.filter((v) => v.system === "shmuel");
  const ada = vectors.tekufot.filter((v) => v.system === "ada");
  const tal = vectors.tekufot.filter((v) => v.id.startsWith("T"));
  it("has 11 Shmuel, 5 Rav Ada and 3 tal u'matar vectors", () => {
    expect([shmuel.length, ada.length, tal.length]).toEqual([11, 5, 3]);
  });
  it.each(shmuel.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const t = tekufaShmuel(v.year!, v.q as Quarter);
    expect(t).toBe(v.t);
    expect(Math.floor(t / DAY)).toBe(v.eday);
    expect(parts(t)).toEqual({ weekday: v.weekday, hours: v.hours, parts: v.parts });
    if (v.gregorian !== "—") expect(gregorian(v.eday! + JDN_OF_EDAY_0)).toBe(v.gregorian);
  });
  it.each(ada.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const r = tekufaAda(v.year!, v.q as Quarter);
    expect(r).toBe(v.tRegaim);
    const t = Math.floor(r / 76);
    expect(r % 76).toBe(v.regaim);
    expect(Math.floor(t / DAY)).toBe(v.eday);
    expect(parts(t)).toEqual({ weekday: v.weekday, hours: v.hours, parts: v.parts });
    if (v.gregorian !== "—") expect(gregorian(v.eday! + JDN_OF_EDAY_0)).toBe(v.gregorian);
  });
  it.each(tal.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    expect(Math.floor(tekufaShmuel(v.year!, 0) / DAY)).toBe(v.tekufaEday);
    const s = talUmatarStart(v.year!);
    expect(s.eday).toBe(v.talUmatarEday);
    expect(gregorian(s.eveningJdn)).toBe(v.eveningGregorian);
  });
});

describe("8.5 mean positions", () => {
  it("has all 12 vectors", () => expect(vectors.mean).toHaveLength(12));
  it.each(vectors.mean.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    expect(meanPositions(v.n)).toEqual({
      meanSun: v.meanSun,
      apogee: v.apogeeThirds,
      meanMoon: v.meanMoon,
      meanCourse: v.meanCourse,
      meanNode: v.meanNode,
    });
  });
});

/**
 * The JSON was written by the reference implementation, whose field names differ from
 * SPEC-RAMBAM 4.10 in a few places. The spec's names are the API; this maps JSON → API.
 * Only names are mapped. No value is touched.
 */
const RENAMED: Record<string, string> = {
  seasonAdj: "seasonalAdj",
  meanAnom: "meanCourse",
  circuitFrac: "circuitFraction",
  long4Adj: "adj4",
  geoAdj: "geo",
  apogeeThirds: "apogee",
  sunCourseThirds: "sunCourse",
  n: "N",
};
const NOT_RESULTS = new Set(["id", "heb", "eve"]);

const MONTH_NAMES: Record<string, number> = {
  Nisan: 1, Iyar: 2, Sivan: 3, Tammuz: 4, Av: 5, Elul: 6, Tishrei: 7, Cheshvan: 8, Kislev: 9, Tevet: 10, Shevat: 11, Adar: 12,
};
function parseHeb(s: string): [number, number, number] {
  const m = /^(\d+) (\w+) (\d+)$/.exec(s)!;
  return [Number(m[3]), MONTH_NAMES[m[2]!]!, Number(m[1])];
}

describe("8.6 visibility, every step", () => {
  it("has all 16 vectors", () => expect(vectors.visibility).toHaveLength(16));
  it.each(vectors.visibility.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const [y, m, d] = parseHeb(v.heb);
    const r = visibility(y, m, d) as unknown as Record<string, unknown>;
    let checked = 0;
    for (const [k, expected] of Object.entries(v)) {
      if (NOT_RESULTS.has(k)) continue;
      const key = RENAMED[k] ?? k;
      let got = r[key];
      if (key === "circuitFraction" && got && typeof got === "object") {
        const f = got as { num: number; den: number };
        got = `${f.num}/${f.den}`;
      }
      expect(got, `${v.id} ${key}`).toEqual(expected);
      checked++;
    }
    expect(checked).toBeGreaterThan(15);
    if (v.status !== "OK") {
      // The procedure stopped: nothing after the stop is reported.
      for (const k of ["trueMoon", "lat1", "long1", "arc"]) expect(r[k], `${v.id} ${k}`).toBeUndefined();
    }
  });
  it("evening of B-vectors is the civil day before the Hebrew date", () => {
    for (const v of vectors.visibility) {
      const [y, m, d] = parseHeb(v.heb);
      expect(gregorian(hebrewToEday(y, m, d) + JDN_OF_EDAY_0 - 1), v.id).toBe(v.eve);
    }
  });
});
