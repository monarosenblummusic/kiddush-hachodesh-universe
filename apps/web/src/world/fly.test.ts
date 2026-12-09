/**
 * The Fly controller (ARCHITECTURE 4.4, U2 item 4): "Keys, a touch stick or a gamepad. Full throttle covers half the
 * distance to the nearest surface each second, so you can cross the Galaxy and dock at a moon with the same stick.
 * The HUD shows the speed in units of the speed of light." Above 1 c the tag is "Illustration: faster than light".
 */
import { describe, expect, it } from "vitest";
import { dot, length, normalize, quatRotate, vec3 } from "@khu/frames";
import { BODY_TABLE } from "@khu/ephemeris";
import { C_M_S, flyAt, flyFrom, nearestSurface, stepFly, speedInC } from "./fly.ts";
import { linkFields, observerFromView, observerPose, orbitAt, stepObserver } from "./observer.ts";
import { honestyItems } from "./hud.ts";
import type { Shown } from "./pick.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";
import { parseView, serializeView, type View } from "../url.ts";

const JD = 2461383.5;
const D: View = { mode: "explore", jd: JD, focus: "Earth", distanceMeters: 1.6e9, lang: "en" };
const still = { throttle: 0, yawRad: 0, pitchRad: 0, rollRad: 0 };
const ahead = { ...still, throttle: 1 };

/** Metres from the eye to a body's surface. */
const toSurface = (o: ReturnType<typeof flyFrom>, id: "Venus" | "Earth" | "Sun") => {
  const eye = observerPose(o, W, JD, 0).position;
  return length(tree.relative(eye, positionsAt(JD).bodies.get(id)!, JD, "EARTH")) * 1000 - BODY_TABLE[id].radiusKm * 1000;
};

describe("entering Fly", () => {
  it("starts where you are, looking where you looked, at rest", () => {
    const here = orbitAt("Mars", { distanceMeters: 2e7, azimuth: 0.4, elevation: 0.2 });
    const before = observerPose(here, W, JD, 0);
    const o = flyFrom(here, W, JD, 0);
    expect(o.controller).toEqual({ kind: "fly", throttle: 0 });
    expect(o.anchor.kind).toBe("point");
    const after = observerPose(o, W, JD, 0);
    const gapM = length(tree.relative(before.position, after.position, JD, "EARTH")) * 1000;
    expect(gapM).toBeLessThan(1e-3);
    expect(dot(before.forward, after.forward)).toBeCloseTo(1, 12);
  });
});

describe("the throttle (ARCHITECTURE 4.4)", () => {
  // Venus has no moons, so its surface is the nearest one all the way in.
  it("full throttle toward a world covers half the distance to its surface in one second", () => {
    const here = orbitAt("Venus", { distanceMeters: 1e8, azimuth: 0, elevation: 0 }); // looking at Venus
    const o = flyFrom(here, W, JD, 0);
    const d0 = toSurface(o, "Venus");
    let f = o;
    for (let i = 0; i < 100; i++) f = stepFly(f, ahead, 0.01, W, JD).observer;
    expect(toSurface(f, "Venus") / d0).toBeCloseTo(0.5, 2);
  });

  it("never reaches the surface: ten seconds of full throttle leave a thousandth of the way", () => {
    const o = flyFrom(orbitAt("Venus", { distanceMeters: 1e8, azimuth: 0, elevation: 0 }), W, JD, 0);
    const d0 = toSurface(o, "Venus");
    let f = o;
    for (let i = 0; i < 200; i++) f = stepFly(f, ahead, 0.05, W, JD).observer;
    const d = toSurface(f, "Venus");
    expect(d).toBeGreaterThan(0);
    expect(d / d0).toBeCloseTo(2 ** -10, 4);
  });

  it("the same stick crosses a light-year: far from everything, speed grows with the distance", () => {
    const far = flyAt({ frame: "SOLAR", x: 63_241, y: 0, z: 0 }, [0, 0, 0, 1]); // about one light-year out
    const r = stepFly(far, ahead, 1, W, JD);
    expect(speedInC(r.speedMS)).toBeGreaterThan(1000);
  });

  it("at rest the speed is zero, and letting go of the throttle stops you", () => {
    const o = flyFrom(orbitAt("Earth", { distanceMeters: 1e8, azimuth: 0, elevation: 0 }), W, JD, 0);
    const r = stepFly(o, still, 1, W, JD);
    expect(r.speedMS).toBe(0);
    const gap = length(tree.relative(observerPose(o, W, JD, 0).position, observerPose(r.observer, W, JD, 0).position, JD, "EARTH"));
    expect(gap).toBe(0);
  });

  it("nearestSurface names the nearest world and the distance to its surface", () => {
    const o = flyFrom(orbitAt("Mars", { distanceMeters: 1e7, azimuth: 0, elevation: 0 }), W, JD, 0);
    const n = nearestSurface(observerPose(o, W, JD, 0).position, W, JD);
    expect(n.id).toBe("Mars");
    expect(n.distanceM).toBeCloseTo(1e7 - BODY_TABLE.Mars.radiusKm * 1000, -1);
  });
});

