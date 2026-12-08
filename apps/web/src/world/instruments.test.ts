/**
 * U2 item 9: the instruments of ARCHITECTURE 6.3 and the rest of the tap menu (JOURNEYS 2.2): the ruler (Measure
 * from here), trails, the card, Ride along, the shadow cones and the telescope's star limit.
 */
import { describe, expect, it } from "vitest";
import { BODY_RADIUS_KM, solarPosition } from "@khu/ephemeris";
import { shadowCones } from "@khu/sky";
import { add, dot, length, normalize, scale, sub, vec3 } from "@khu/frames";
import { orbitAt, observerPose, settle, stepObserver } from "./observer.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";
import { applyAction } from "./menu.ts";
import { TRAIL_DAYS, TRAIL_POINTS, bodyCard, coneLines, measure, rideAngles, telescopeGain, trail, trailSpanDays } from "./instruments.ts";

const AU_KM = 149_597_870.7;
const jd = 2461383.5; // 8 December 2026

describe("the ruler (ARCHITECTURE 6.3; Measure from here)", () => {
  it("from where you stand: the angle between two things and the distance between them", () => {
    const eye = observerPose(orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0, elevation: 0 }), W, jd, 0).position;
    const p = positionsAt(jd);
    const m = measure(eye, p.bodies.get("Sun")!, p.bodies.get("Moon")!, jd);
    const toSun = normalize(tree.relative(eye, p.bodies.get("Sun")!, jd, "EARTH"));
    const toMoon = normalize(tree.relative(eye, p.bodies.get("Moon")!, jd, "EARTH"));
    expect(m.angleDeg).toBeCloseTo((Math.acos(dot(toSun, toMoon)) * 180) / Math.PI, 9);
    expect(m.distanceM / 1000 / AU_KM).toBeGreaterThan(0.97);
    expect(m.distanceM / 1000 / AU_KM).toBeLessThan(1.02);
  });
});

describe("trails (ARCHITECTURE 6.3): computed, relative to the anchor", () => {
  const lonOf = (v: { x: number; y: number }) => (Math.atan2(v.y, v.x) * 180) / Math.PI;
  const unwrap = (a: number[]) => {
    const out = [a[0]!];
    for (let i = 1; i < a.length; i++) {
      const d = a[i]! - a[i - 1]!;
      out.push(out[i - 1]! + d - 360 * Math.round(d / 360));
    }
    return out;
  };
  const opposition = 2460692.0; // Mars opposite the Sun, 16 January 2025
  it("Mars seen from the Earth loops back around opposition", () => {
    const t = trail("Mars", "Earth", opposition, 160, 161);
    const lons = unwrap(t.map(lonOf));
    const steps = lons.slice(1).map((l, i) => l - lons[i]!);
    expect(steps.some((d) => d < 0)).toBe(true); // retrograde
    expect(steps.some((d) => d > 0)).toBe(true);
  });
  it("seen from the Sun it does not", () => {
    const t = trail("Mars", "Sun", opposition, 160, 161);
    const lons = unwrap(t.map(lonOf));
    expect(lons.slice(1).every((l, i) => l - lons[i]! > 0)).toBe(true);
  });
  it("works backwards: it needs no clock, only the ephemeris", () => {
    const t = trail("Jupiter", "Earth", 2299160.5, 400, 41); // 1582
    expect(t).toHaveLength(41);
    const mid = solarPosition("Jupiter", 2299160.5);
    const e = solarPosition("Earth", 2299160.5);
    expect(length(sub(t[20]!, sub(mid, e)))).toBeLessThan(1e-12);
  });
});

describe("the card (JOURNEYS 2.2)", () => {
  it("the facts of a body, each with its tag", () => {
    const eye = observerPose(orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0, elevation: 0 }), W, jd, 0).position;
    const c = bodyCard("Mars", eye, jd);
    const f = Object.fromEntries(c.map((x) => [x.key, x]));
    expect(f.radius!.value).toBe(BODY_RADIUS_KM.Mars * 1000);
    expect(f.radius!.tag).toBe("real");
    expect(f.fromYou!.value).toBeGreaterThan(0);
    expect(f.lightFromYou!.value).toBeCloseTo(f.fromYou!.value / 299_792_458, 9);
    expect(f.fromSun!.value / 1000 / AU_KM).toBeGreaterThan(1.38);
    expect(f.fromSun!.value / 1000 / AU_KM).toBeLessThan(1.67);
    expect(c.every((x) => ["real", "real-approx", "model", "illustration"].includes(x.tag))).toBe(true);
  });
  it("a moon of the fit says so on its place", () => {
    const eye = observerPose(orbitAt("Saturn", { distanceMeters: 2e9, azimuth: 0, elevation: 0 }), W, jd, 0).position;
    expect(bodyCard("Hyperion", eye, jd).find((x) => x.key === "fromYou")!.tag).toBe("model");
  });
});

