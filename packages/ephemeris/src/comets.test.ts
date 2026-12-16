/** U5: comets on two-body orbits from JPL's perihelion elements (docs/U5-PLAN.md section 2). */
import { describe, expect, it } from "vitest";
import { length, sub } from "@khu/frames";
import { COMET_RETURNS, COMET_RETURNS_FROM_JD, COMET_RETURNS_TO_JD } from "./data/cometReturns.data.ts";
import { COMET_IDS, activity, aphelionAu, cometHelio, cometRow, cometTag, inPlane, perihelia } from "./comets.ts";
import { position } from "./bodies.ts";

const row = (id: string) => cometRow(id)!;

describe("comets (U5)", () => {
  it("has the fourteen comets of the plan", () => {
    expect(COMET_IDS).toHaveLength(14);
    expect(COMET_IDS).toContain("SwiftTuttle");
  });

  it("is at its perihelion distance at its perihelion time, ellipse or hyperbola", () => {
    for (const id of COMET_IDS) {
      const r = row(id);
      expect(length(cometHelio(r, r.tpJd)), id).toBeCloseTo(r.qAu, 9);
    }
  });

  it("places Halley where the body table's Halley (same JPL orbit, other elements) is, within 0.001 AU, in 1986", () => {
    const jd = 2446470.5;
    const sun = position("Sun", jd);
    const b = position("Halley", jd);
    const d = length(sub(cometHelio(row("Halley"), jd), { x: b.x - sun.x, y: b.y - sun.y, z: b.z - sun.z }));
    expect(d).toBeLessThan(0.001);
  });

  it("is continuous across e = 1: a near-parabola and the same orbit as a slight hyperbola agree near perihelion", () => {
    for (const dt of [-30, -1, 0.5, 20]) {
      const a = inPlane(0.4, 0.99999, dt);
      const b = inPlane(0.4, 1.00001, dt);
      expect(Math.hypot(a.x - b.x, a.y - b.y), String(dt)).toBeLessThan(1e-4);
    }
  });

  it("states periods and farthest distances: Encke 3.30 years; Halley 35 AU; Tsuchinshan–ATLAS has no farthest point", () => {
    expect(row("Encke").periodDays! / 365.25).toBeCloseTo(3.3, 1);
    expect(aphelionAu(row("Halley"))!).toBeGreaterThan(34);
    expect(aphelionAu(row("Halley"))!).toBeLessThan(36);
    expect(aphelionAu(row("TsuchinshanAtlas"))).toBeNull();
    expect(row("TsuchinshanAtlas").periodDays).toBeNull();
  });

  it("tags a place far from its elements' epoch an Illustration, and gives the next return only near the epoch", () => {
    const h = row("Halley");
    expect(cometTag(h, h.epochJd + 10 * 365.25)).toBe("real-approx");
    expect(cometTag(h, h.epochJd + 60 * 365.25)).toBe("illustration");
    const e = row("Encke");
    const p = perihelia(e, 2461390.5);
    expect(p.nextJd!).toBeGreaterThan(2461390.5);
    expect(p.nextJd! - 2461390.5).toBeLessThan(e.periodDays!);
  });

  // U5 audit B2: the next return comes from JPL Horizons' dates, not from adding whole periods.
  it("gives each next return from 16 December 2026 as JPL Horizons has it (the audit's table)", () => {
    const today = 2461390.5;
    const next = (id: string) => civil(perihelia(row(id), today).nextJd!);
    expect(next("Tempel1")).toBe("2028-02-12");
    expect(next("ChuryumovGerasimenko")).toBe("2028-04-09");
    expect(next("GiacobiniZinner")).toBe("2031-08-30");
    expect(next("Encke")).toBe("2027-02-10");
    expect(next("TempelTuttle")).toBe("2031-05-20");
    expect(next("Wild2")).toBe("2029-05-14");
    expect(next("Hartley2")).toBe("2030-04-05");
    expect(next("Halley")).toBe("2061-07-28");
  });

  it("works out no return outside 1985-2076, none for a comet not listed, and lists every return in that span", () => {
    expect(perihelia(row("Halley"), 2480000.5).nextJd).toBeNull();
    expect(perihelia(row("Halley"), 2440000.5).nextJd).toBeNull();
    expect(perihelia(row("SwiftTuttle"), 2461390.5).nextJd).toBeNull();
    expect(perihelia(row("PonsBrooks"), 2461390.5).nextJd).toBeNull(); // 2095 is past the span
    expect(civil(perihelia(row("Halley"), 2446400.5).nextJd!)).toBe("1986-02-09");
    // Re-audit N2: Swift–Tuttle's 1992 return is in the span, so it is listed.
    expect(civil(perihelia(row("SwiftTuttle"), 2447892.5).nextJd!)).toBe("1992-12-12");
    for (const [id, list] of Object.entries(COMET_RETURNS)) {
      const r = row(id);
      expect(r.periodDays! / 365.25).toBeLessThan(200);
      for (let k = 1; k < list.length; k++) {
        const gap = list[k]! - list[k - 1]!;
        expect(gap / r.periodDays!).toBeGreaterThan(0.85);
        expect(gap / r.periodDays!).toBeLessThan(1.2);
      }
      expect(list[0]! - COMET_RETURNS_FROM_JD).toBeLessThan(r.periodDays! * 1.2);
      expect(COMET_RETURNS_TO_JD - list[list.length - 1]!).toBeLessThan(r.periodDays! * 1.2);
    }
  });

  it("is active inside 5 AU only, about 1 at 1 AU", () => {
    expect(activity(5.2)).toBe(0);
    expect(activity(1)).toBeCloseTo(1, 9);
    expect(activity(0.3)).toBeGreaterThan(3);
  });
});

function civil(jd: number): string {
  // Julian day to a Gregorian date (UTC; TDB differs by about a minute), for the tests above.
  const z = Math.floor(jd + 0.5), a = Math.floor((z - 1867216.25) / 36524.25), b = z + 1 + a - Math.floor(a / 4) + 1524;
  const c = Math.floor((b - 122.1) / 365.25), d = Math.floor(365.25 * c), e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e), month = e < 14 ? e - 1 : e - 13, year = month > 2 ? c - 4716 : c - 4715;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
