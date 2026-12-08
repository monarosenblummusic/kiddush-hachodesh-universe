/**
 * Cross-check against @hebcal/core for years 1–6000 (ARCHITECTURE 12).
 * @hebcal/core is GPL-2.0: it may be imported from *.test.ts files only (CLAUDE.md).
 */
import { describe, expect, it } from "vitest";
import { HDate, Molad } from "@hebcal/core";
import { isLeap, molad, monthLength, monthOrder, roshHashanah, yearLength } from "./index.ts";

/** Hebcal counts days as R.D. (1 = 1 January 1 CE, Gregorian). eday 1 is 1 Tishrei of year 1. */
const EDAY_OF_RD_0 = 1373428;

const FIRST = 1;
const LAST = 6000;

describe(`agrees with @hebcal/core for every year ${FIRST}–${LAST}`, () => {
  it("Rosh Hashanah, leap years, year lengths and every month length", () => {
    const bad: string[] = [];
    for (let y = FIRST; y <= LAST; y++) {
      const rh = roshHashanah(y).eday;
      const hrh = new HDate(1, 7, y).abs() + EDAY_OF_RD_0;
      if (rh !== hrh) bad.push(`${y}: RH ${rh} vs ${hrh}`);
      if (isLeap(y) !== HDate.isLeapYear(y)) bad.push(`${y}: leap`);
      if (yearLength(y) !== HDate.daysInYear(y)) bad.push(`${y}: length`);
      for (const m of monthOrder(y)) {
        if (monthLength(y, m) !== HDate.daysInMonth(m, y)) bad.push(`${y}-${m}: month length`);
      }
    }
    expect(bad).toEqual([]);
  });

  // Hebcal cannot build the molad of year 1 (BaHaRaD falls on its day 0, "before epoch"), so this starts at year 2.
  // Year 1's molad is golden vector A1.
  it("the molad of Tishrei (from year 2)", () => {
    const bad: string[] = [];
    for (let y = 2; y <= LAST; y++) {
      const t = molad(y, 0);
      const day = Math.floor(t / 25920);
      const h = Math.floor((t % 25920) / 1080);
      const p = t % 1080;
      // Hebcal gives civil clock time from midnight; the calendar's hours run from 6 pm.
      const hm = new Molad(y, 7);
      const civilHour = hm.getHour();
      const ourWeekday0 = day % 7;
      const hebcalWeekday0 = (hm.getDow() + (civilHour >= 18 ? 1 : 0)) % 7;
      if (ourWeekday0 !== hebcalWeekday0 || h !== (civilHour + 6) % 24 || p !== hm.getMinutes() * 18 + hm.getChalakim()) {
        bad.push(`${y}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
