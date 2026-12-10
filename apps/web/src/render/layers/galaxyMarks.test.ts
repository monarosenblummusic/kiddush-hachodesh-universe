/** Journeys 6 and 7's marks drawn by the Galaxy layer (U4): the galactic equator, the centre and the eye's bubble. */
import { describe, expect, it } from "vitest";
import { GAL_R0_PC, galacticAxesEcl } from "@khu/sky";
import { GalaxyLayer } from "./GalaxyLayer.ts";
import { sunInGalaxyAt } from "../../world/milkyWay.ts";

const HOME = sunInGalaxyAt(0);
const ctx = (marks: { equator?: boolean; centre?: boolean; bubble?: boolean }, eye: readonly [number, number, number] = [HOME[0], HOME[1], HOME[2]]) => ({ eye, limitMag: 6.5, tier: "low" as const, deepYears: 0, allowed: true, marks });

describe("the Galaxy layer's marks", () => {
  it("draws only the marks asked for, and names the centre and the bubble", () => {
    const g = new GalaxyLayer();
    g.update(ctx({}));
    expect(g.marksShown).toEqual([]);
    expect(g.labels).toEqual([]);
    g.update(ctx({ equator: true, centre: true, bubble: true }));
    expect(g.marksShown).toEqual(["equator", "centre", "bubble"]);
    expect(g.labels.map((l) => l.id)).toEqual(["zone.galacticCentre", "zone.eyeBubble"]);
  });
  it("the centre's mark, from home, points toward Sagittarius: the GALAXY origin, R0 away", () => {
    const g = new GalaxyLayer();
    g.update(ctx({ centre: true }));
    expect(Math.hypot(HOME[0], HOME[1], HOME[2])).toBeCloseTo(GAL_R0_PC, 6);
    const { x } = galacticAxesEcl();
    // three's axes: (x, z, −y) of the ecliptic's.
    const p = g.labels[0]!.position;
    const u = [p.x, -p.z, p.y];
    const n = Math.hypot(...u);
    expect((u[0]! * x[0] + u[1]! * x[1] + u[2]! * x[2]) / n).toBeCloseTo(1, 9);
  });
});

describe("the honesty list from far out (Journey 6, beats 5 and 6)", () => {
  it("the Solar System's bodies, enlarged 60 times but far below a pixel, are not called larger than life", async () => {
    const { honestyItems, ENLARGED_MIN_PX } = await import("../../world/hud.ts");
    const { farPlace } = await import("../../world/farPlaces.ts");
    const { PC_M } = await import("@khu/frames");
    expect(ENLARGED_MIN_PX).toBe(0.5);
    const o = farPlace("above");
    if (o.anchor.kind !== "point" || o.controller.kind !== "orbit") throw new Error("an Orbit about a point");
    const c = o.anchor.position as unknown as { x: number; y: number; z: number };
    const d = o.controller.distanceMeters / PC_M;
    const a = o.controller.azimuth;
    const e = o.controller.elevation;
    const eye = { frame: "LOCAL", x: c.x + d * Math.cos(e) * Math.cos(a), y: c.y + d * Math.cos(e) * Math.sin(a), z: c.z + d * Math.sin(e) };
    const n = Math.hypot(eye.x, eye.y, eye.z);
    const s = { eye, look: { x: -eye.x / n, y: -eye.y / n, z: -eye.z / n }, up: null, fovDeg: 45, width: 800, height: 600, jd: 2461237.3, factors: { planetFactor: 60, sunFactor: 15, earthMoonWeight: 0 }, standingOnEarth: false, anchorDistanceM: o.controller.distanceMeters, milkyWay: true };
    const items = honestyItems(s as never, "real");
    expect(items.filter((i) => i.why === "enlarged")).toEqual([]);
    expect(items).toContainEqual({ id: "milkyWay", tag: "model", why: "milkyWay" });
  });
});
