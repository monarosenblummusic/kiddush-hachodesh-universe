import { describe, expect, it } from "vitest";
import { dot, length, normalize, sub } from "@khu/frames";
import { solarPosition } from "@khu/ephemeris";
import { SATURN_RINGS, saturnRingNormal } from "./rings.ts";

describe("Saturn's rings (ARCHITECTURE 5.7)", () => {
  it("radii in order, the Cassini Division open between B and A", () => {
    for (let i = 1; i < SATURN_RINGS.length; i++) expect(SATURN_RINGS[i]!.innerKm).toBeGreaterThanOrEqual(SATURN_RINGS[i - 1]!.outerKm);
    expect(SATURN_RINGS[2]!.innerKm - SATURN_RINGS[1]!.outerKm).toBeCloseTo(4590, -1);
  });
  it("the ring plane is Saturn's equator: tilted about 28° to the ecliptic", () => {
    const n = saturnRingNormal();
    expect(length(n)).toBeCloseTo(1, 12);
    expect((Math.acos(n.z) * 180) / Math.PI).toBeCloseTo(28.05, 0);
  });
  it("seen edge-on from the Earth at the ring-plane crossing of 23 March 2025, open in 2017", () => {
    const tilt = (jd: number) => {
      const view = normalize(sub(solarPosition("Earth", jd), solarPosition("Saturn", jd)));
      return (Math.asin(dot(view, saturnRingNormal())) * 180) / Math.PI;
    };
    expect(Math.abs(tilt(2460757.5))).toBeLessThan(0.5);
    expect(Math.abs(tilt(2457930.5))).toBeGreaterThan(25); // June 2017, the widest opening
  });
});

describe("the honesty tag uses the same ring reach", () => {
  it("hud.ts RING_REACH_SATURN = the A ring's outer edge in Saturn radii", async () => {
    const { RING_REACH_SATURN } = await import("../world/hud.ts");
    const { BODY_TABLE } = await import("@khu/ephemeris");
    const { RING_REACH } = await import("./rings.ts");
    expect(RING_REACH_SATURN).toBeCloseTo(RING_REACH(BODY_TABLE.Saturn.radiusKm), 12);
  });
});
