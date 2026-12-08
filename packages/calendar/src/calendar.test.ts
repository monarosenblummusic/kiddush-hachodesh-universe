/** Arithmetic identities (SPEC-RAMBAM 8.1), rule edges, and input checks. */
import { describe, expect, it } from "vitest";
import {
  BAHARAD,
  DAY,
  EPOCH_EDAY,
  HOUR,
  MONTH,
  REGAIM_PER_CHELEK,
  SHMUEL_YEAR,
  ADA_YEAR_REGAIM,
  birkatHachamah,
  daysFromEpoch,
  edayToHebrew,
  hebrewToEday,
  isLeap,
  molad,
  monthLength,
  monthOrder,
  monthsBefore,
  roshHashanah,
  splitChalakim,
  tekufaAda,
  tekufaShmuel,
  visibility,
  yearLength,
  yearStructure,
  yearType,
} from "./index.ts";

const dhp = (d: number, h: number, p: number) => d * DAY + h * HOUR + p;

describe("8.1 arithmetic identities", () => {
  it("I1 month mod a week is 1-12-793", () => expect(MONTH % (7 * DAY)).toBe(dhp(1, 12, 793)));
  it("I2 twelve months", () => expect(12 * MONTH).toBe(dhp(354, 8, 876)));
  it("I3 thirteen months", () => expect(13 * MONTH).toBe(dhp(383, 21, 589)));
  it("I4 a 19-year cycle mod a week", () => expect((235 * MONTH) % (7 * DAY)).toBe(dhp(2, 16, 595)));
  it("I5 Shmuel year minus 12 months", () => expect(SHMUEL_YEAR - 12 * MONTH).toBe(dhp(10, 21, 204)));
  it("I6 19 Shmuel years minus 235 months", () => expect(19 * SHMUEL_YEAR - 235 * MONTH).toBe(dhp(0, 1, 485)));
  it("I7 19 Rav Ada years equal 235 months", () => expect(19 * ADA_YEAR_REGAIM - 235 * MONTH * REGAIM_PER_CHELEK).toBe(0));
  it("I8 Rav Ada year minus 12 months", () =>
    expect(ADA_YEAR_REGAIM - 12 * MONTH * REGAIM_PER_CHELEK).toBe(dhp(10, 21, 121) * REGAIM_PER_CHELEK + 48));
  it("I9 molad 1-17-107 plus one month is 3-5-900", () => {
    const s = splitChalakim(dhp(0, 17, 107) + MONTH);
    expect([s.weekday, s.hours, s.chalakim]).toEqual([3, 5, 900]);
  });
  it("constants", () => {
    expect([HOUR, DAY, MONTH, BAHARAD]).toEqual([1080, 25920, 765433, 31524]);
    expect(molad(1, 0)).toBe(BAHARAD);
  });
});