describe("Ride along (JOURNEYS 2.2)", () => {
  it("puts the eye behind the body, looking where it is going", () => {
    const a = rideAngles("Mars", jd);
    const off = vec3(Math.cos(a.elevation) * Math.cos(a.azimuth), Math.cos(a.elevation) * Math.sin(a.azimuth), Math.sin(a.elevation));
    const v = normalize(sub(solarPosition("Mars", jd + 0.01), solarPosition("Mars", jd - 0.01)));
    expect(dot(off, v)).toBeLessThan(-0.9); // behind
  });
  it("the action orbits the body in ride mode; a drag leaves it, a zoom keeps it", () => {
    const o = settle(applyAction("rideAlong", { kind: "body", id: "Mars" }, orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0, elevation: 0 }), W, jd, 0, true), 1e12);
    expect(o.controller).toMatchObject({ kind: "orbit", ride: true });
    expect(o.anchor).toMatchObject({ kind: "body", id: "Mars" });
    expect(stepObserver(o, { kind: "zoom", steps: 1 }, W).controller).toMatchObject({ ride: true });
    expect(stepObserver(o, { kind: "drag", dx: 10, dy: 0 }, W).controller).not.toHaveProperty("ride");
  });
});

describe("shadow cones (ARCHITECTURE 6.3, sky.shadowCones)", () => {
  it("the Earth's umbra ends where sky.shadowCones says, on the line from the Sun through the Earth", () => {
    const sun = vec3(0, 0, 0);
    const earth = vec3(AU_KM, 0, 0);
    const lines = coneLines(sun, earth, 695_700, 6378.137);
    const L = shadowCones(695_700, 6378.137, AU_KM).umbraLengthKm!;
    const apex = lines.umbra[0]![1];
    expect(length(sub(apex, add(earth, scale(vec3(1, 0, 0), L))))).toBeLessThan(1e-3);
    expect(L).toBeGreaterThan(1.3e6);
    expect(L).toBeLessThan(1.45e6);
    // The penumbra widens away from the Sun.
    for (const [a, b] of lines.penumbra) expect(length(sub(b, vec3(b.x, 0, 0)))).toBeGreaterThan(length(sub(a, vec3(a.x, 0, 0))));
  });
});

describe("the telescope (ARCHITECTURE 5.5)", () => {
  it("narrowing the view N times gains 5·log10(N) magnitudes; the normal view gains nothing", () => {
    expect(telescopeGain(45)).toBe(0);
    expect(telescopeGain(60)).toBe(0);
    expect(telescopeGain(4.5)).toBeCloseTo(5, 12);
    expect(telescopeGain(0.45)).toBeCloseTo(10, 12);
  });
});

describe("U2-AUDIT S3: a fast moon's trail is two laps, smooth", () => {
  it("Io about Jupiter spans two of its laps, each step a few degrees of its orbit", () => {
    const span = trailSpanDays("Io", "Jupiter");
    expect(span).toBeGreaterThan(3.4);
    expect(span).toBeLessThan(3.7);
    const t = trail("Io", "Jupiter", 2461383.5, span, TRAIL_POINTS);
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1]!;
      const b = t[i]!;
      const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / (Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z));
      expect(Math.acos(Math.min(1, cos)) * (180 / Math.PI)).toBeLessThan(5);
    }
  });
  it("the Moon about the Earth spans two months; a planet, or a moon seen from elsewhere, a year", () => {
    expect(trailSpanDays("Moon", "Earth")).toBeCloseTo(2 * 27.321661, 3);
    expect(trailSpanDays("Mars", "Sun")).toBe(TRAIL_DAYS);
    expect(trailSpanDays("Io", "Earth")).toBe(TRAIL_DAYS);
  });
});
