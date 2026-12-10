import { describe, expect, it } from "vitest";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";

type P = { earthLit: number; moonLit: number; earthLux: number };
const phasesAt = (jd: number) => JOURNEY_CHECKS["ephemeris.phasesAt"]!(jd) as unknown as P;

describe("Journey 2's two pictures (Phase 4b)", () => {
  it("agrees with ephemeris.atMolad at the molad of Tishrei 5787", () => {
    const jd = Number(JOURNEY_CHECKS["time.moladJd"]!(5787, 0));
    const m = JOURNEY_CHECKS["ephemeris.atMolad"]!(5787, 0) as unknown as P;
    const p = phasesAt(jd);
    expect(p.earthLit).toBeCloseTo(m.earthLit, 9);
    expect(p.moonLit).toBeCloseTo(m.moonLit, 9);
    expect(p.earthLux).toBeCloseTo(m.earthLux, 9);
  });

  it("the two pictures add up to about a whole all month, and change together", () => {
    const jd0 = Number(JOURNEY_CHECKS["time.moladJd"]!(5787, 0));
    let last = phasesAt(jd0);
    for (let d = 1; d <= 29; d++) {
      const p = phasesAt(jd0 + d);
      expect(p.earthLit + p.moonLit).toBeGreaterThan(99);
      expect(p.earthLit + p.moonLit).toBeLessThan(101);
      // When the Moon grows, the Earth shrinks by nearly the same amount.
      expect(Math.sign(p.moonLit - last.moonLit)).toBe(-Math.sign(p.earthLit - last.earthLit));
      last = p;
    }
  });

  it("the Earth's light on the Moon peaks near the full Earth at tens of full Moons", () => {
    const jd0 = Number(JOURNEY_CHECKS["time.moladJd"]!(5787, 0));
    const p = phasesAt(jd0);
    const fullMoon = Number(JOURNEY_CHECKS["sky.magnitudeToLux"]!(-12.717));
    expect(p.earthLux / fullMoon).toBeGreaterThan(30);
    expect(phasesAt(jd0 + 14.8).earthLux).toBeLessThan(p.earthLux / 20);
  });
});
