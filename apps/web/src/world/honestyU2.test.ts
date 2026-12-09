/**
 * U2-AUDIT B2: the honesty tag counts a world that fills part of the view however its centre lies, and the Model
 * of an eclipse shadow or of planetshine whenever either is drawn (ARCHITECTURE 6.6; CLAUDE.md "the weakest wins").
 */
import { describe, expect, it } from "vitest";
import { normalize, sub, vec3, type Position, type Vec3 } from "@khu/frames";
import { BODY_TABLE, bodyFrameId, sunriseLongitude, type BodyId } from "@khu/ephemeris";
import { honestyItems, honestyTag, whereAmI } from "./hud.ts";
import { standAt } from "./observer.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";
import type { Shown } from "./pick.ts";

const DEG = Math.PI / 180;
const JD = 2461383.5;

/** An eye `heightKm` above a world's surface along its frame's +x, looking `pitchDeg` from level (towards +z). */
function above(id: BodyId, heightKm: number, pitchDeg: number, jd = JD): Shown {
  const r = BODY_TABLE[id].radiusKm;
  return {
    eye: { frame: bodyFrameId(id), x: r + heightKm, y: 0, z: 0 },
    look: vec3(Math.sin(pitchDeg * DEG), 0, Math.cos(pitchDeg * DEG)),
    up: vec3(Math.cos(pitchDeg * DEG), 0, -Math.sin(pitchDeg * DEG)),
    fovDeg: 45,
    width: 1280,
    height: 800,
    jd,
    factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 },
    standingOnEarth: false,
    anchorDistanceM: heightKm * 1000,
  };
}

/** An eye `km` from a body's centre on the side `from` gives (a unit vector in EARTH axes), looking at it. */
function lookingAt(id: BodyId, km: number, from: (rel: { sun: Vec3 }) => Vec3, jd: number): Shown {
  const c = positionsAt(jd).bodies.get(id)!;
  const sunRel = tree.relative(c, positionsAt(jd).bodies.get("Sun")!, jd, "EARTH");
  const d = normalize(from({ sun: normalize(sunRel) }));
  const k = 1000 / tree.get(c.frame).unitMeters; // km to the frame's unit
  const eye: Position = { frame: c.frame, x: c.x + d.x * km * k, y: c.y + d.y * km * k, z: c.z + d.z * km * k };
  const look = normalize(sub(vec3(0, 0, 0), d));
  const up = Math.abs(look.z) > 0.9 ? vec3(1, 0, 0) : vec3(0, 0, 1);
  return { eye, look, up, fovDeg: 45, width: 1280, height: 800, jd, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 }, standingOnEarth: false, anchorDistanceM: km * 1000 };
}

describe("a world that fills part of the view counts, wherever its centre is", () => {
  it.each([
    [400, -20],
    [100, -5],
    [0.002, 5],
  ])("Mars from %d km up, looking %d° from level: Mars is listed; its air glow has faded (S4), so none", (h, pitch) => {
    const items = honestyItems(above("Mars", h, pitch), "real");
    expect(items.some((i) => i.id === "Mars" && i.why !== "airGlow")).toBe(true);
    expect(items.some((i) => i.why === "airGlow")).toBe(false);
  });
  it("Mars from 6,000 km up, looking 60° below level: Mars and its air glow are listed, an Illustration", () => {
    const items = honestyItems(above("Mars", 6000, -60), "real");
    expect(items.some((i) => i.id === "Mars" && i.why === "airGlow")).toBe(true);
    expect(honestyTag(items).tag).toBe("illustration");
  });
  it("Mars behind you, from 400 km, looking straight out: not listed", () => {
    const s = above("Mars", 400, 90);
    expect(honestyItems(s, "real").some((i) => i.id === "Mars")).toBe(false);
  });
});

describe("eclipse shadows and planetshine are Models (ARCHITECTURE 6.6)", () => {
  const TOTALITY = 2460748.7916; // 14 March 2025, 07:00 UT (ECL-01)
  it("the Moon inside the Earth's umbra, from 10,000 km: Model, eclipse shadow", () => {
    const s = lookingAt("Moon", 10_000, ({ sun }) => vec3(-sun.y, sun.x, 0.3), TOTALITY);
    const t = honestyTag(honestyItems(s, "real"));
    expect(t.list.some((g) => g.tag === "model" && g.why === "eclipseShadow" && g.ids.includes("Moon"))).toBe(true);
  });
  it("the same Moon a week later, full and side-lit from 10,000 km: no shadow, and its lit side faces you", () => {
    const s = lookingAt("Moon", 10_000, ({ sun }) => sun, TOTALITY + 7);
    const items = honestyItems(s, "real");
    expect(items.some((i) => i.why === "eclipseShadow")).toBe(false);
    expect(items.some((i) => i.why === "planetshine")).toBe(false);
  });
  it("the Moon's night side, lit by the Earth, from 10,000 km: Model, planetshine", () => {
    const s = lookingAt("Moon", 10_000, ({ sun }) => vec3(-sun.x, -sun.y, -sun.z), TOTALITY + 7);
    expect(honestyItems(s, "real").some((i) => i.id === "Moon" && i.tag === "model" && i.why === "planetshine")).toBe(true);
  });
});

describe("U2-AUDIT S5: on the sunrise line the HUD says where you are now", () => {
  it("following the sunrise line on Mars, the longitude is the line's, not the start's", () => {
    const o = standAt("Mars", 0, 0, undefined, undefined, "sunrise");
    for (const jd of [JD, JD + 0.3]) {
      const w = whereAmI(o, W, jd, 0);
      expect(w.key).toBe("hud.where.latLon");
      expect(w.lonDeg).toBeCloseTo(sunriseLongitude("Mars", 0, jd), 6);
    }
    expect(whereAmI(o, W, JD, 0).lonDeg).not.toBeCloseTo(whereAmI(o, W, JD + 0.3, 0).lonDeg!, 0);
  });
});