describe("turning", () => {
  it("yaw turns about the view's up, pitch about its right, roll about its forward", () => {
    const o = flyAt({ frame: "SOLAR", x: 1, y: 0, z: 0 }, [0, 0, 0, 1]);
    const f0 = quatRotate(o.orientation, vec3(0, 0, -1));
    const u0 = quatRotate(o.orientation, vec3(0, 1, 0));
    const yawed = stepFly(o, { ...still, yawRad: 0.1 }, 1, W, JD).observer;
    expect(dot(quatRotate(yawed.orientation, vec3(0, 1, 0)), u0)).toBeCloseTo(1, 12);
    expect(Math.acos(dot(quatRotate(yawed.orientation, vec3(0, 0, -1)), f0))).toBeCloseTo(0.1, 12);
    const pitched = stepFly(o, { ...still, pitchRad: 0.1 }, 1, W, JD).observer;
    expect(Math.acos(dot(quatRotate(pitched.orientation, vec3(0, 0, -1)), f0))).toBeCloseTo(0.1, 12);
    expect(dot(quatRotate(pitched.orientation, vec3(0, 0, -1)), u0)).toBeGreaterThan(0); // nose up
    const rolled = stepFly(o, { ...still, rollRad: 0.1 }, 1, W, JD).observer;
    expect(dot(quatRotate(rolled.orientation, vec3(0, 0, -1)), f0)).toBeCloseTo(1, 12);
  });

  it("a drag on the sky turns the view in Fly", () => {
    const o = flyAt({ frame: "SOLAR", x: 1, y: 0, z: 0 }, [0, 0, 0, 1]);
    const turned = stepObserver(o, { kind: "drag", dx: 100, dy: 0 }, W);
    expect(dot(observerPose(turned, W, JD, 0).forward, observerPose(o, W, JD, 0).forward)).toBeLessThan(0.9999);
  });
});

describe("links (ARCHITECTURE 6.5: ctl=fly with pos and q)", () => {
  it("Fly writes pos and q, and a link opens Fly there", () => {
    const o = flyAt({ frame: "SOLAR", x: 1.5, y: -0.25, z: 0.125 }, [0, 0, Math.SQRT1_2, Math.SQRT1_2]);
    const fields = linkFields(o);
    expect(fields).toMatchObject({ v: 2, ctl: "fly", pos: { frame: "SOLAR", x: 1.5, y: -0.25, z: 0.125 } });
    const back = observerFromView(parseView(`?${serializeView({ ...D, ...fields })}`, D), false);
    expect(back.controller).toEqual({ kind: "fly", throttle: 0 });
    expect(back.anchor).toEqual(o.anchor);
    expect(normalize(quatRotate(back.orientation, vec3(0, 0, -1))).x).toBeCloseTo(normalize(quatRotate(o.orientation, vec3(0, 0, -1))).x, 12);
  });
});

describe("faster than light (ARCHITECTURE 1.2 row 14, JOURNEYS 3.3)", () => {
  const shownAt = (speedC: number): Shown => {
    const o = flyAt({ frame: "SOLAR", x: 100, y: 0, z: 0 }, [0, 0, 0, 1]);
    const pose = observerPose(o, W, JD, 0);
    return { eye: pose.position, look: pose.aim, up: pose.up, fovDeg: 45, width: 1280, height: 800, jd: JD, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 }, standingOnEarth: false, anchorDistanceM: 0, speedC };
  };

  it("speed is metres per second over c", () => {
    expect(speedInC(C_M_S)).toBe(1);
    expect(C_M_S).toBe(299_792_458);
  });

  it("above 1 c the tag says Illustration: faster than light; at 1 c or less nothing is added", () => {
    expect(honestyItems(shownAt(3000), "real")).toContainEqual({ id: "fly", tag: "illustration", why: "fasterThanLight" });
    expect(honestyItems(shownAt(1), "real").map((i) => i.id)).not.toContain("fly");
  });
});
