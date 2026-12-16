/** U5: the comets as drawn (docs/U5-PLAN.md section 2). */
import { describe, expect, it } from "vitest";
import { cometHelio, cometRow, cometVelocity } from "@khu/ephemeris";
import { dot, length, normalize, sub } from "@khu/frames";
import { ION_MAX_AU, allTails, cometsAt, cometsShown, headShown, orbitPoints, tailPoints } from "./comets.ts";

const NOW = 2461390.5; // 16 December 2026

describe("comets as drawn (U5)", () => {
  it("draws Halley's head in 1986 but not now, 58 years from its 1968 elements", () => {
    const h = cometRow("Halley")!;
    expect(headShown(h, 2446470.5)).toBe(true);
    expect(headShown(h, NOW)).toBe(false);
  });

  it("puts each orbit line through the comet's perihelion place, and closes Halley's ring inside 40 AU", () => {
    for (const id of ["Halley", "Encke", "HaleBopp", "TsuchinshanAtlas"]) {
      const r = cometRow(id)!;
      const o = orbitPoints(r, 256);
      const at = cometHelio(r, r.tpJd);
      const nearest = Math.min(...o.points.map((p) => length(sub(p, at))));
      expect(nearest, id).toBeLessThan(1e-9);
      for (const p of o.points) expect(length(p), id).toBeLessThanOrEqual(40 + 1e-6);
    }
    expect(orbitPoints(cometRow("Halley")!).closed).toBe(true);
    expect(orbitPoints(cometRow("HaleBopp")!).closed).toBe(false);
  });

  it("points the gas tail straight away from the Sun and bends the dust tail behind the motion", () => {
    const r = cometRow("Halley")!;
    const jd = 2446470.5;
    const p = cometHelio(r, jd);
    const v = cometVelocity(r, jd);
    const pts = tailPoints(p, v);
    const ion = pts.filter((x) => x.kind === "ion");
    const dust = pts.filter((x) => x.kind === "dust");
    expect(ion.length).toBeGreaterThan(10);
    const tipIon = sub(ion.at(-1)!.pos, p);
    expect(dot(normalize(tipIon), normalize(p))).toBeCloseTo(1, 9);
    expect(length(tipIon)).toBeLessThanOrEqual(ION_MAX_AU + 1e-9);
    const tipDust = sub(dust.at(-1)!.pos, p);
    expect(dot(tipDust, v)).toBeLessThan(0); // behind the comet
    expect(dot(normalize(tipDust), normalize(p))).toBeGreaterThan(0.5); // still away from the Sun
  });

  it("draws no tail beyond 5 AU", () => {
    expect(tailPoints({ x: 6, y: 0, z: 0 }, { x: 0, y: 0.005, z: 0 })).toEqual([]);
  });

  it("knows what it shows: heads now (Encke and others), a tail near Halley's 1986 perihelion", () => {
    expect(cometsShown(NOW).heads).toBe(true);
    expect(cometsShown(2446470.5).tails).toBe(true);
    expect(allTails(2446470.5).some((t) => t.id === "Halley")).toBe(true);
    expect(cometsAt(NOW)).toHaveLength(14);
  });
});
