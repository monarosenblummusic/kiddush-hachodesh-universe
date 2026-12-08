/**
 * ARCHITECTURE 4.4: the Observer, its anchors, and the Orbit, Stand (Earth sites) and Flight controllers.
 * Pure functions, tested without a browser.
 */
import { describe, expect, it } from "vitest";
import { cross, dot, length, normalize, quatRotate, scale, sub, vec3, type Vec3 } from "@khu/frames";
import { JERUSALEM } from "@khu/ephemeris";
import { MAX_DISTANCE_M, cameraOffset, flyDuration } from "./camera.ts";
import {
  DEFAULT_LOOK,
  EYE_HEIGHT_M,
  FOV_DEG,
  observerFromV1,
  observerPose,
  observerSwitch,
  orbitAt,
  settle,
  standAt,
  startFlight,
  stepObserver,
  type Observer,
} from "./observer.ts";
import { DEFAULT_DISTANCE, minDistance, observerWorld, positionsAt, tree } from "./world.ts";

const JD = 2461383.5;
const W = observerWorld;
const near = (a: Vec3, b: Vec3, tol: number) => expect(length(sub(a, b))).toBeLessThanOrEqual(tol);

describe("the switch (ARCHITECTURE 12.3 rule 3)", () => {
  it('is "observer" by default since the U1 gate, and "rig" only when asked', () => {
    // Before the gate this test read "rig" by default (ARCHITECTURE 12.3 rule 3). The owner's U1 prompt: switch the
    // default to "observer" at the gate, when every check passes, and keep the old rig until the audit.
    expect(observerSwitch(undefined, null)).toBe("observer");
    expect(observerSwitch("observer", null)).toBe("observer");
    expect(observerSwitch(undefined, "observer")).toBe("observer");
    expect(observerSwitch("rig", null)).toBe("rig");
    expect(observerSwitch(undefined, "rig")).toBe("rig");
    expect(observerSwitch("observer", "rig")).toBe("rig");
    expect(observerSwitch("rig", "observer")).toBe("observer");
    expect(observerSwitch("banana", "nonsense")).toBe("observer");
  });
});

describe("Orbit (ARCHITECTURE 4.4)", () => {
  const o = orbitAt("Mars", { distanceMeters: 3.4e7, azimuth: -1.2, elevation: 0.35 });

  it("anchors on a body, inertial axes, offset by cameraOffset in metres", () => {
    expect(o.anchor).toEqual({ kind: "body", id: "Mars", axes: "inertial" });
    expect(o.offsetM).toEqual(cameraOffset({ distanceMeters: 3.4e7, azimuth: -1.2, elevation: 0.35 }));
    expect(o.fovDeg).toBe(FOV_DEG);
    expect(o.lightTime).toBe("now");
  });

  it("puts the eye at the body plus the offset, in the body's own frame", () => {
    const pose = observerPose(o, W, JD, 0);
    const mars = positionsAt(JD).bodies.get("Mars")!;
    expect(pose.position.frame).toBe(mars.frame);
    near(tree.relative(mars, pose.position, JD, "EARTH"), scale(o.offsetM, 1 / 1000), 1e-6);
  });

  it("looks at the anchor with ecliptic north up", () => {
    const pose = observerPose(o, W, JD, 0);
    near(pose.forward, normalize(scale(o.offsetM, -1)), 1e-15);
    expect(pose.up).toEqual(vec3(0, 0, 1));
    // The orientation carries camera −z onto forward and camera +y toward north.
    near(quatRotate(pose.orientation, vec3(0, 0, -1)), pose.forward, 1e-12);
    expect(quatRotate(pose.orientation, vec3(0, 1, 0)).z).toBeGreaterThan(0);
  });

  it("turns with a drag and zooms logarithmically, as controls.ts does", () => {
    const dragged = stepObserver(o, { kind: "drag", dx: 10, dy: -4 }, W);
    expect(dragged.controller).toMatchObject({ kind: "orbit", azimuth: -1.2 - 10 * 0.005, elevation: 0.35 - 4 * 0.005 });
    const up = stepObserver(o, { kind: "drag", dx: 0, dy: 1e6 }, W);
    expect(up.controller).toMatchObject({ elevation: (89 * Math.PI) / 180 });
    const zoomed = stepObserver(o, { kind: "zoom", steps: 2 }, W);
    expect(zoomed.controller).toMatchObject({ distanceMeters: 3.4e7 * 1.15 ** 2 });
    const tooClose = stepObserver(o, { kind: "zoom", steps: -1000 }, W);
    expect(tooClose.controller).toMatchObject({ distanceMeters: minDistance("Mars") });
    const tooFar = stepObserver(o, { kind: "zoom", steps: 1000 }, W);
    expect(tooFar.controller).toMatchObject({ distanceMeters: MAX_DISTANCE_M });
  });

  it("opens a version 1 link as the old rig did", () => {
    const v = { mode: "explore", jd: JD, focus: "Moon", distanceMeters: 5e7, lang: "en" } as const;
    expect(observerFromV1(v, true).controller).toEqual({ kind: "orbit", distanceMeters: 5e7, azimuth: -1.2, elevation: 0.35 });
    expect(observerFromV1(v, false).controller).toMatchObject({ distanceMeters: DEFAULT_DISTANCE.Moon });
    expect(observerFromV1({ ...v, focus: "Sun", distanceMeters: 10 }, true).controller).toMatchObject({ distanceMeters: minDistance("Sun") });
  });
});

