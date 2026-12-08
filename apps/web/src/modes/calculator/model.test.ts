import { describe, expect, it } from "vitest";
import { calculatorModel, eveningSearchStartJd, hebrewFromCivil, signOf } from "./model.ts";
import { formatChalakimTime } from "./format.ts";

describe("calculator model", () => {
  it("2 Iyar 4938: the Rambam's worked example, every step present and in order", () => {
    const c = calculatorModel({ y: 4938, m: 2, d: 2 });
    expect(c.date).toMatchObject({ eday: 1803436, weekday: 6, jdn: 2151433 });
    expect(c.visibility.kind).toBe("computed");
    if (c.visibility.kind !== "computed") return;
    const ids = c.visibility.steps.map((s) => s.id);
    // SPEC 4.10, in the order of the calculation.
    expect(ids).toEqual([
      "N", "meanSun", "apogee", "sunCourse", "sunEq", "trueSun",
      "meanMoonSunset", "seasonalAdj", "meanMoon", "meanCourse",
      "elong", "dblElong", "courseAdd", "correctCourse", "moonEq", "trueMoon",
      "meanNode", "node", "latCourse", "lat1",
      "long1", "moonSign", "long2", "lat2", "circuitFraction", "circuit", "long3", "fourthFraction", "adj4", "long4", "geo", "arc",
      "stage", "verdict",
    ]);
    const v = Object.fromEntries(c.visibility.steps.map((s) => [s.id, s.value]));
    expect(v.N).toBe("29");
    expect(v.meanSun).toBe("35°38′33″");
    expect(v.trueSun).toBe("37°08′33″");
    expect(v.trueMoon).toBe("48°35′39″");
    expect(v.lat1).toBe("−3°53′");
    expect(v.long1).toBe("11°27′");
    expect(v.circuitFraction).toBe("1/4");
    expect(v.arc).toBe("11°11′");
    expect(v.verdict).toBe("VISIBLE");
    expect(v.stage).toBe("LIMITS");
    // Every step names its source in the Rambam.
    for (const s of c.visibility.steps) expect(s.source, s.id).toMatch(/^\d+(:\d+)?/);
  });

  it("an evening before the epoch is not computed", () => {
    const c = calculatorModel({ y: 4938, m: 1, d: 2 });
    expect(c.visibility.kind).toBe("beforeEpoch");
  });

  it("an out-of-range evening stops where the spec stops (B15, B16)", () => {
    const b15 = calculatorModel({ y: 5787, m: 7, d: 16 });
    expect(b15.visibility.kind).toBe("computed");
    if (b15.visibility.kind !== "computed") return;
    const ids = b15.visibility.steps.map((s) => s.id);
    expect(ids).toContain("elong");
    expect(ids).not.toContain("trueMoon");
    expect(b15.visibility.result.status).toBe("MOON_BEHIND_SUN");
  });

  it("the month's molad and the year's structure", () => {
    const c = calculatorModel({ y: 5787, m: 8, d: 1 });
    expect(c.molad).toMatchObject({ k: 1, sign: "1-15-776" });
    expect(c.year.length).toBe(385);
    expect(c.year.type).toBe("shalem");
    expect(c.year.roshHashanah.rules).toEqual([]);
    expect(c.year.months).toHaveLength(13);
    expect(c.tekufot.shmuel.map((t) => t.q)).toEqual([0, 1, 2, 3]);
    expect(c.tekufot.ada).toHaveLength(4);
    expect(c.tekufot.shmuel[0]).toMatchObject({ sign: "4-21-0", eday: 2113324 });
    expect(c.tekufot.ada[0]).toMatchObject({ sign: "7-11-817", regaim: 38 });
    expect(c.talUmatar.eday).toBe(2113383);
    expect(c.birkatHachamah).toBeNull();
  });

  it("Birkat HaChamah years are marked", () => {
    expect(calculatorModel({ y: 5769, m: 1, d: 14 }).birkatHachamah).toEqual({ eday: 2106933 });
  });

  it("a civil date gives the Hebrew date of its daytime", () => {
    // Before 15 October 1582 civil dates are Julian (ARCHITECTURE 3). 2 Iyar 4938 is 28 April 1178 proleptic
    // Gregorian (SPEC 8.3 D2), which is 21 April 1178 Julian.
    expect(hebrewFromCivil({ year: 1178, month: 4, day: 21 })).toEqual({ y: 4938, m: 2, d: 2 });
    expect(hebrewFromCivil({ year: 2026, month: 9, day: 12 })).toEqual({ y: 5787, m: 7, d: 1 });
    expect(hebrewFromCivil({ year: 2026, month: 12, day: 9 })).toEqual({ y: 5787, m: 9, d: 29 });
  });

  it("sun signs", () => {
    expect(signOf(48 * 3600 + 36 * 60)).toEqual({ sign: 1, within: 18 * 3600 + 36 * 60 });
  });

  it("searches for the evening's sunset from the morning of the civil day before", () => {
    // 2 Iyar 4938 begins on the evening of JDN 2151432 (20 April 1178 Julian, 27 April proleptic Gregorian).
    expect(eveningSearchStartJd(1803436)).toBe(2151432 - 0.25);
  });
});

describe("F1: Hebrew year 1 (Phase 2 audit)", () => {
  it("builds the model for 1 Tishrei of year 1, where tekufat Tishrei falls before eday 0", () => {
    const c = calculatorModel({ y: 1, m: 7, d: 1 });
    expect(c.tekufot.shmuel[0]!.eday).toBeLessThan(0);
    // −301,320 chalakim: 12 days before eday 0, at 9 hours 438 chalakim … written as a weekday-hours-chalakim siman.
    expect(c.tekufot.shmuel[0]!.sign).toMatch(/^[1-7]-\d{1,2}-\d{1,4}$/);
    expect(c.tekufot.shmuel[0]!.hebrew).toBeNull();
    expect(c.visibility.kind).toBe("beforeEpoch");
  });
  it("formats negative calendar moments with a floored day", () => {
    expect(formatChalakimTime(-1)).toBe("7-23-1079");
  });
});
