import { describe, expect, it } from "vitest";
import {
  MAX_DISTANCE_M,
  MIN_DISTANCE_M,
  cameraOffset,
  depthRange,
  earthMoonWeight,
  enlargement,
  flyDuration,
  zoom,
} from "./camera.ts";

describe("the camera rig (ARCHITECTURE 4.4)", () => {
  it("places the camera on a sphere around the focus, in the ecliptic", () => {
    const o = cameraOffset({ distanceMeters: 1000, azimuth: 0, elevation: 0 });
    expect(o.x).toBeCloseTo(1000);
    expect(o.z).toBeCloseTo(0);
    const up = cameraOffset({ distanceMeters: 1000, azimuth: 1, elevation: Math.PI / 2 });
    expect(up.z).toBeCloseTo(1000);
  });

  it("zooms logarithmically: each step multiplies the distance by a fixed factor", () => {
    const a = zoom(1e8, 1);
    const b = zoom(a, 1);
    expect(b / a).toBeCloseTo(a / 1e8, 12);
    expect(zoom(zoom(1e8, 3), -3)).toBeCloseTo(1e8, 0);
  });

  it("clamps the distance", () => {
    expect(zoom(MIN_DISTANCE_M, -100)).toBe(MIN_DISTANCE_M);
    expect(zoom(MAX_DISTANCE_M, 100)).toBe(MAX_DISTANCE_M);
  });

  it("flies longer across more orders of magnitude, at most 6 seconds, instantly with reduced motion", () => {
    expect(flyDuration(1e8, 1e9, false)).toBeLessThan(flyDuration(1e8, 1e12, false));
    expect(flyDuration(1, 1e26, false)).toBe(6);
    expect(flyDuration(1e8, 1e12, true)).toBe(0);
  });
});

describe("layers (ARCHITECTURE 4.3)", () => {
  it("keeps far ÷ near at or below 100,000, favouring the nearest object", () => {
    // Anything beyond `far` is drawn as a marker without depth testing.
    const r = depthRange([{ distance: 1e3, radius: 10 }, { distance: 1e12, radius: 1e6 }]);
    expect(r.far / r.near).toBeLessThanOrEqual(1e5 * (1 + 1e-12));
    expect(r.near).toBeLessThan(1e3 - 10);
  });

  it("covers everything when the range allows", () => {
    const r = depthRange([{ distance: 1e8, radius: 6.4e6 }, { distance: 4e8, radius: 1.7e6 }]);
    expect(r.near).toBeLessThan(1e8 - 6.4e6);
    expect(r.far).toBeGreaterThan(4e8 + 1.7e6);
  });

  it("puts the near plane in front of the nearest object", () => {
    const r = depthRange([{ distance: 400, radius: 1 }, { distance: 9000, radius: 50 }]);
    expect(r.near).toBeLessThan(399);
    expect(r.far).toBeGreaterThan(9050);
  });

  it("survives an empty layer or a camera inside an object", () => {
    const e = depthRange([]);
    expect(e.near).toBeGreaterThan(0);
    const inside = depthRange([{ distance: 1, radius: 10 }]);
    expect(inside.near).toBeGreaterThan(0);
    expect(inside.far / inside.near).toBeLessThanOrEqual(1e5 * (1 + 1e-12));
  });

  it("cross-fades the Earth–Moon layer out as the camera leaves the Earth", () => {
    expect(earthMoonWeight(1e8)).toBe(1);
    expect(earthMoonWeight(1e12)).toBe(0);
    const mid = earthMoonWeight(1e10);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});

describe("sizes (ARCHITECTURE 4.5)", () => {
  it("enlarges Solar System bodies more the farther out the camera is, never below true size", () => {
    expect(enlargement(1e7, false)).toBe(1);
    expect(enlargement(1e13, false)).toBeGreaterThan(enlargement(1e11, false));
    expect(enlargement(1e13, true)).toBe(1);
  });
});
