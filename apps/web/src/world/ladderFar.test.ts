/**
 * U4 step 7 (ARCHITECTURE 12.5 U4 items 3 and 4; JOURNEYS 3.4): the scale ladder complete. Its far rungs are computed
 * (`journeys-numbers.json` LAD-andromeda, LAD-web, LAD-universe); past the stars' farthest Orbit the anchor passes to
 * the Sun's place as a free point, and the Orbit and the climb go on out to the edge of the observable universe; one
 * unbroken climb from the hilltop to the cosmic web and back, whose place never jumps, through every change of frame.
 */
import { describe, expect, it } from "vitest";
import { JERUSALEM } from "@khu/ephemeris";
import numbers from "../../../../docs/reference/journeys-numbers.json";
import { PC_M, length, sub, type Position, type Vec3 } from "@khu/frames";
import { POINT_MAX_DISTANCE_M, STAR_MAX_DISTANCE_M } from "./camera.ts";
import { atHome, homeFrame, observerPose, orbitAt, settle, standAt, stepObserver, viewDistance, type Observer } from "./observer.ts";
import { observerWorld as W } from "./world.ts";
import { BUILT, RUNGS, climb, flyToScale, ladderMarkers, litRungs, nearestRung } from "./ladder.ts";

const jd = 2461383.5;
const rung = (id: string) => RUNGS.find((r) => r.id === id)!;
const num = (id: string) => numbers.numbers.find((n) => n.id === id) as unknown as { value: [number, number] };
const inLocalM = (p: Position): Vec3 => {
  const q = W.tree.toFrame(p, "LOCAL", jd);
  return { x: q.x * PC_M, y: q.y * PC_M, z: q.z * PC_M };
};
const eyeM = (o: Observer, nowMs = 0) => inLocalM(observerPose(o, W, jd, nowMs).position);

describe("the far rungs (U4)", () => {
  it("U4 lights every rung, the Galaxy's centre and the three far ones among them", () => {
    expect(BUILT).toBe("U4");
    expect(litRungs("U4").map((r) => r.id).slice(-4)).toEqual(["centre", "andromeda", "web", "universe"]);
    expect(litRungs("U4").length).toBe(RUNGS.length);
  });
  it("their sizes are the computed ones: Andromeda 10²²·⁴ m, the galaxy map's reach 10²⁵·⁰, the observable universe 10²⁶·⁶", () => {
    for (const [id, power] of [["andromeda", 22.4], ["web", 25.0], ["universe", 26.6]] as const) {
      expect(rung(id).meters / num(`LAD-${id}`).value[0], id).toBeCloseTo(1, 2);
      expect(num(`LAD-${id}`).value[1]).toBe(power);
    }
    expect(POINT_MAX_DISTANCE_M).toBeGreaterThan(2 * rung("universe").meters);
  });
  it("the Andromeda rung flies out to 2.42 × 10²² m about the Sun's place, and the bright bar reads 22.4", () => {
    const o = settle(flyToScale(orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0.4, elevation: 0.2 }), rung("andromeda"), W, jd, 0, false), 1e12);
    expect(o.anchor.kind).toBe("point");
    expect(length(eyeM(o)) / 2.42e22).toBeCloseTo(1, 6);
    expect(ladderMarkers(o, W, jd, 0).view).toBeCloseTo(22.4, 1);
    expect(nearestRung(ladderMarkers(o, W, jd, 0).view).id).toBe("andromeda");
  });
});

describe("past the stars' farthest Orbit", () => {
  it("a scroll out from there hands the anchor to the Sun's place, and the eye does not move", () => {
    const o = orbitAt("Sun", { distanceMeters: STAR_MAX_DISTANCE_M, azimuth: 0.3, elevation: 0.2 });
    const same = stepObserver(o, { kind: "zoom", steps: 0 }, W, jd);
    expect(same.anchor.kind).toBe("body");
    const out = stepObserver(o, { kind: "zoom", steps: 1 }, W, jd);
    expect(out.anchor.kind).toBe("point");
    expect(viewDistance(out, 0)).toBeCloseTo(STAR_MAX_DISTANCE_M * 1.15, -14);
    const a = eyeM(o);
    const b = eyeM(out);
    // Straight on outward: the new eye is 1.15 times as far, along the same line.
    expect(length(sub(b, { x: a.x * 1.15, y: a.y * 1.15, z: a.z * 1.15 })) / length(a)).toBeLessThan(1e-6);
    const far = stepObserver(out, { kind: "zoom", steps: 1000 }, W, jd);
    expect(viewDistance(far, 0) / POINT_MAX_DISTANCE_M).toBeCloseTo(1, 9);
  });
  it("the climb goes on out about the Sun's place; holding the bottom falls back in straight toward the hilltop", () => {
    let o: Observer = orbitAt("Sun", { distanceMeters: 1e19, azimuth: 0.3, elevation: 0.2 });
    const at = { w: W, jd, nowMs: 0 };
    for (let i = 0; i < 60; i++) o = climb(o, 1, 0.05, at);
    expect(o.anchor.kind).toBe("point");
    // Three decades in three seconds, less the one step that stops at the stars' farthest before the hand-over.
    expect(viewDistance(o, 0)).toBeGreaterThan(5e21);
    expect(viewDistance(o, 0)).toBeLessThan(1e22);
    const home = eyeM(standAt("Earth", JERUSALEM.lat, JERUSALEM.lon));
    const before = length(sub(eyeM(o), home));
    const down = climb(o, -1, 0.05, at);
    // One twentieth of a second: a twelfth of the way in (10^-0.05), along the line to the hilltop.
    expect(length(sub(eyeM(down), home)) / before).toBeCloseTo(10 ** -0.05, 6);
  });
  it("past 1 Mpc from the Sun a free point lives in COSMOS", () => {
    const o = settle(flyToScale(orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0.4, elevation: 0.2 }), rung("web"), W, jd, 0, true), 1);
    expect(homeFrame(observerPose(o, W, jd, 1).position, W, jd)).toBe("COSMOS");
  });
});