describe("Stand on the Earth (ARCHITECTURE 4.4, 4.6)", () => {
  it("stands in Jerusalem in TOPO, eye 1.7 m above the ground", () => {
    const s = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon);
    expect(s.anchor).toEqual({ kind: "site", body: "Earth", latDeg: JERUSALEM.lat, lonDeg: JERUSALEM.lon });
    expect(s.offsetM).toEqual(vec3(0, 0, EYE_HEIGHT_M));
    const pose = observerPose(s, W, JD, 0);
    expect(pose.position).toEqual({ frame: "TOPO", x: 0, y: 0, z: EYE_HEIGHT_M });
  });

  it("looks west, 10° above the horizon, by default", () => {
    expect(DEFAULT_LOOK).toEqual({ lookAzDeg: 270, lookAltDeg: 10 });
    const pose = observerPose(standAt("Earth", JERUSALEM.lat, JERUSALEM.lon), W, JD, 0);
    const enu = normalize(tree.vectorToFrame(pose.forward, "EARTH", "TOPO", JD));
    const alt = (Math.asin(enu.z) * 180) / Math.PI;
    const az = ((Math.atan2(enu.x, enu.y) * 180) / Math.PI + 360) % 360;
    expect(alt).toBeCloseTo(10, 9);
    expect(az).toBeCloseTo(270, 9);
    // Up is the local vertical's side of the view.
    const upEnu = normalize(tree.vectorToFrame(pose.up, "EARTH", "TOPO", JD));
    expect(upEnu.z).toBeGreaterThan(0.9);
    expect(Math.abs(dot(pose.forward, cross(pose.forward, pose.up)))).toBeLessThan(1e-12);
  });

  it("stands anywhere else on the Earth in a SITE frame of its own", () => {
    const s = standAt("Earth", 51.4779, -0.0015); // Greenwich
    const pose = observerPose(s, W, JD, 0);
    expect(pose.position.frame).toBe("SITE:Earth:51.4779,-0.0015");
    expect(tree.has("SITE:Earth:51.4779,-0.0015")).toBe(true);
    expect(tree.path(pose.position.frame).slice(1)).toEqual(["EARTH", "SOLAR", "GALAXY", "COSMOS"]);
    // About the Earth's radius from the centre.
    const r = length(tree.relative({ frame: "EARTH", x: 0, y: 0, z: 0 }, pose.position, JD, "EARTH"));
    expect(r).toBeGreaterThan(6350);
    expect(r).toBeLessThan(6390);
  });

  it("drags to look around and pinches the field of view (the telescope)", () => {
    const s = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon);
    const turned = stepObserver(s, { kind: "drag", dx: 100, dy: 0 }, W);
    expect(turned.controller.kind).toBe("stand");
    if (turned.controller.kind !== "stand") return;
    expect(turned.controller.lookAzDeg).not.toBe(270);
    const high = stepObserver(s, { kind: "drag", dx: 0, dy: 1e6 }, W);
    if (high.controller.kind === "stand") expect(Math.abs(high.controller.lookAltDeg)).toBeLessThanOrEqual(89.9);
    const tele = stepObserver(s, { kind: "zoom", steps: -10 }, W);
    expect(tele.fovDeg).toBeLessThan(FOV_DEG);
    expect(stepObserver(s, { kind: "zoom", steps: -1000 }, W).fovDeg).toBeGreaterThan(0);
    expect(stepObserver(s, { kind: "zoom", steps: 1000 }, W).fovDeg).toBeLessThanOrEqual(90);
  });
});

