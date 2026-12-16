/** U5: comets on two-body orbits from JPL's perihelion elements (docs/U5-PLAN.md section 2). */
import { describe, expect, it } from "vitest";
import { length, sub } from "@khu/frames";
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
    expect(perihelia(h, 2461390.5).nextJd).toBeNull(); // 2061 is 93 years from the 1968 elements
    const e = row("Encke");
    const p = perihelia(e, 2461390.5);
    expect(p.nextJd!).toBeGreaterThan(2461390.5);
    expect(p.nextJd! - 2461390.5).toBeLessThan(e.periodDays!);
  });

  it("is active inside 5 AU only, about 1 at 1 AU", () => {
    expect(activity(5.2)).toBe(0);
    expect(activity(1)).toBeCloseTo(1, 9);
    expect(activity(0.3)).toBeGreaterThan(3);
  });
});
