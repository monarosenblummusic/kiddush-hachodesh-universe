import { describe, expect, it } from "vitest";
import { atPoint, linkFields } from "./observer.ts";

// U3-A4 and A8: a point beside a star is held in the star's run-time SYS frame, which a link cannot name.
describe("a link beside a star", () => {
  it("writes the point through the given frame change (the publisher's: SYS to LOCAL)", () => {
    const o = atPoint({ frame: "SYS:hyg:32263", x: 1.5, y: 0, z: 0 }, 0.2, 0.1);
    expect(linkFields(o).point?.frame).toBe("SYS:hyg:32263");
    const toLocal = linkFields(o, (p) => ({ frame: "LOCAL", x: -0.5 + p.x / 206264.806, y: 2.5, z: -1 }));
    expect(toLocal.point).toEqual({ frame: "LOCAL", x: -0.5 + 1.5 / 206264.806, y: 2.5, z: -1 });
    expect(toLocal.az).toBe(0.2);
  });
});

describe("a link beside a star keeps how far from it you are", () => {
  it("an Orbit about a point at a distance writes it as pd, in metres; at zero distance (Fly here) it writes none", async () => {
    const { cameraOffset } = await import("./camera.ts");
    const orbit = { distanceMeters: 2.37e11, azimuth: 0.4, elevation: -0.2 };
    const o = { ...atPoint({ frame: "LOCAL", x: -0.5, y: 2.5, z: -1 }, 0.4, -0.2), offsetM: cameraOffset(orbit), controller: { kind: "orbit" as const, ...orbit } };
    expect(linkFields(o).pd).toBe(2.37e11);
    expect(linkFields(atPoint({ frame: "LOCAL", x: 1, y: 2, z: 3 }, 0, 0)).pd).toBeUndefined();
  });
  it("the link reads back to the same Orbit: the point, the angles and the distance", async () => {
    const { parseView, serializeView, DEFAULT_VIEW } = await import("../url.ts");
    const { observerFromView } = await import("./observer.ts");
    const v = { ...DEFAULT_VIEW, v: 2 as const, ctl: "orbit" as const, point: { frame: "LOCAL", x: -0.5, y: 2.5, z: -1 }, az: 0.4, el: -0.2, pd: 2.37e11 };
    const back = parseView(serializeView(v), DEFAULT_VIEW);
    expect(back.pd).toBe(2.37e11);
    const o = observerFromView(back, false);
    expect(o.controller).toMatchObject({ kind: "orbit", distanceMeters: 2.37e11, azimuth: 0.4, elevation: -0.2 });
    expect(Math.hypot(o.offsetM.x, o.offsetM.y, o.offsetM.z)).toBeCloseTo(2.37e11, -1);
  });
  it("a distance that is not a finite number from 0 to the stars' limit is ignored", async () => {
    const { parseView, DEFAULT_VIEW } = await import("../url.ts");
    expect(parseView("?v=2&focus=@LOCAL:1,2,3&pd=-5", DEFAULT_VIEW).pd).toBeUndefined();
    expect(parseView("?v=2&focus=@LOCAL:1,2,3&pd=abc", DEFAULT_VIEW).pd).toBeUndefined();
  });
});