describe("one unbroken flight from the hilltop to the cosmic web and back (ARCHITECTURE 12.5 U4 item 4, T-F5)", () => {
  it("held at the top of the ladder from the ground: the eye never jumps, and every change of frame keeps its place", () => {
    const at = { w: W, jd, nowMs: 0 };
    let o: Observer = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon);
    const start = eyeM(o);
    let prev = start;
    let prevD = 1.7;
    const frames = new Set<string>();
    let worst = 0;
    // 60 frames a second for 26 seconds: from 1.7 m above Jerusalem to 10²⁵ m, the reach of the galaxy map.
    for (let i = 0; i < 60 * 26; i++) {
      o = climb(o, 1, 1 / 60, at);
      const pose = observerPose(o, W, jd, 0);
      const here = inLocalM(pose.position);
      const home = atHome(pose.position, W, jd);
      frames.add(home.frame);
      // T-F5: re-expressed in its home frame, the eye is where it was, to 1e-9 of its distance from what it orbits.
      const d = viewDistance(o, 0);
      expect(length(sub(inLocalM(home), here))).toBeLessThan(1e-9 * Math.max(d, 1e3) + 1e-3);
      // No jump: a frame moves the eye by at most a few per cent of how far it was from what it looked at.
      worst = Math.max(worst, length(sub(here, prev)) / Math.max(prevD, 1.7));
      prev = here;
      prevD = d;
    }
    expect(worst).toBeLessThan(0.05);
    expect(viewDistance(o, 0)).toBeGreaterThan(rung("web").meters * 0.9);
    expect([...frames]).toEqual(expect.arrayContaining(["EARTH", "SOLAR", "LOCAL", "GALAXY", "COSMOS"]));
    // And back: held at the bottom, the eye falls straight in along the Thread and lands on the hilltop.
    let worstBack = 0;
    prev = eyeM(o);
    for (let i = 0; i < 60 * 40 && !(o.controller.kind === "stand" && length(o.offsetM) <= 1.7); i++) {
      o = climb(o, -1, 1 / 60, at);
      const here = eyeM(o);
      const pose = observerPose(o, W, jd, 0);
      frames.add(atHome(pose.position, W, jd).frame);
      // Measured against the height over the ground there (the eye stops 1.7 m up).
      worstBack = Math.max(worstBack, length(sub(here, prev)) / (length(sub(prev, start)) + 1.7));
      prev = here;
    }
    expect(worstBack).toBeLessThan(0.05);
    expect(o.controller.kind).toBe("stand");
    expect(length(sub(eyeM(o), start))).toBeLessThan(0.01);
  });
});

describe("the edge of the observable universe (LAD-universe)", () => {
  it("is 46 billion light-years out (4.37 × 10²⁶ m), drawn from outside it as an outline round the Earth's place", async () => {
    const { UNIVERSE_EDGE_MPC, universeEdge } = await import("./galaxySky.ts");
    const m = UNIVERSE_EDGE_MPC * 3.085677581491367e22;
    expect(m / num("LAD-universe").value[0]).toBeCloseTo(1, 6);
    expect(m / 9.4607304725808e15 / 1e9).toBeCloseTo(46.2, 1);
    expect(universeEdge([UNIVERSE_EDGE_MPC * 0.5, 0, 0])).toBeNull();
    const e = universeEdge([UNIVERSE_EDGE_MPC * 2, 0, 0])!;
    expect(e.angleRad).toBeCloseTo(Math.PI / 6, 9);
    expect(e.centre).toEqual([-1, -0, -0]);
    // From the top of the ladder the whole outline is in a 45° view, with room round it.
    expect(Math.asin(UNIVERSE_EDGE_MPC / (POINT_MAX_DISTANCE_M / 3.085677581491367e22))).toBeLessThan((17 * Math.PI) / 180);
  });
  it("is a Model in the honesty list", async () => {
    const { honestyItems } = await import("./hud.ts");
    const s = { eye: { frame: "TOPO", x: 0, y: 0, z: 0 }, look: { x: 1, y: 0, z: 0 }, up: null, fovDeg: 60, width: 800, height: 600, jd, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 }, standingOnEarth: false, anchorDistanceM: 0, universeEdge: true };
    expect(honestyItems(s as never, "real")).toContainEqual({ id: "universeEdge", tag: "model", why: "universeEdge" });
  });
});

describe("the tier's share of the galaxies (ARCHITECTURE 11)", () => {
  it("low draws the brightest 10,000 from the eye, mid 43,533, high all; only those drawn can be picked", async () => {
    const { GALAXIES_DRAWN, brightestCut, pickGalaxy } = await import("./galaxySky.ts");
    expect(GALAXIES_DRAWN.low).toBe(10_000);
    expect(GALAXIES_DRAWN.mid).toBe(43_533);
    const k = Float32Array.from([5, 1, 3, 2, 4]);
    expect(brightestCut(k, 3)).toBe(3);
    expect(brightestCut(k, 10)).toBe(Number.POSITIVE_INFINITY);
    const dir = new Float32Array(15);
    for (let i = 0; i < 5; i++) dir.set([1, 0, 0], i * 3);
    const s = { count: 5, dir, kEye: k, dist: new Float64Array(5), maxK: 3 };
    expect(pickGalaxy(s, [1, 0, 0], 0.01)).toBe(1);
    expect(pickGalaxy({ ...s, kEye: Float32Array.from([5, 4, 4, 9, 4]) }, [1, 0, 0], 0.01)).toBeNull();
  });
});
