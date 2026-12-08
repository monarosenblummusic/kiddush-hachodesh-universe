/**
 * ARCHITECTURE 12.3 rule 3: the parity suite. The old rig and the Observer run from the same inputs.
 * For each of the ten bodies, at three distances and three dates, with the default angles and after a fixed
 * list of drags and zooms, the camera position and direction must be bit-identical (`toBe`, never `toBeCloseTo`).
 * For flights only the end state must be identical: the old path is the bug (M3).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { BODIES } from "@khu/ephemeris";
import { clampDistance } from "./camera.ts";
import { writeClock } from "./clock.ts";
import { DEFAULT_DISTANCE, cameraPosition, flyTo, minDistance, observerWorld, world } from "./world.ts";
import { flyToBody, observerPose, orbitAt, settle, stepObserver, type Input } from "./observer.ts";
import { rigLook, setAim } from "../render/aim.ts";
import { rotate, zoomBy } from "../render/controls.ts";
import { useSettings } from "../state/stores.ts";

const DATES = [2451545.0, 2461383.5, 2151432.6];
const INPUTS: Input[] = [
  { kind: "drag", dx: 37, dy: -12 },
  { kind: "zoom", steps: 3 },
  { kind: "drag", dx: -250, dy: 400 },
  { kind: "zoom", steps: -7.25 },
  { kind: "drag", dx: 5, dy: -1e4 },
  { kind: "zoom", steps: 1.5 },
  { kind: "drag", dx: 1e4, dy: 3 },
];

const cam = new PerspectiveCamera();
const quat = (look: Parameters<typeof setAim>[1], up: Parameters<typeof setAim>[2]) => {
  setAim(cam, look, up);
  return [cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w];
};

function oldView(jd: number, nowMs: number) {
  const position = cameraPosition(jd, nowMs);
  return { position: { ...position }, q: quat(rigLook(world.rig), null), rig: { focus: world.rig.focus, d: world.rig.distanceMeters, az: world.rig.azimuth, el: world.rig.elevation } };
}
function newView(jd: number, nowMs: number) {
  world.observer = settle(world.observer, nowMs);
  const pose = observerPose(world.observer, observerWorld, jd, nowMs);
  const c = world.observer.controller;
  const a = world.observer.anchor;
  return {
    position: { ...pose.position },
    q: quat(pose.aim, pose.up),
    rig: c.kind === "orbit" && a.kind === "body" ? { focus: a.id, d: c.distanceMeters, az: c.azimuth, el: c.elevation } : null,
  };
}

/** Apply one input both ways: the old rig through controls.ts, the Observer through its controller. */
function apply(i: Input) {
  useSettings.setState({ observer: "rig" });
  if (i.kind === "drag") rotate(i.dx, i.dy);
  else zoomBy(i.steps);
  world.observer = stepObserver(world.observer, i, observerWorld);
}

beforeEach(() => {
  useSettings.setState({ observer: "rig" });
});

describe("parity: the old rig and the Observer (ARCHITECTURE 12.3 rule 3)", () => {
  for (const body of BODIES) {
    const distances = [minDistance(body), DEFAULT_DISTANCE[body], 1e12].map((d) => clampDistance(d, minDistance(body)));
    it(`${body}: three distances × three dates, default angles and after drags and zooms, bit-identical`, () => {
      for (const d of distances) {
        for (const jd of DATES) {
          world.rig = { focus: body, distanceMeters: d, azimuth: -1.2, elevation: 0.35, flight: null };
          world.observer = orbitAt(body, { distanceMeters: d, azimuth: -1.2, elevation: 0.35 });
          const a0 = oldView(jd, 0);
          const b0 = newView(jd, 0);
          expect(b0.position).toStrictEqual(a0.position);
          expect(b0.q).toStrictEqual(a0.q);
          for (const i of INPUTS) {
            apply(i);
            const a = oldView(jd, 0);
            const b = newView(jd, 0);
            expect(b.rig).toStrictEqual(a.rig);
            expect(b.position).toStrictEqual(a.position);
            expect(b.q).toStrictEqual(a.q);
          }
        }
      }
    });
  }
});

describe("parity of flights: the end state is identical (ARCHITECTURE 12.3 rule 3)", () => {
  const pairs: [string, string][] = [
    ["Earth", "Moon"],
    ["Moon", "Earth"],
    ["Earth", "Sun"],
    ["Sun", "Neptune"],
    ["Mars", "Jupiter"],
    ["Venus", "Mercury"],
  ];
  for (const [from, to] of pairs) {
    it(`${from} → ${to}, with a drag in mid-flight`, () => {
      const jd = DATES[1]!;
      const d = DEFAULT_DISTANCE[from as keyof typeof DEFAULT_DISTANCE];
      world.rig = { focus: from as never, distanceMeters: d, azimuth: -1.2, elevation: 0.35, flight: null };
      world.observer = orbitAt(from, { distanceMeters: d, azimuth: -1.2, elevation: 0.35 });
      writeClock({ jd }, "panel");
      flyTo(to as never, false, 1000);
      world.observer = flyToBody(world.observer, to as never, observerWorld, jd, 1000, false);
      // Half-way, both are somewhere (the paths may differ), and a drag turns both.
      oldView(jd, 2000);
      newView(jd, 2000);
      apply({ kind: "drag", dx: 40, dy: 10 });
      const end = 1000 + 7000; // flights last at most 6 seconds
      const a = oldView(jd, end);
      const b = newView(jd, end);
      expect(world.rig.flight).toBeNull();
      expect(world.observer.controller.kind).toBe("orbit");
      expect(b.rig).toStrictEqual(a.rig);
      expect(b.position).toStrictEqual(a.position);
      expect(b.q).toStrictEqual(a.q);
    });
  }
});

/** The suite's cases answered by the old rig alone, to record parity-golden.json before the rig is removed. */
export function rigAnswers() {
  const rigView = (jd: number, nowMs: number) => {
    const v = oldView(jd, nowMs);
    return { position: v.position, q: v.q, rig: v.rig };
  };
  useSettings.setState({ observer: "rig" });
  const views = [];
  for (const body of BODIES) {
    const distances = [minDistance(body), DEFAULT_DISTANCE[body], 1e12].map((d) => clampDistance(d, minDistance(body)));
    for (const d of distances)
      for (const jd of DATES) {
        world.rig = { focus: body, distanceMeters: d, azimuth: -1.2, elevation: 0.35, flight: null };
        const steps = [rigView(jd, 0)];
        for (const i of INPUTS) {
          if (i.kind === "drag") rotate(i.dx, i.dy);
          else zoomBy(i.steps);
          steps.push(rigView(jd, 0));
        }
        views.push({ body, d, jd, steps });
      }
  }
  const flights = [];
  for (const [from, to] of [
    ["Earth", "Moon"],
    ["Moon", "Earth"],
    ["Earth", "Sun"],
    ["Sun", "Neptune"],
    ["Mars", "Jupiter"],
    ["Venus", "Mercury"],
  ] as const) {
    const jd = DATES[1]!;
    world.rig = { focus: from, distanceMeters: DEFAULT_DISTANCE[from], azimuth: -1.2, elevation: 0.35, flight: null };
    writeClock({ jd }, "panel");
    flyTo(to, false, 1000);
    rigView(jd, 2000);
    rotate(40, 10);
    flights.push({ from, to, end: rigView(jd, 8000) });
  }
  return { recordedFrom: "old rig (world.ts cameraPosition and flyTo, controls.ts rotate and zoomBy), 8 December 2026", views, flights };
}
