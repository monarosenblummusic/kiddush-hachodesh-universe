/** V1b fix pass and its re-check (V1B-AUDIT S3, RS2, RS3): what of a disc is in view, and what of it is sunlit and in view. */
import { describe, expect, it } from "vitest";
import { discInView, litInView, pointInRect, type ViewBasis } from "./discView.ts";

const look = { x: 0, y: 0, z: -1 };
const basis: ViewBasis = { fwd: look, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } };

describe("discInView", () => {
  it("reads the look vector at any length (Sky's is the eye-to-target vector, in km or AU)", () => {
    const behind = { x: 0, y: 0, z: 10 };
    expect(discInView(behind, 0.01, look, 45, 1.6)).toBe(0);
    expect(discInView(behind, 0.01, { x: 0, y: 0, z: -2.6e6 }, 45, 1.6)).toBe(0);
    expect(discInView({ x: 0, y: 0, z: -10 }, 0.01, { x: 0, y: 0, z: -2.6e6 }, 45, 1.6)).toBe(1);
  });
});

describe("pointInRect", () => {
  it("takes the view's rectangle, not the cone through its corners", () => {
    const tv = Math.tan((22.5 * Math.PI) / 180);
    expect(pointInRect({ x: 0, y: 0.9 * tv, z: -1 }, basis, 45, 1.6)).toBe(true);
    expect(pointInRect({ x: 0, y: 1.1 * tv, z: -1 }, basis, 45, 1.6)).toBe(false);
    expect(pointInRect({ x: 1.5 * tv, y: 0, z: -1 }, basis, 45, 1.6)).toBe(true);
    expect(pointInRect({ x: 0, y: 0, z: 1 }, basis, 45, 1.6)).toBe(false);
  });
});

describe("litInView", () => {
  const rel = { x: 0, y: 0, z: -10 };
  it("a disc lit from behind the eye is all lit; from behind it, none; from the side, half", () => {
    expect(litInView(rel, 0.05, 300, { x: 0, y: 0, z: 1 }, look, 45, 1.6, basis)).toBeCloseTo(1, 6);
    expect(litInView(rel, 0.05, 300, { x: 0, y: 0, z: -1 }, look, 45, 1.6, basis)).toBe(0);
    expect(litInView(rel, 0.05, 300, { x: 1, y: 0, z: 0 }, look, 45, 1.6, basis)).toBeCloseTo(0.5, 1);
  });
  it("steps finely: a thin lit edge gives a small share, not 0 or two thirds (RS2)", () => {
    // Phase 165°: a crescent with (1 + cos 165°) ÷ 2 = 1.7 % of the disc lit.
    const a = (165 * Math.PI) / 180;
    const share = litInView(rel, 0.05, 300, { x: Math.sin(a), y: 0, z: Math.cos(a) }, look, 45, 1.6, basis)!;
    expect(share).toBeGreaterThan(0.005);
    expect(share).toBeLessThan(0.05);
  });
  it("close up, a lit limb off the screen does not count, and ground beyond the horizon is not sampled", () => {
    // 1.5 radii from the centre: the disc fills the view; lit only beyond the view's right edge.
    const near = { x: 0, y: 0, z: -1.5 };
    const angR = Math.asin(1 / 1.5);
    expect(litInView(near, angR, 2000, { x: 0.857, y: 0, z: -0.514 }, look, 45, 1.6, basis)).toBeLessThan(0.02);
    // Lit from behind the eye, all of what is seen is lit.
    expect(litInView(near, angR, 2000, { x: 0, y: 0, z: 1 }, look, 120, 1.6, basis)).toBeCloseTo(1, 6);
  });
  it("leaves a disc under 6 px to the floor's pixel rule", () => {
    expect(litInView(rel, 0.0001, 4, { x: 0, y: 0, z: 1 }, look, 45, 1.6, basis)).toBeUndefined();
  });
});
