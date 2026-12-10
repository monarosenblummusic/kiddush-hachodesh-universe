import { describe, expect, it } from "vitest";
import { isLeap } from "@khu/calendar";
import { civilFromJd } from "@khu/time";
import { RIBBON_FIRST_YEAR, RIBBON_SAMPLES, RIBBON_WIDEN, RIBBON_YEARS, daysFromEquinox, ribbon, ribbonFacts, ribbonMonths } from "./calendarRibbon.ts";

// Lesson 10 beat 6 (Phase 4b): the calendar ribbon wound round the Earth's orbit.
describe("the calendar ribbon round the orbit", () => {
  it("is one machzor: years 5777–5795, the first of the cycle, 235 months, 7 added", () => {
    expect((RIBBON_FIRST_YEAR - 1) % 19).toBe(0);
    const m = ribbonMonths();
    expect(m).toHaveLength(235);
    expect(m.filter((x) => x.kind === "added").map((x) => x.y)).toEqual(Array.from({ length: RIBBON_YEARS }, (_, i) => RIBBON_FIRST_YEAR + i).filter(isLeap));
    expect(m.filter((x) => x.kind === "nisan")).toHaveLength(19);
  });

  it("its months follow each other with no gap, each 29 or 30 days", () => {
    const m = ribbonMonths();
    for (let i = 0; i + 1 < m.length; i++) expect(m[i]!.endJd).toBe(m[i + 1]!.startJd);
    for (const x of m) expect([29, 30]).toContain(Math.round(x.endJd - x.startJd));
  });

  it("each band lies on the Earth's orbit, widened by at most RIBBON_WIDEN, and joins the next", () => {
    const r = ribbon();
    expect(r.bands).toHaveLength(235);
    for (const [i, b] of r.bands.entries()) {
      expect(b).toHaveLength(RIBBON_SAMPLES + 1);
      for (const p of b) {
        const d = Math.hypot(p.x, p.y, p.z);
        expect(d).toBeGreaterThan(0.98);
        expect(d).toBeLessThan(1.02 * (1 + RIBBON_WIDEN));
        expect(Math.abs(p.z)).toBeLessThan(0.001); // in the ecliptic
      }
      const next = r.bands[i + 1];
      if (next) expect(Math.hypot(b[RIBBON_SAMPLES]!.x - next[0]!.x, b[RIBBON_SAMPLES]!.y - next[0]!.y)).toBeLessThan(1e-9);
    }
  });

  it("1 Nisan keeps near the spring equinox all cycle: from 7 days before it to 20 days after (PHASE4B-AUDIT B1)", () => {
    const f = ribbonFacts();
    expect(f.nisanEarliestDays).toBeCloseTo(-7.4, 1);
    expect(f.nisanLatestDays).toBeCloseTo(19.86, 1);
    // 1 Nisan 5787 begins on the evening of 7 April 2027 (Hebcal), 18 days after the equinox of 20 March, at 15:39 UT
    // by the app's own clock (jdFromChalakim), as Fable's independent calendar has it (PHASE4B-AUDIT B1).
    const n5787 = ribbonMonths().find((m) => m.y === 5787 && m.m === 1)!;
    const c = civilFromJd(n5787.startJd);
    expect([c.year, c.month, c.day, c.hour, c.minute]).toEqual([2027, 4, 7, 15, 39]);
    expect(daysFromEquinox(n5787.startJd)).toBeGreaterThan(17);
    expect(daysFromEquinox(n5787.startJd)).toBeLessThan(19);
  });
});