describe("Part A details", () => {
  it("leap years are 3, 6, 8, 11, 14, 17, 19 of each cycle", () => {
    const leaps = [];
    for (let y = 1; y <= 19; y++) if (isLeap(y)) leaps.push(y);
    expect(leaps).toEqual([3, 6, 8, 11, 14, 17, 19]);
    expect(isLeap(5787)).toBe(true);
  });
  it("monthsBefore counts 71,563 months to Tishrei 5787 (STORYBOARDS lesson 2)", () => {
    expect(monthsBefore(5787)).toBe(71563);
    expect(monthsBefore(1)).toBe(0);
  });
  it("molad of Cheshvan 5787 is 1-15-776 (STORYBOARDS lesson 2)", () => {
    const s = splitChalakim(molad(5787, 1));
    expect([s.weekday, s.hours, s.chalakim]).toEqual([1, 15, 776]);
  });
  it("Rosh Hashanah is never Sunday, Wednesday or Friday, and lengths are legal, years 1–6000", () => {
    for (let y = 1; y <= 6000; y++) {
      expect([0, 3, 5]).not.toContain(roshHashanah(y).eday % 7);
      expect(isLeap(y) ? [383, 384, 385] : [353, 354, 355]).toContain(yearLength(y));
    }
  });
  it("molad zaken threshold is inclusive at 18 hours", () => {
    // Find a year whose molad is at least 18 hours: the ZAKEN rule must be listed.
    for (let y = 1; y <= 400; y++) {
      const p = molad(y, 0) % DAY;
      const rules = roshHashanah(y).rules;
      expect(rules.includes("ZAKEN")).toBe(p >= 18 * HOUR);
    }
  });
  it("months run Tishrei first, with Adar II only in a leap year", () => {
    expect(monthOrder(5786)).toEqual([7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6]);
    expect(monthOrder(5787)).toEqual([7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6]);
  });
  it("year types and Cheshvan/Kislev lengths", () => {
    // 5787: 385 (leap, shalem). 5786: 354 (kesidran). 6000: 353 (chaser).
    expect(yearType(5787)).toBe("shalem");
    expect(yearType(5786)).toBe("kesidran");
    expect(yearType(6000)).toBe("chaser");
    expect([monthLength(5787, 8), monthLength(5787, 9)]).toEqual([30, 30]);
    expect([monthLength(5786, 8), monthLength(5786, 9)]).toEqual([29, 30]);
    expect([monthLength(6000, 8), monthLength(6000, 9)]).toEqual([29, 29]);
    expect([monthLength(5787, 12), monthLength(5787, 13), monthLength(5786, 12)]).toEqual([30, 29, 29]);
  });
  it("yearStructure lists every month with its first day, and adds up", () => {
    const s = yearStructure(5787);
    expect(s.year).toBe(5787);
    expect(s.leap).toBe(true);
    expect(s.length).toBe(385);
    expect(s.type).toBe("shalem");
    expect(s.roshHashanah.eday).toBe(2113299);
    expect(s.months.map((m) => m.m)).toEqual(monthOrder(5787));
    expect(s.months[0]).toEqual({ m: 7, k: 0, firstEday: 2113299, length: 30, molad: molad(5787, 0) });
    expect(s.months.reduce((a, m) => a + m.length, 0)).toBe(385);
    const nisan = s.months.find((m) => m.m === 1)!;
    expect(nisan.k).toBe(7);
    expect(nisan.firstEday).toBe(hebrewToEday(5787, 1, 1));
  });
  it("round-trips every day of years 4937–4940 and 5780–5800", () => {
    for (const [a, b] of [[4937, 4940], [5780, 5800]] as const) {
      for (let e = roshHashanah(a).eday; e < roshHashanah(b + 1).eday; e++) {
        const h = edayToHebrew(e);
        expect(hebrewToEday(h.y, h.m, h.d)).toBe(e);
      }
    }
  });
  it("edayToHebrew reaches year 1", () => {
    expect(edayToHebrew(1)).toEqual({ y: 1, m: 7, d: 1 });
    expect(edayToHebrew(355)).toEqual({ y: 1, m: 6, d: 29 });
  });
  it("refuses impossible input", () => {
    expect(() => hebrewToEday(5786, 13, 1)).toThrow(RangeError); // no Adar II in a regular year
    expect(() => hebrewToEday(5786, 8, 30)).toThrow(RangeError); // Cheshvan 5786 has 29 days
    expect(() => hebrewToEday(5786, 1, 0)).toThrow(RangeError);
    expect(() => hebrewToEday(0, 7, 1)).toThrow(RangeError);
    expect(() => hebrewToEday(5786.5, 7, 1)).toThrow(RangeError);
    expect(() => edayToHebrew(0)).toThrow(RangeError);
    expect(() => molad(0, 0)).toThrow(RangeError);
    expect(() => monthLength(5786, 14)).toThrow(RangeError);
  });
});

describe("tekufot", () => {
  it("four Rav Ada quarters make one year exactly", () => {
    expect(tekufaAda(5787, 2) + 4 * (tekufaAda(5787, 3) - tekufaAda(5787, 2))).toBe(tekufaAda(5788, 2));
  });
  it("19 Rav Ada years later the tekufah is 235 months later", () => {
    const r = tekufaAda(5788, 2) - tekufaAda(5769, 2);
    expect(r).toBe(235 * MONTH * REGAIM_PER_CHELEK);
  });
  it("Birkat HaChamah: years 5769 and 5797, on Wednesday", () => {
    expect(birkatHachamah(5769)).toEqual({ eday: 2106933 });
    expect(birkatHachamah(5797)).not.toBeNull();
    expect(birkatHachamah(5787)).toBeNull();
    const e = birkatHachamah(5797)!.eday;
    expect(e % 7).toBe(3);
    expect(tekufaShmuel(5797, 2) % DAY).toBe(0);
  });
});

