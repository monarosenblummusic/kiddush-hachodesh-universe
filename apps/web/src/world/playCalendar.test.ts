/** U6 step 1 (docs/U5-PLAN.md section 5, STATUS "U6 build plan"): the Next event buttons and the three counters. */
import { describe, expect, it } from "vitest";
import { JERUSALEM, equinox, nextNewMoon, sunset } from "@khu/ephemeris";
import { BAHARAD, MONTH, roshHashanah, JDN_OF_EDAY_0 } from "@khu/calendar";
import { chalakimFromJd, civilFromJd, jdFromCivil } from "@khu/time";
import { EVENT_KINDS, PlayCounters, nextEvent } from "./playCalendar.ts";

const START = jdFromCivil({ year: 2026, month: 12, day: 16 }) + 0.5; // 16 December 2026, 12:00 UT

describe("Next event (U6 step 1)", () => {
  it("has five kinds, in the order of the buttons", () => {
    expect(EVENT_KINDS).toEqual(["sunset", "newMoon", "molad", "season", "roshHashanah"]);
  });

  it("the next sunset is Jerusalem's, after the moment asked, the same as the ephemeris gives", () => {
    const e = nextEvent("sunset", START)!;
    expect(e.jd).toBeCloseTo(sunset(START, JERUSALEM)!, 9);
    expect(e.jd).toBeGreaterThan(START);
    expect(e.jd - START).toBeLessThan(1);
    // Asked again at the event, it moves on to the next evening.
    expect(nextEvent("sunset", e.jd)!.jd - e.jd).toBeGreaterThan(0.99);
  });

  it("the next new Moon is the real one; the next molad is the Rambam's, a whole number of months from BaHaRaD", () => {
    const m = nextEvent("newMoon", START)!;
    expect(m.jd).toBeCloseTo(nextNewMoon(START), 9);
    const d = nextEvent("molad", START)!;
    expect(d.jd).toBeGreaterThan(START);
    const k = (chalakimFromJd(d.jd) - BAHARAD) / MONTH;
    expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
    expect(d.jd - START).toBeLessThanOrEqual(29.531);
    // The molad and the real new Moon of the same month lie within a day of each other here.
    expect(Math.abs(d.jd - m.jd)).toBeLessThan(1);
    expect(d.tag).toBe("rambam");
    expect(m.tag).toBe("real");
  });

  it("the next season is the December solstice of 2026, then the March equinox of 2027", () => {
    const s = nextEvent("season", START)!;
    expect(s.jd).toBeCloseTo(equinox(2026, "december"), 9);
    expect(s.which).toBe("december");
    const t = nextEvent("season", s.jd)!;
    expect(t.jd).toBeCloseTo(equinox(2027, "march"), 9);
    expect(t.which).toBe("march");
  });

  it("the next Rosh Hashanah is the sunset in Jerusalem that begins 1 Tishrei 5788 (U6-A3)", () => {
    const r = nextEvent("roshHashanah", START)!;
    const jdn = roshHashanah(5788).eday + JDN_OF_EDAY_0;
    // The evening before the day whose daytime is that JDN.
    const c = civilFromJd(r.jd);
    const dayBefore = civilFromJd(jdn - 1);
    expect([c.year, c.month, c.day]).toEqual([dayBefore.year, dayBefore.month, dayBefore.day]);
    expect(r.jd).toBeCloseTo(sunset(jdn - 1.5, JERUSALEM)!, 9);
    expect(r.year).toBe(5788);
    expect(r.tag).toBe("rambam");
  });
});

describe("the counters (U6-A5)", () => {
  it("count 365 sunsets, 13 new Moons (7 January to 27 December) and one March equinox over the year from 1 January 2027", () => {
    const from = jdFromCivil({ year: 2027, month: 1, day: 1 });
    const c = new PlayCounters(from);
    // In steps, as the clock moves.
    for (let jd = from; jd <= from + 365; jd += 3.7) c.at(jd);
    const n = c.at(from + 365);
    expect(n.days).toBe(365);
    expect(n.months).toBe(13);
    expect(n.years).toBe(1);
  });

  it("count back the same way when the clock runs backwards, and start again at zero on reset", () => {
    const from = jdFromCivil({ year: 2027, month: 1, day: 1 });
    const c = new PlayCounters(from);
    c.at(from + 100);
    const back = c.at(from - 30);
    expect(back.days).toBe(-30);
    expect(back.months).toBeLessThanOrEqual(-1);
    expect(back.months).toBeGreaterThanOrEqual(-2);
    c.reset(from + 10);
    expect(c.at(from + 10)).toEqual({ days: 0, months: 0, years: 0 });
  });
});
