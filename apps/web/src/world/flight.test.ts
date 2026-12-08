/**
 * ARCHITECTURE 4.4 flights and 12.4 M3. A flight starts from the observer's current pose, never from a
 * named body, and follows an arc: rise until both ends fit in the view, travel, descend.
 */
import { describe, expect, it } from "vitest";
import { BODIES } from "@khu/ephemeris";
import { length, type Position } from "@khu/frames";
import { DEFAULT_DISTANCE, observerWorld as W, positionsAt, tree } from "./world.ts";
import { FOV_DEG, arcHeight, flyToBody, observerPose, orbitAt, settle, viewDistance, type Observer } from "./observer.ts";
import type { FocusId } from "../url.ts";

const JD = 2461383.5;
const M_PER_EARTH_UNIT = tree.get("EARTH").unitMeters;
const gapM = (a: Position, b: Position) => length(tree.relative(a, b, JD, "EARTH")) * M_PER_EARTH_UNIT;
const nearestBodyM = (p: Position) => Math.min(...BODIES.map((b) => gapM(p, positionsAt(JD).bodies.get(b)!)));

const start = (id: FocusId) => orbitAt(id, { distanceMeters: DEFAULT_DISTANCE[id], azimuth: -1.2, elevation: 0.35 });

function flight(o: Observer) {
  if (o.controller.kind !== "flight") throw new Error("not a flight");
  return o.controller;
}

const TRIPS: [FocusId, FocusId, FocusId][] = [
  ["Earth", "Moon", "Mars"],
  ["Earth", "Mars", "Jupiter"],
  ["Moon", "Earth", "Sun"],
  ["Sun", "Neptune", "Mercury"],
  ["Mars", "Venus", "Earth"],
];

describe("M3: a second flight continues from where you are (ARCHITECTURE 12.4)", () => {
  for (const [a, b, c] of TRIPS) {
    it(`${a} → ${b}, then at half-way → ${c}: no jump`, () => {
      const t0 = 1000;
      const first = flyToBody(start(a), b, W, JD, t0, false);
      const half = t0 + (flight(first).durationS * 1000) / 2;
      const last = observerPose(first, W, JD, half).position;
      const second = flyToBody(first, c, W, JD, half, false);
      const firstOfSecond = observerPose(second, W, JD, half).position;
      expect(gapM(last, firstOfSecond)).toBeLessThanOrEqual(1e-9 * nearestBodyM(last));
      // The distance that drives enlargement does not jump either.
      expect(Math.abs(viewDistance(second, half) / viewDistance(first, half) - 1)).toBeLessThan(1e-9);
      // And the second flight still ends exactly at its target.
      const end = settle(second, half + flight(second).durationS * 1000 + 1);
      expect(end).toEqual(flight(second).to);
    });
  }
});

describe("the arc (ARCHITECTURE 4.4)", () => {
  it("the rise is what makes both ends fit: chord ÷ (2 tan(fov/2)) beyond the farther end's own distance", () => {
    const L = 1e12;
    expect(arcHeight(L, 1e9, 2e9, FOV_DEG)).toBeCloseTo(L / (2 * Math.tan((FOV_DEG / 2) * (Math.PI / 180))) - 2e9, -3);
    // Already far enough back: no rise.
    expect(arcHeight(1e3, 1e9, 1e9, FOV_DEG)).toBe(0);
  });

  for (const [a, b] of [
    ["Earth", "Mars"],
    ["Sun", "Neptune"],
    ["Earth", "Moon"],
  ] as [FocusId, FocusId][]) {
    it(`${a} → ${b} rises off the straight line and comes down on the target`, () => {
      const t0 = 0;
      const from = start(a);
      const f = flyToBody(from, b, W, JD, t0, false);
      const p0 = observerPose(from, W, JD, t0).position;
      const p1 = observerPose(flight(f).to, W, JD, t0).position;
      const chordM = gapM(p0, p1);
      const H = arcHeight(chordM, viewDistance(from, t0), length(flight(f).to.offsetM), flight(f).to.fovDeg);
      const mid = observerPose(f, W, JD, t0 + flight(f).durationS * 500).position;
      // At the middle the eye is H off the chord's midpoint (smoothstep puts k = 0.5 at half time).
      const off = Math.sqrt(Math.abs(gapM(p0, mid) ** 2 - (chordM / 2) ** 2));
      if (H > 0) expect(Math.abs(off / H - 1)).toBeLessThan(1e-3);
      else expect(off).toBeLessThan(chordM * 1e-6 + 1);
      // Continuous through the middle, where it switches from the start's frame to the end's.
      const dt = 1e-5; // ms
      const before = observerPose(f, W, JD, t0 + flight(f).durationS * 500 - dt).position;
      const after = observerPose(f, W, JD, t0 + flight(f).durationS * 500 + dt).position;
      expect(gapM(before, after)).toBeLessThan(Math.max(chordM, H) * 1e-4);
    });
  }
});