describe("Part B details", () => {
  it("EPOCH_EDAY is 3 Nisan 4938", () => {
    expect(EPOCH_EDAY).toBe(1803407);
    expect(hebrewToEday(4938, 1, 3)).toBe(EPOCH_EDAY);
    expect(daysFromEpoch(4938, 2, 2)).toBe(29);
  });
  it("refuses dates before the epoch", () => {
    expect(() => visibility(4938, 1, 2)).toThrow(RangeError);
    expect(() => daysFromEpoch(4938, 1, 2)).toThrow(RangeError);
  });
  it("8.7: the Rambam's own figures for 14 Tammuz 4938 (end of chapter 13)", () => {
    const r = visibility(4938, 4, 14);
    expect(r.N).toBe(100);
    expect(r.meanSun).toBe(105 * 3600 + 37 * 60 + 25);
    expect(Math.floor(r.apogee / 60)).toBe(86 * 3600 + 45 * 60 + 23);
    expect(r.sunCourseDeg).toBe(19);
    expect(r.sunEq).toBe(-38 * 60);
    expect(r.trueSun).toBe(104 * 3600 + 59 * 60 + 25);
  });
  it("8.7: the Rambam's own figures for 2 Iyar 4938 (ends of chapters 15–17)", () => {
    const r = visibility(4938, 2, 2);
    const dm = (d: number, m: number, s = 0) => d * 3600 + m * 60 + s;
    expect(r.elong).toBe(dm(17, 58, 6));
    expect(r.dblElong).toBe(dm(35, 56, 12));
    expect(r.courseAdd).toBe(5);
    expect(r.correctCourseDeg).toBe(108);
    expect(r.moonEq).toBe(-dm(5, 1));
    expect(r.trueMoonMin).toBe(dm(48, 36)); // 18°36′ of Taurus
    expect(r.trueSunMin).toBe(dm(37, 9)); // 7°09′ of Taurus
    expect(r.meanNode).toBe(dm(182, 29, 37));
    expect(r.node).toBe(dm(177, 30, 23));
    expect(r.latCourse).toBe(dm(231, 6));
    expect(r.lat1).toBe(-dm(3, 53));
    expect(r.long1).toBe(dm(11, 27));
    expect(r.long2).toBe(dm(10, 27));
    expect(r.lat2).toBe(-dm(4, 3));
    expect(r.circuit).toBe(dm(1, 1));
    expect(r.long3).toBe(dm(11, 28));
    expect(r.fourthFraction).toEqual({ num: 1, den: 5 });
    expect(r.adj4).toBe(dm(2, 18));
    expect(r.long4).toBe(dm(13, 46));
    expect(r.geo).toBe(-dm(2, 35));
    expect(r.arc).toBe(dm(11, 11));
    expect(r.verdict).toBe("VISIBLE");
  });
});

describe("F2: callers cannot corrupt the engine's tables (Phase 2 audit)", () => {
  it("mutating a returned fraction does not change later results", () => {
    const a = visibility(4938, 2, 2);
    try {
      a.circuitFraction!.num = 99;
      a.fourthFraction!.den = 99;
    } catch {
      // A frozen object may throw in strict mode; either way the engine must be unaffected.
    }
    const b = visibility(4938, 2, 2);
    expect(b.circuitFraction).toEqual({ num: 1, den: 4 });
    expect(b.fourthFraction).toEqual({ num: 1, den: 5 });
    expect(b.circuit).toBe(61 * 60);
    expect(b.adj4).toBe(138 * 60);
  });
  it("the tables themselves are frozen", async () => {
    const m = await import("./index.ts");
    for (const t of [m.SUN_EQ, m.MOON_EQ, m.LATITUDE, m.LONGITUDE_PARALLAX, m.LATITUDE_PARALLAX, m.FOURTH_FRACTION, m.CIRCUIT_FRACTION, m.COURSE_ADD, m.SEASONAL, m.LIMITS]) {
      expect(Object.isFrozen(t)).toBe(true);
      for (const row of t as readonly unknown[]) if (typeof row === "object" && row !== null) expect(Object.isFrozen(row)).toBe(true);
    }
    for (const [, f] of m.CIRCUIT_FRACTION) expect(Object.isFrozen(f)).toBe(true);
  });
});
