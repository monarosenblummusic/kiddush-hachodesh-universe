/**
 * JOURNEYS 3.4: the scale ladder. Its rungs are the computed sizes of `journeys-numbers.json`; a rung is lit only
 * when the layer behind it is drawn (U2 lights the light-day; the stars wait for U3, the Galaxy for U4).
 * `ladderMarkers(observer, jd)` returns the two powers of ten (JOURNEYS 3.9).
 */
import { describe, expect, it } from "vitest";
import { BODY_RADIUS_KM } from "@khu/ephemeris";
import numbers from "../../../../docs/reference/journeys-numbers.json";
import { orbitAt, settle, standAt } from "./observer.ts";
import { observerWorld as W } from "./world.ts";
import { CLIMB_MAX_STEP_S, RUNGS, climb, climbStepS, flyToScale, ladderMarkers, litRungs, nearestRung } from "./ladder.ts";

const mars = 2461295.5; // 12 September 2026
type Num = { value: [number, number]; tolerance: number | [number, number] };
const num = (id: string) => numbers.numbers.find((n) => n.id === id) as unknown as Num;

describe("the rungs (JOURNEYS 3.4)", () => {
  it("each rung's size and power of ten are the computed ones", () => {
    for (const r of RUNGS) {
      const n = num(`LAD-${r.id}`);
      expect(r.meters / n.value[0], r.id).toBeCloseTo(1, 2);
      expect(Math.log10(r.meters), r.id).toBeCloseTo(n.value[1], 1);
    }
  });
  it("U2 lights the near rungs and the light-day; Alpha Centauri, the naked-eye stars and the Galaxy stay dark", () => {
    expect(litRungs("U2").map((r) => r.id)).toEqual(["person", "earth", "moon-orbit", "au", "neptune", "lightday"]);
    expect(RUNGS.map((r) => r.id)).toEqual(["person", "earth", "moon-orbit", "au", "neptune", "lightday", "acen", "eye", "centre", "andromeda", "web", "universe"]);
  });
});

describe("ladderMarkers (JOURNEYS 3.9)", () => {
  it("standing on Mars: the bright bar beside a person, the gold tick beside the Earth to the Sun", () => {
    const m = ladderMarkers(standAt("Mars", 18.4, 77.5), W, mars, 0);
    expect(nearestRung(m.view, "U2").id).toBe("person");
    expect(nearestRung(m.home!, "U2").id).toBe("au");
  });
  it("orbiting the Earth at the Moon's distance: the bar on Earth to Moon; at home the tick is gone", () => {
    const m = ladderMarkers(orbitAt("Earth", { distanceMeters: 3.85e8, azimuth: 0, elevation: 0.3 }), W, mars, 0);
    expect(m.view).toBeCloseTo(8.585, 2);
    expect(nearestRung(m.home!, "U2").id).toBe("moon-orbit");
    expect(ladderMarkers(standAt("Earth", 31.778, 35.235), W, mars, 0).home).toBeNull();
  });
});

describe("moving on the ladder", () => {
  it("tapping a lit rung flies to that scale, keeping the anchor", () => {
    const o = flyToScale(orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0.4, elevation: 0.2 }), RUNGS.find((r) => r.id === "moon-orbit")!, W, mars, 0, false);
    const end = settle(o, 1e12);
    expect(end.anchor).toMatchObject({ kind: "body", id: "Earth" });
    expect(end.controller.kind === "orbit" && end.controller.distanceMeters).toBeCloseTo(3.85e8, -6);
  });
  it("from the ground, a rung lifts you off the world you stand on, which stays the anchor", () => {
    const o = settle(flyToScale(standAt("Mars", 18.4, 77.5), RUNGS.find((r) => r.id === "earth")!, W, mars, 0, false), 1e12);
    expect(o.anchor).toMatchObject({ kind: "body", id: "Mars" });
    expect(o.controller.kind === "orbit" && o.controller.distanceMeters).toBeCloseTo(1.28e7, -5);
  });
  it("no rung puts you inside the world: the person rung over Mars stops at its least distance", () => {
    const o = settle(flyToScale(orbitAt("Mars", { distanceMeters: 1e9, azimuth: 0, elevation: 0 }), RUNGS[0]!, W, mars, 0, false), 1e12);
    expect(o.controller.kind === "orbit" && o.controller.distanceMeters).toBeGreaterThan(BODY_RADIUS_KM.Mars * 1000);
  });
  it("hold to climb: one power of ten a second, up or down, in one unbroken motion", () => {
    const o = orbitAt("Earth", { distanceMeters: 1e8, azimuth: 0, elevation: 0 });
    const up = climb(o, +1, 0.5);
    expect(up.controller.kind === "orbit" && up.controller.distanceMeters).toBeCloseTo(1e8 * Math.sqrt(10), -3);
    const down = climb(o, -1, 1);
    expect(down.controller.kind === "orbit" && down.controller.distanceMeters).toBeCloseTo(1e7, -2);
  });
});

describe("climbStepS: a hold climbs by the clock, not by frames (U2-AUDIT B1)", () => {
  it("a slow frame climbs its whole time, so a slow computer climbs as far in the same hold", () => {
    expect(climbStepS(1000, 1400)).toBeCloseTo(0.4, 9);
    expect(climbStepS(1000, 1900)).toBeCloseTo(0.9, 9);
  });
  it("a long pause (a hidden tab) does not jump, and time never runs backwards", () => {
    expect(climbStepS(0, 60_000)).toBe(CLIMB_MAX_STEP_S);
    expect(CLIMB_MAX_STEP_S).toBe(1);
    expect(climbStepS(2000, 1000)).toBe(0);
  });
});

