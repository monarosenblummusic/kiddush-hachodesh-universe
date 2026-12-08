import { describe, expect, it } from "vitest";
import { jdFromCivil } from "@khu/time";
import { JD_MAX, JD_MIN, RATES, advance, createClock, dataQuality, setRate } from "./clock.ts";

describe("the clock (ARCHITECTURE 3)", () => {
  it("offers rates from real time to a century per second", () => {
    expect(RATES[0]!.daysPerSecond).toBe(1 / 86400);
    expect(RATES.at(-1)!.daysPerSecond).toBe(36525);
    for (let i = 1; i < RATES.length; i++) expect(RATES[i]!.daysPerSecond).toBeGreaterThan(RATES[i - 1]!.daysPerSecond);
  });

  it("does not move while paused", () => {
    const c = createClock(2461383.5);
    expect(advance(c, 1).jd).toBe(2461383.5);
  });

  it("advances by rate × real seconds, forwards or backwards", () => {
    const c = { ...createClock(2461383.5), playing: true, rate: 1 };
    expect(advance(c, 0.05).jd).toBeCloseTo(2461383.55, 10);
    expect(advance({ ...c, rate: -1 }, 0.05).jd).toBeCloseTo(2461383.45, 10);
  });

  it("caps a long real-time gap (a hidden tab) at a tenth of a second", () => {
    const c = { ...createClock(2461383.5), playing: true, rate: 1 };
    expect(advance(c, 30).jd).toBeCloseTo(2461383.6, 10);
  });

  it("stops at the edges of the data and pauses", () => {
    const c = { ...createClock(JD_MAX - 1), playing: true, rate: 36525 };
    const d = advance(c, 0.1);
    expect(d.jd).toBe(JD_MAX);
    expect(d.playing).toBe(false);
    const e = advance({ ...createClock(JD_MIN + 1), playing: true, rate: -36525 }, 0.1);
    expect(e.jd).toBe(JD_MIN);
  });

  it("keeps the direction when the speed changes", () => {
    const c = { ...createClock(2461383.5), rate: -1 };
    expect(setRate(c, 365.25).rate).toBe(-365.25);
  });

  it("labels how far the real data can be trusted", () => {
    expect(dataQuality(jdFromCivil({ year: 2026, month: 12, day: 8 }))).toBe("real");
    expect(dataQuality(jdFromCivil({ year: 1178, month: 4, day: 28 }))).toBe("approximate");
    expect(dataQuality(jdFromCivil({ year: 2500, month: 1, day: 1 }))).toBe("approximate");
  });
});
