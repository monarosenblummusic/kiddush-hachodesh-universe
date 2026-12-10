/**
 * Phase 4 step 1: the checks Lessons 4–10 call (STORYBOARDS 3). Each test states the storyboard's number; the
 * lessons' own `check` lines then hold the same numbers in CI (lessons.test.ts).
 */
import { describe, expect, it } from "vitest";
import { runCheck } from "./checks.ts";
import type { Assertion } from "@khu/lessons";

const run = (fn: string, ...args: (string | number)[]) => {
  const r = runCheck({ fn, args, equals: "__" } as Assertion);
  if (r.actual === undefined) throw new Error(r.message);
  return r.actual as never;
};

describe("Lesson 4: the witnesses", () => {
  it("Pair C's evening, after 29 Kislev 5787 (9 December 2026): first longitude 6.85°, the calculation says not seen", () => {
    const v = run("calendar.visibility", 5787, 9, 30) as Record<string, string>;
    expect(v.verdict).toBe("NOT_VISIBLE");
    expect(run("calendar.firstLongitude", 5787, 9, 30)).toBeCloseTo(6.85, 2);
    expect(run("calendar.eveningOf", "2026-12-09")).toBe("5787-9-30");
  });

  it("the bright edge faces the Sun: on 25 April 2028 it faces down and to the right, toward where the Sun set", () => {
    const c = run("ephemeris.crescent", "2028-04-25") as { brightLimbDeg: number };
    expect(Math.abs(c.brightLimbDeg)).toBeLessThan(90);
  });
});

describe("Lesson 5: the year of the Sun", () => {
  it("noon heights, day lengths and the nearest point", () => {
    expect(run("ephemeris.noonAltitude", "2026-12-21")).toBeCloseTo(34.8, 1);
    expect(run("ephemeris.noonAltitude", "2027-06-21")).toBeCloseTo(81.7, 1);
    expect(run("ephemeris.dayLength", "2026-12-21")).toBeCloseTo(10.1, 1);
    expect(run("ephemeris.dayLength", "2027-06-21")).toBeCloseTo(14.2, 1);
    expect(run("ephemeris.perihelion", 2027)).toBe("2027-01-03");
  });

  it("the three rulers: Shmuel 365 d 6 h, Rav Ada 365 d 5 h 997 p 48 r, the sky 365 d 5 h 48¾ min", () => {
    expect(run("calendar.yearSign", "shmuel")).toBe("365-6-0-0");
    expect(run("calendar.yearSign", "ada")).toBe("365-5-997-48");
    expect(run("ephemeris.tropicalYear", 2026)).toBeCloseTo(365.242188, 6);
    expect(run("ephemeris.yearMinutesOver", "shmuel", 2026)).toBeCloseTo(11.25, 1);
    expect(run("ephemeris.yearMinutesOver", "ada", 2026)).toBeCloseTo(6.67, 1);
  });

  it("the tekufot of 4930 step by 91 days 7½ hours: 5-6-0, 5-13-540, 5-21-0, 6-4-540", () => {
    expect(run("calendar.tekufahStep")).toBe("91-7-540");
    expect(run("calendar.tekufah", 4930, 2)).toBe("5-6-0");
    expect(run("calendar.tekufah", 4930, 3)).toBe("5-13-540");
    expect(run("calendar.tekufah", 4931, 0)).toBe("5-21-0");
    expect(run("calendar.tekufah", 4931, 1)).toBe("6-4-540");
  });
});

describe("Lesson 6: the year of the Moon", () => {
  it("12 months are 354 d 8 h 876 p; Shmuel's year exceeds them by 10 d 21 h 204 p; Pesach laps the year in 33.6 years", () => {
    expect(run("calendar.twelveMonths")).toBe("354-8-876");
    expect(run("calendar.shmuelOverTwelve")).toBe("10-21-204");
    expect(run("ephemeris.seasonLapYears", 2026)).toBeCloseTo(33.6, 1);
  });
});

describe("Lesson 7: the leap year", () => {
  it("the jar with a nineteenth to start gives גו״ח אדז״ט, as isLeap does; empty it gives 9 for 8", () => {
    expect(run("calendar.jar", 1)).toBe("3,6,8,11,14,17,19");
    expect(run("calendar.leapYearsOfCycle")).toBe("3,6,8,11,14,17,19");
    expect(run("calendar.jar", 0)).toBe("3,6,9,11,14,17,19");
  });

  it("235 months; Rav Ada leaves nothing, Shmuel 1 h 485 p, the sky about 2.1 hours", () => {
    expect(run("calendar.cycleMonths")).toBe(235);
    expect(run("calendar.cycleLeftover", "ada")).toBe("0-0-0-0");
    expect(run("calendar.cycleLeftover", "shmuel")).toBe("0-1-485-0");
    expect(run("ephemeris.cycleMinusSkyHours", 2026)).toBeCloseTo(2.1, 1);
  });

  it("the best cycles for our sky: 2, 3, 8, 11, 19, 334 years", () => {
    expect(run("physics.earthCycleYears")).toBe("1,2,3,8,11,19,334");
  });
});

