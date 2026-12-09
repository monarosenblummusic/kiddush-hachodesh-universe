/**
 * U2 item 9, carried in from U1 (STATUS "U2 build plan"): the gold Thread drawn in the sky (JOURNEYS 3.3), its
 * menu (JOURNEYS 2.3: Take me home, What time is it at home?), and "as seen" with light-time (ARCHITECTURE 3.3).
 */
import { describe, expect, it } from "vitest";
import { BODY_RADIUS_KM, JERUSALEM } from "@khu/ephemeris";
import { dot, length, normalize, vec3 } from "@khu/frames";
import numbers from "../../../../docs/reference/journeys-numbers.json";
import { orbitAt, observerPose, settle, standAt } from "./observer.ts";
import { observerWorld as W, tree } from "./world.ts";
import { HOME_RADIUS_M, threadHome, whereAmI } from "./hud.ts";
import { menuFor } from "./menu.ts";
import { EDGE_PX, homeTimes, takeMeHome, threadDrawn, threadLine, threadMarker } from "./thread.ts";
import type { Shown } from "./pick.ts";

const MIN = 60;
const mars = 2461295.5; // 12 September 2026
const num = (id: string) => numbers.numbers.find((n) => n.id === id) as { value: number; tolerance: number };
const onMars = () => observerPose(orbitAt("Mars", { distanceMeters: BODY_RADIUS_KM.Mars * 1000 + 10e3, azimuth: 0, elevation: 0 }), W, mars, 0).position;

describe("the Thread with light-time (JOURNEYS 3.3: it ends where you see the Earth)", () => {
  it("as seen, it ends on the hilltop where its light left it: from Mars, 14.9 minutes earlier [J3-mars-lighttime]", () => {
    const eye = onMars();
    const now = threadHome(eye, mars);
    const seen = threadHome(eye, mars, "seen");
    expect(now.asSeen).toBe(false);
    expect(seen.asSeen).toBe(true);
    const light = num("J3-mars-lighttime");
    expect(Math.abs(seen.lightTimeS / MIN - light.value)).toBeLessThanOrEqual(light.tolerance);
    // Not the same point: the Earth moved about 30 km/s × 15 min while its light was on the way.
    const apart = length(tree.relative(now.home, seen.home, mars, "EARTH")); // km
    expect(apart).toBeGreaterThan(10_000);
    expect(apart).toBeLessThan(60_000);
  });
  it("on the hilltop it has no length either way", () => {
    const eye = observerPose(standAt("Earth", JERUSALEM.lat, JERUSALEM.lon), W, mars, 0).position;
    expect(threadHome(eye, mars, "seen").atHome).toBe(true);
    expect(threadHome(eye, mars, "seen").distanceM).toBeLessThan(HOME_RADIUS_M);
  });
});

describe("What time is it at home? (JOURNEYS 2.3 notes)", () => {
  it("two lines: home now, and home as you would see it, earlier by the light-time; on Mars 14.9 minutes [J3-mars-lighttime]", () => {
    const h = threadHome(onMars(), mars);
    const t = homeTimes(mars, h.lightTimeS);
    expect(t.nowJd).toBe(mars);
    const light = num("J3-mars-lighttime");
    expect(Math.abs((t.nowJd - t.seenJd) * 1440 - light.value)).toBeLessThanOrEqual(light.tolerance);
  });
});

