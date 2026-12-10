import { describe, expect, it } from "vitest";
import { vec3, normalize } from "@khu/frames";
import { framed, viewPlace, MAX_FRAMED_FOV_DEG } from "./framing.ts";

// Fable's U3 re-audit, R2: on an upright phone the lesson panel covers the top of the view; what a step faces
// must show in the band of sky left clear below it.
describe("framing beside the lesson panel", () => {
  const look = normalize(vec3(1, 0.2, 0.1));
  const up = vec3(0, 0, 1);
  it("with no panel over the view, the view is the step's", () => {
    expect(framed(look, up, 60, 839, null)).toEqual({ look, up, fovDeg: 60 });
    expect(framed(look, up, 60, 839, { top: 50, bottom: 820 })).toEqual({ look, up, fovDeg: 60 });
  });
  it("the faced direction sits in the middle of the clear band, and the band holds most of the step's view", () => {
    const h = 839;
    const clear = { top: 475, bottom: 730 };
    const v = framed(look, up, 60, h, clear);
    const p = viewPlace(v.look, v.up, v.fovDeg, 412 / h, look)!;
    // The band's middle in view units: 1 - 2 * 602.5 / 839.
    expect(p[0]).toBeCloseTo(0, 9);
    expect(p[1]).toBeCloseTo(1 - (2 * 602.5) / h, 6);
    expect(v.fovDeg).toBeGreaterThan(60);
    expect(v.fovDeg).toBeLessThanOrEqual(MAX_FRAMED_FOV_DEG);
    // A star 9° above and 9° below what is faced (Orion from Betelgeuse to Rigel is 18.6°) both lie in the band.
    for (const s of [-1, 1]) {
      const a = (9 * Math.PI) / 180;
      const d = normalize(vec3(look.x * Math.cos(a), look.y * Math.cos(a), look.z * Math.cos(a) + s * Math.sin(a)));
      const q = viewPlace(v.look, v.up, v.fovDeg, 412 / h, d)!;
      const ypx = ((1 - q[1]) / 2) * h;
      expect(ypx).toBeGreaterThan(clear.top);
      expect(ypx).toBeLessThan(clear.bottom);
    }
    // North stays up.
    expect(v.up.z).toBeGreaterThan(0);
  });
});