describe("Lesson 8: the fixed calendar", () => {
  it("Rosh Hashanah for the four gates", () => {
    expect(run("calendar.roshHashanah", 5787)).toEqual({ molad: "7-2-1063", rules: "", weekday: 7, civil: "2026-09-12" });
    expect(run("calendar.roshHashanah", 5788)).toMatchObject({ molad: "6-0-572", rules: "ADU", weekday: 7 });
    expect(run("calendar.roshHashanah", 5786)).toMatchObject({ molad: "2-18-187", rules: "ZAKEN", weekday: 3 });
    expect(run("calendar.roshHashanah", 5789)).toMatchObject({ molad: "3-9-368", rules: "GATRAD,ADU", weekday: 5 });
    expect(run("calendar.roshHashanah", 5766)).toMatchObject({ molad: "2-16-876", rules: "BETUTAKPAT", weekday: 3 });
    expect(run("calendar.gateYears", "BETUTAKPAT", 5700, 6100)).toBe("5766,6013");
  });

  it("a gate removed for a thousand years (5001–6000)", () => {
    expect(run("calendar.withoutGate", "GATRAD", 5001, 6000)).toMatchObject({ y356: 34, y382: 0 });
    expect(run("calendar.withoutGate", "BETUTAKPAT", 5001, 6000)).toMatchObject({ y356: 0, y382: 6 });
    const adu = run("calendar.withoutGate", "ADU", 5001, 6000) as Record<string, number>;
    expect(adu.ykFriday).toBeGreaterThan(0);
    expect(adu.ykSunday).toBeGreaterThan(0);
    expect(adu.hoshanaShabbat).toBeGreaterThan(0);
    const all = run("calendar.withoutGate", "NONE", 5001, 6000) as Record<string, number>;
    expect([all.y356, all.y382, all.ykFriday, all.ykSunday, all.hoshanaShabbat]).toEqual([0, 0, 0, 0, 0]);
  });

  it("six year lengths and fourteen keviyot", () => {
    expect(run("calendar.yearLengths", 1, 6000)).toBe("353,354,355,383,384,385");
    expect(run("calendar.keviyot", 1, 6000)).toBe(14);
  });

  it("the fourteen keviyot are the traditional simanim (Tur, Orach Chaim 428)", () => {
    const plain = ["בחג", "בשה", "גכה", "הכז", "השא", "זחא", "זשג"];
    const leap = ["בחה", "בשז", "גכז", "החא", "השג", "זחג", "זשה"];
    expect((run("calendar.keviyotList", 1, 6000) as string).split(",").sort()).toEqual([...plain, ...leap].sort());
    expect(run("calendar.keviyah", 5787)).toBe("זשה");
    expect(run("calendar.keviyah", 5786)).toBe("גכה");
  });

  it("a year's shape: its length, and Cheshvan and Kislev", () => {
    expect(run("calendar.yearShape", 5787)).toEqual({ length: 385, leap: true, kind: "shalem", cheshvan: 30, kislev: 30 });
    expect(run("calendar.yearShape", 5786)).toEqual({ length: 354, leap: false, kind: "kesidran", cheshvan: 29, kislev: 30 });
  });
});

describe("Lesson 9: Birkat HaChamah", () => {
  it("Shmuel's year is 52 weeks and 1¼ days; 28 years make 35 days, five weeks", () => {
    expect(run("calendar.shmuelWeekShift")).toBe("1-6");
    expect(run("calendar.shmuelCycleDays", 28)).toBe(35);
    expect(run("calendar.shmuelCycleDays", 4)).toBe(5);
  });

  it("the years and the mornings", () => {
    expect(run("calendar.birkatYears", 5730, 5800)).toBe("5741,5769,5797");
    expect(run("calendar.birkatMorning", 5741)).toBe("1981-04-08");
    expect(run("calendar.birkatMorning", 5769)).toBe("2009-04-08");
    expect(run("calendar.birkatMorning", 5797)).toBe("2037-04-08");
    expect(run("calendar.eveningOf", "2009-04-08")).toBe("5769-1-15");
  });

  it("Shmuel's tekufah runs 18.4 days after the 2037 equinox, about a day more every 128 years", () => {
    expect(run("ephemeris.marchEquinox", 2037)).toBe("2037-03-20");
    expect(run("ephemeris.shmuelAfterEquinox", 2037)).toBeCloseTo(18.4, 1);
    expect(run("ephemeris.shmuelGapPer128", 2037)).toBeCloseTo(1, 0);
  });

  it("tal u'matar outside Israel: the evening of 4 December, 5 December before a civil leap year, a day later from 2100", () => {
    expect(run("calendar.talUmatar", 5787)).toBe("2026-12-04");
    expect(run("calendar.talUmatar", 5788)).toBe("2027-12-05");
    expect(run("calendar.talUmatar", 5861)).toBe("2100-12-05");
    expect(run("calendar.talUmatar", 5864)).toBe("2103-12-06");
    expect(run("calendar.tekufah", 1, 2)).toBe("4-0-0");
  });
});

describe("Lesson 10: the long view", () => {
  it("Pesach's civil range over three spans", () => {
    expect(run("calendar.pesachRange", 5761, 5860)).toEqual({ first: "03-26", last: "04-25" });
    expect(run("calendar.pesachRange", 6761, 6860)).toEqual({ first: "03-31", last: "04-30" });
    expect(run("calendar.pesachRange", 8761, 8860)).toEqual({ first: "04-09", last: "05-08" });
  });

  it("the civil year is about half a minute long; Rav Ada's drifts a day in 216 years; the molad's month a fraction of a second", () => {
    expect(run("ephemeris.yearMinutesOver", "civil", 2026)).toBeCloseTo(0.45, 1);
    expect(run("ephemeris.yearsPerDay", "ada", 2026)).toBeCloseTo(216, -1);
    const s = run("ephemeris.moladMonthOverSkySeconds") as number;
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(1);
  });
});