describe("the Thread in the sky", () => {
  it("runs from just in front of and below the eye toward home; a far home is drawn at its direction", () => {
    const fwd = vec3(1, 0, 0);
    const up = vec3(0, 0, 1);
    const near = threadLine(vec3(3e5, 4e5, 0), fwd, up);
    expect(dot(near.from, fwd)).toBeGreaterThan(0);
    expect(dot(near.from, up)).toBeLessThan(0);
    expect(length(near.from)).toBeLessThan(0.05); // within 50 m of the eye, in km
    expect(near.to).toEqual(vec3(3e5, 4e5, 0));
    const far = threadLine(vec3(0, 2.6e10, 0), fwd, up); // Voyager 1's distance, beyond the overlay camera's far plane
    expect(length(far.to)).toBeLessThanOrEqual(1e9);
    expect(normalize(far.to)).toEqual(vec3(0, 1, 0));
  });

  const view = (look: [number, number, number]): Shown => ({
    eye: { frame: "EARTH", x: 0, y: 0, z: 0 },
    look: vec3(...look),
    up: vec3(0, 0, 1),
    fovDeg: 60,
    width: 800,
    height: 600,
    jd: mars,
    factors: { earthMoonWeight: 1, planetFactor: 1, sunFactor: 1, pixelsPerRadian: 500, focusId: null },
    standingOnEarth: false,
    anchorDistanceM: 1,
  });
  it("home in view: a ring on it", () => {
    const m = threadMarker(view([1, 0, 0]), vec3(1, 0, 0));
    expect(m.inView).toBe(true);
    expect(m.x).toBeCloseTo(400, 6);
    expect(m.y).toBeCloseTo(300, 6);
  });
  it("home behind you: an arrow on the edge, pointing the short way round", () => {
    // Looking along +x with +z up, right is −y. Home behind and to the left (+y): the arrow sits on the left edge.
    const m = threadMarker(view([1, 0, 0]), normalize(vec3(-1, 0.3, 0)));
    expect(m.inView).toBe(false);
    expect(m.x).toBeCloseTo(EDGE_PX, 6);
    expect(Math.abs(m.y - 300)).toBeLessThan(1);
    expect(Math.cos(m.angleRad)).toBeCloseTo(-1, 6); // pointing left
    // Above you, behind: the top edge, pointing up.
    const up = threadMarker(view([1, 0, 0]), normalize(vec3(-1, 0, 0.5)));
    expect(up.y).toBeCloseTo(EDGE_PX, 6);
    expect(Math.sin(up.angleRad)).toBeCloseTo(-1, 6); // screen y grows downward
  });
});

describe("Take me home (JOURNEYS 2.2)", () => {
  it("flies back to the hilltop and ends standing in Jerusalem", () => {
    const from = orbitAt("Mars", { distanceMeters: 2e7, azimuth: 0, elevation: 0 });
    const o = takeMeHome(from, W, mars, 0, false);
    expect(o.controller.kind).toBe("flight");
    const end = settle(o, 1e12);
    expect(end.controller.kind).toBe("stand");
    expect(whereAmI(end, W, mars, 1e12)).toEqual({ key: "hud.where.site", world: "Earth", site: "Jerusalem" });
    expect(threadHome(observerPose(end, W, mars, 1e12).position, mars).atHome).toBe(true);
  });
  it("the Thread's menu offers Take me home and What time is it at home?, and nothing else (JOURNEYS 2.3)", () => {
    expect(menuFor({ kind: "thread" }, "explore", "orbit").map((a) => a.id)).toEqual(["takeHome", "homeTime"]);
    expect(menuFor({ kind: "thread" }, "explore", "fly").every((a) => a.state === "offered")).toBe(true);
  });
});

describe("U2-AUDIT S1: the Thread in the Journeys", () => {
  it("is drawn in Explore and in a Journey; not in the Calculator, not in a lesson (which draws its own)", () => {
    expect(threadDrawn("explore", null)).toBe(true);
    expect(threadDrawn("calculator", null)).toBe(false);
    expect(threadDrawn("learn", "01-month")).toBe(false);
    expect(threadDrawn("learn", "00-prologue")).toBe(false);
    expect(threadDrawn("learn", "j2-molad-moon")).toBe(true);
    expect(threadDrawn("learn", null)).toBe(false);
  });
});

describe("U3 re-audit R3: the Thread waits for the hint in a find step", () => {
  it("is not drawn while a Journey step asks the learner to find something, and is drawn again after", () => {
    expect(threadDrawn("learn", "j4-sun-as-star", true)).toBe(false);
    expect(threadDrawn("learn", "j4-sun-as-star", false)).toBe(true);
    expect(threadDrawn("learn", "j4-sun-as-star")).toBe(true);
  });
});
