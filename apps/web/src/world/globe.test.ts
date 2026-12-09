/**
 * The globe inset and the sunrise line (JOURNEYS 4.1): "A small globe of the world sits in a corner with a mark
 * where you stand. Tap the globe to stand somewhere else. One more button: Follow the sunrise line."
 */
import { describe, expect, it } from "vitest";
import { dot, normalize, quatRotate, vec3 } from "@khu/frames";
import { orientation, sunBodyFixed, sunriseLongitude } from "@khu/ephemeris";
import { globeProject, globeUnproject, globeTerminator, standElsewhere, toggleSunrise } from "./globe.ts";
import { observerPose, standAt } from "./observer.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";

const JD = 2461287.5;
const DEG = Math.PI / 180;

describe("the globe's picture: an orthographic view centred where you stand", () => {
  it("the place you stand is the centre", () => {
    expect(globeProject(18.4, 77.5, 18.4, 77.5)).toEqual({ x: 0, y: 0, visible: true });
  });

  it("north is up and east is right", () => {
    const n = globeProject(28.4, 77.5, 18.4, 77.5);
    const e = globeProject(18.4, 87.5, 18.4, 77.5);
    expect(n.y).toBeGreaterThan(0);
    expect(Math.abs(n.x)).toBeLessThan(1e-12);
    expect(e.x).toBeGreaterThan(0);
  });

  it("the far side is hidden", () => {
    expect(globeProject(-18.4, 77.5 + 180, 18.4, 77.5).visible).toBe(false);
  });

  it("a tap on the picture gives back the place drawn there", () => {
    for (const [lat, lon] of [[10, 20], [-40, 100], [60, -150], [0, 77.5]] as const) {
      const p = globeProject(lat, lon, 18.4, 77.5);
      if (!p.visible) continue;
      const back = globeUnproject(p.x, p.y, 18.4, 77.5)!;
      expect(back.latDeg).toBeCloseTo(lat, 9);
      expect(((back.lonDeg - lon + 540) % 360) - 180).toBeCloseTo(0, 9);
    }
  });

  it("a tap off the disc is nothing", () => {
    expect(globeUnproject(0.8, 0.8, 0, 0)).toBeNull();
  });

  it("the terminator drawn on it is where the Sun is on the horizon", () => {
    const line = globeTerminator("Mars", JD, 64);
    expect(line.length).toBe(64);
    const s = sunBodyFixed("Mars", JD);
    for (const p of line) {
      const up = vec3(Math.cos(p.latDeg * DEG) * Math.cos(p.lonDeg * DEG), Math.cos(p.latDeg * DEG) * Math.sin(p.lonDeg * DEG), Math.sin(p.latDeg * DEG));
      expect(Math.abs(dot(up, s))).toBeLessThan(1e-9);
    }
  });
});

describe("moving about without walking", () => {
  it("tapping the globe stands you there, looking the same way", () => {
    const o = standAt("Mars", 18.4, 77.5, { lookAzDeg: 120, lookAltDeg: 4 }, 30);
    const moved = standElsewhere(o, -4.6, 137.4);
    expect(moved.anchor).toEqual({ kind: "site", body: "Mars", latDeg: -4.6, lonDeg: 137.4 });
    expect(moved.controller).toEqual(o.controller);
    expect(moved.fovDeg).toBe(30);
  });

  it("Follow the sunrise line keeps you on the edge of day; Stand still leaves you where the line had brought you", () => {
    const o = standAt("Moon", 0, 0);
    const following = toggleSunrise(o, JD);
    expect(following.anchor).toMatchObject({ kind: "site", body: "Moon", latDeg: 0, follow: "sunrise" });
    const later = JD + 3;
    const stopped = toggleSunrise(following, later);
    expect(stopped.anchor).toEqual({ kind: "site", body: "Moon", latDeg: 0, lonDeg: sunriseLongitude("Moon", 0, later) });
  });

  it("works on the Earth too: the Sun stays within 0.3° of the horizon (geodetic against geocentric latitude)", () => {
    const o = toggleSunrise(standAt("Earth", 31.778, 35.2354), JD);
    for (const jd of [JD, JD + 0.25, JD + 1]) {
      const pose = observerPose(o, W, jd, 0);
      const up = normalize(tree.vectorToFrame(vec3(0, 0, 1), pose.position.frame, "EARTH", jd));
      const sun = normalize(tree.relative(pose.position, positionsAt(jd).bodies.get("Sun")!, jd, "EARTH"));
      expect(Math.abs(Math.asin(dot(up, sun)) / DEG)).toBeLessThan(0.3);
    }
    void quatRotate;
    void orientation;
  });
});
