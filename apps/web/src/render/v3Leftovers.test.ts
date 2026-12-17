import { describe, expect, it } from "vitest";
import { vec3 } from "@khu/frames";
import { behindParent } from "./layers/SolarLayer.ts";
import { pointSunSeen } from "./shade.ts";
import { glareMesh } from "./materials/glare.ts";

// V3 D5: the leftovers of V2's audit (STATUS V2-9).
describe("V3 D5: V2-9 leftovers", () => {
  it("a point keeps the eclipse factor: the Moon in the Earth's umbra (total eclipse, 3 March 2026, 11:33 UT) sends almost no sunlight", () => {
    expect(pointSunSeen("Moon", 2461102.9816)).toBeLessThan(0.02);
    // A fortnight earlier, a new Moon well off the node: the full Sun.
    expect(pointSunSeen("Moon", 2461088.5)).toBe(1);
    expect(pointSunSeen("Sun", 2461102.9816)).toBe(1);
  });

  it("V3A-AUDIT S4: the point sums its disc, so it dims through the partial phase instead of at once", () => {
    const at = (h: number) => pointSunSeen("Moon", 2461102.5 + h / 24);
    // 3 March 2026: the umbra touches the Moon about 09:50 UT, covers it about 11:04.
    const v = [9.5, 9.9, 10.2, 10.5, 10.8].map(at);
    for (let i = 1; i < v.length; i++) expect(v[i]!).toBeLessThanOrEqual(v[i - 1]!);
    expect(at(9.9)).toBeGreaterThan(0.25);
    expect(at(9.9)).toBeLessThan(0.75);
  });

  it("a moon's point behind its planet's drawn disc is hidden; beside it or in front, it is not", () => {
    const placed = new Map([["Jupiter", { rel: vec3(10, 0, 0), radius: 0.5 }]]);
    expect(behindParent("Io", vec3(12, 0.2, 0), placed)).toBe(true);
    expect(behindParent("Io", vec3(12, 1.5, 0), placed)).toBe(false);
    expect(behindParent("Io", vec3(8, 0.1, 0), placed)).toBe(false);
    // A planet's own point, and a moon whose planet is not placed, are never hidden this way.
    expect(behindParent("Jupiter", vec3(12, 0, 0), placed)).toBe(false);
    expect(behindParent("Titan", vec3(12, 0, 0), placed)).toBe(false);
  });

  it("the low tier's glare goes through the output's sRGB step, and is not tone-mapped", () => {
    const m = glareMesh().material;
    expect(m.fragmentShader).toContain("#include <colorspace_fragment>");
    expect(m.toneMapped).toBe(false);
  });
});
