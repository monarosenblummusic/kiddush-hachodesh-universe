/**
 * Audit U1-AUDIT B1: "Fly here" while standing at a tapped site must not leave the sky dead.
 * ARCHITECTURE 4.4 (home frame: a free point lives in the frame of the nearest thing, never in a turning
 * site frame) and 4.7 (the observer holds the frames its anchor and its flight use).
 */
import { describe, expect, it } from "vitest";
import { length, normalize, vec3, type FrameId } from "@khu/frames";
import { JERUSALEM, realFrameTree } from "@khu/ephemeris";
import { FrameManager, UNHELD_TTL_MS, observerFrames } from "./frames.ts";
import { applyAction } from "./menu.ts";
import { homeFrame, observerPose, settle, standAt, type Observer, type ObserverWorld } from "./observer.ts";
import { observerWorld as W } from "./world.ts";

const jd = 2461383.5;

/** A world of its own: a fresh tree and frame manager, with a clock we move by hand. */
function freshWorld() {
  const tree = realFrameTree(JERUSALEM);
  const manager = new FrameManager(tree);
  const clock = { now: 0 };
  const w: ObserverWorld = { tree, bodyAt: W.bodyAt, site: (b, la, lo) => manager.ensureSite(b, la, lo, clock.now) };
  return { tree, manager, clock, w };
}

/** What the frame loop does each frame: pose, hold what the observer uses, sweep. */
function frame(f: ReturnType<typeof freshWorld>, o: Observer, nowMs: number): Observer {
  f.clock.now = nowMs;
  const s = settle(o, nowMs);
  observerPose(s, f.w, jd, nowMs);
  f.manager.retain("observer", observerFrames(s), nowMs);
  f.manager.sweep(nowMs);
  return s;
}

const point = { kind: "point" as const, direction: normalize(vec3(0.3, 0.9, 0.2)), distanceM: 5e6 };

describe("B1: Fly here while standing (U1-AUDIT)", () => {
  it("the point is stored in an inertial frame by the home-frame rule, not in the site frame", () => {
    const f = freshWorld();
    const standing = standAt("Earth", 40, -74);
    observerPose(standing, f.w, jd, 0);
    const o = settle(applyAction("flyHere", point, standing, f.w, jd, 0, true), 0);
    expect(o.anchor.kind).toBe("point");
    if (o.anchor.kind !== "point") return;
    expect(o.anchor.position.frame).toBe("EARTH");
    // The same place as the tap: 5,000 km from the eye along the tap's direction.
    const eye = observerPose(standing, f.w, jd, 0).position;
    const gapM = length(f.tree.relative(eye, o.anchor.position, jd, "EARTH")) * 1000;
    expect(Math.abs(gapM - 5e6)).toBeLessThan(1e-3);
  });

  it("standing in Jerusalem (TOPO) the point does not turn with the Earth", () => {
    const f = freshWorld();
    const standing = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon);
    const o = settle(applyAction("flyHere", point, standing, f.w, jd, 0, true), 0);
    expect(o.anchor.kind === "point" && o.anchor.position.frame).toBe("EARTH");
    const a = observerPose(o, f.w, jd, 0).position;
    const b = observerPose(o, f.w, jd + 0.25, 0).position;
    expect(f.tree.relative(a, b, jd, "EARTH")).toEqual(vec3(0, 0, 0));
  });

  it("stand at a tapped site, fly to a point, sweep past 10 s: the pose is still there", () => {
    const f = freshWorld();
    let o: Observer = standAt("Earth", 40, -74);
    o = frame(f, o, 0);
    expect(f.tree.has("SITE:Earth:40,-74")).toBe(true);
    o = applyAction("flyHere", point, o, f.w, jd, 1000, false);
    for (let t = 1000; t <= 1000 + 3 * UNHELD_TTL_MS; t += 500) {
      o = frame(f, o, t);
      expect(() => observerPose(o, f.w, jd, t)).not.toThrow();
    }
    expect(o.controller.kind).toBe("orbit");
    // Nothing holds the site any more, so it is gone, and nothing asks for it.
    expect(f.tree.has("SITE:Earth:40,-74")).toBe(false);
  });

  it("Fly here in the first half of a flight that left a site: the flight's frames are held to its end", () => {
    const f = freshWorld();
    let o: Observer = standAt("Earth", 40, -74);
    o = frame(f, o, 0);
    o = applyAction("flyTo", { kind: "body", id: "Moon" }, o, f.w, jd, 0, false);
    o = frame(f, o, 100);
    o = applyAction("flyHere", point, o, f.w, jd, 200, false);
    expect(o.controller.kind).toBe("flight");
    if (o.controller.kind !== "flight") return;
    const used = observerFrames(o);
    expect(used).toContain(o.controller.from.position.frame);
    // A flight lasts at most 6 s; sweep well past the 10 s every 500 ms and the pose never fails.
    for (let t = 200; t <= 200 + 3 * UNHELD_TTL_MS; t += 500) {
      o = frame(f, o, t);
      expect(() => observerPose(o, f.w, jd, t)).not.toThrow();
    }
  });

  it("the observer holds the frames it uses, and lets go of those it no longer uses", () => {
    const f = freshWorld();
    const standing = standAt("Earth", 10, 20);
    frame(f, standing, 0);
    expect(f.tree.isHeld("SITE:Earth:10,20")).toBe(true);
    f.manager.sweep(1e9);
    expect(f.tree.has("SITE:Earth:10,20")).toBe(true);
    f.manager.retain("observer", [], 1e9);
    expect(f.tree.isHeld("SITE:Earth:10,20")).toBe(false);
    f.manager.sweep(1e9 + UNHELD_TTL_MS + 1);
    expect(f.tree.has("SITE:Earth:10,20")).toBe(false);
  });

  it("observerFrames names the site frame, the point's frame and a flight's start frame", () => {
    expect(observerFrames(standAt("Earth", 10, 20))).toEqual(["SITE:Earth:10,20"]);
    expect(observerFrames(standAt("Earth", JERUSALEM.lat, JERUSALEM.lon))).toEqual(["TOPO"]);
    const p: Observer = { ...standAt("Earth", 10, 20), anchor: { kind: "point", position: { frame: "EARTH", x: 1, y: 2, z: 3 } } };
    expect(observerFrames(p)).toEqual(["EARTH"]);
  });

  it("home frame: EARTH within 100 Earth radii of the Earth, SOLAR beyond", () => {
    const f = freshWorld();
    const near = { frame: "EARTH" as FrameId, x: 6371 * 99, y: 0, z: 0 };
    const far = { frame: "EARTH" as FrameId, x: 6371 * 101, y: 0, z: 0 };
    expect(homeFrame(near, f.w, jd)).toBe("EARTH");
    expect(homeFrame(far, f.w, jd)).toBe("SOLAR");
    expect(homeFrame({ frame: "TOPO", x: 0, y: 0, z: 0 }, f.w, jd)).toBe("EARTH");
  });
});