describe("Flight (ARCHITECTURE 4.4)", () => {
  const from = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });
  const to = orbitAt("Moon", { distanceMeters: DEFAULT_DISTANCE.Moon, azimuth: -1.2, elevation: 0.35 });

  it("starts from the current pose", () => {
    const f = startFlight(from, to, W, JD, 1000, false);
    expect(f.controller.kind).toBe("flight");
    const p0 = observerPose(from, W, JD, 1000).position;
    near(tree.relative(p0, observerPose(f, W, JD, 1000).position, JD, "EARTH"), vec3(0, 0, 0), 1e-3);
  });

  it("ends exactly at the target, and becomes its controller", () => {
    const f = startFlight(from, to, W, JD, 1000, false);
    if (f.controller.kind !== "flight") throw new Error("not a flight");
    const end = 1000 + f.controller.durationS * 1000;
    expect(settle(f, end + 1)).toEqual(to);
    expect(observerPose(f, W, JD, end + 1).position).toEqual(observerPose(to, W, JD, 0).position);
    expect(settle(f, 1001)).toBe(f);
  });

  it("lasts as long as flyDuration says, at most 6 seconds, zero with reduced motion", () => {
    const f = startFlight(from, orbitAt("Neptune", { distanceMeters: DEFAULT_DISTANCE.Neptune, azimuth: -1.2, elevation: 0.35 }), W, JD, 0, false);
    if (f.controller.kind !== "flight") throw new Error("not a flight");
    expect(f.controller.durationS).toBeGreaterThan(0);
    expect(f.controller.durationS).toBeLessThanOrEqual(6);
    expect(f.controller.durationS).toBeLessThanOrEqual(flyDuration(1, 1e30, false));
    const instant = startFlight(from, to, W, JD, 0, true);
    expect(settle(instant, 0)).toEqual(to);
  });

  it("a drag during a flight turns the view it will end in; a zoom is refused", () => {
    const f = startFlight(from, to, W, JD, 0, false);
    const g = stepObserver(f, { kind: "drag", dx: 20, dy: 0 }, W);
    if (g.controller.kind !== "flight") throw new Error("not a flight");
    expect(g.controller.to.controller).toMatchObject({ azimuth: -1.2 - 20 * 0.005 });
    expect(stepObserver(f, { kind: "zoom", steps: 3 }, W)).toBe(f);
  });
});

describe("anchors other than bodies", () => {
  it("a point anchor is the point plus the offset", () => {
    const o: Observer = { ...orbitAt("Earth", { distanceMeters: 0, azimuth: 0, elevation: 0 }), anchor: { kind: "point", position: { frame: "SOLAR", x: 3, y: 4, z: 0 } }, offsetM: vec3(0, 0, 0) };
    expect(observerPose(o, W, JD, 0).position).toEqual({ frame: "SOLAR", x: 3, y: 4, z: 0 });
  });
});
