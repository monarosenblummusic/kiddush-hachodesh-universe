/**
 * U4 audit S2: the honesty list names only what is on screen. From out in the Galaxy the Earth's air is far below a
 * pixel, so it is not listed; under deep time with the Sun's lap drawn, the Sun's place on it is a Model, not the
 * ephemeris's Real data.
 */
import { describe, expect, it } from "vitest";
import { PC_M } from "@khu/frames";
import { honestyItems } from "./hud.ts";
import { farPlace } from "./farPlaces.ts";

function farShown(over: Record<string, unknown>) {
  const o = farPlace("above");
  if (o.anchor.kind !== "point" || o.controller.kind !== "orbit") throw new Error("an Orbit about a point");
  const c = o.anchor.position as unknown as { x: number; y: number; z: number };
  const d = o.controller.distanceMeters / PC_M;
  const a = o.controller.azimuth;
  const e = o.controller.elevation;
  const eye = { frame: "LOCAL", x: c.x + d * Math.cos(e) * Math.cos(a), y: c.y + d * Math.cos(e) * Math.sin(a), z: c.z + d * Math.sin(e) };
  const n = Math.hypot(eye.x, eye.y, eye.z);
  return { eye, look: { x: -eye.x / n, y: -eye.y / n, z: -eye.z / n }, up: null, fovDeg: 45, width: 800, height: 600, jd: 2461237.3, factors: { planetFactor: 60, sunFactor: 15, earthMoonWeight: 0 }, standingOnEarth: false, anchorDistanceM: o.controller.distanceMeters, milkyWay: true, ...over } as never;
}

describe("the honesty list from far out (U4 audit S2)", () => {
  it("the Earth's air, its shell far below a pixel, is not listed", () => {
    const items = honestyItems(farShown({ earthAir: true }), "real");
    expect(items.find((i) => i.why === "scattering")).toBeUndefined();
  });
  it("under deep time with the Sun's lap drawn, the Sun is listed as a Model on its lap, not placed by the ephemeris", () => {
    const items = honestyItems(farShown({ deepYears: 50_000, sunLap: true }), "real");
    expect(items).toContainEqual({ id: "Sun", tag: "model", why: "sunLap" });
    expect(items.find((i) => i.id === "Sun" && i.why === "ephemeris")).toBeUndefined();
    // Now, with no deep time, the Sun is placed by the ephemeris as before.
    const now = honestyItems(farShown({}), "real");
    expect(now.find((i) => i.why === "sunLap")).toBeUndefined();
  });
});
