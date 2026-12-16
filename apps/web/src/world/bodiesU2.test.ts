/**
 * U2 item 2 in the app: every body of the body table is placed, drawn, picked, named, linked and flown to.
 */
import { describe, expect, it } from "vitest";
import { length, sub } from "@khu/frames";
import { BODY_IDS, BODY_TABLE, MOON_HOSTS, bodyFrameId, position, type BodyId } from "@khu/ephemeris";
import en from "../ui/locales/en.json";
import he from "../ui/locales/he.json";
import { DEFAULT_VIEW, FOCI, parseView, serializeView } from "../url.ts";
import { DEFAULT_DISTANCE, minDistance } from "./bodies.ts";
import { menuFor } from "./menu.ts";
import { linkFields, observerFromView, orbitAt, observerPose } from "./observer.ts";
import { bodyCandidates } from "./pick.ts";
import { SOLAR_BODIES, solarPlacements } from "./solar.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";
import { honestyItems, whereAmI } from "./hud.ts";
import type { Shown } from "./pick.ts";

const jd = 2461383.5; // 8 December 2026
const AU_KM = 149_597_870.7;
const ONE = { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 };

describe("positions of every body", () => {
  it("positionsAt() holds every body of the table that exists at the instant", () => {
    const pos = positionsAt(jd);
    for (const id of BODY_IDS) expect(pos.bodies.has(id), id).toBe(true);
    // Before launch Voyager 1 has no place.
    expect(positionsAt(2440000.5).bodies.has("Voyager1")).toBe(false);
  });
  it("moons live in their planet's BODY frame, which the world keeps attached", () => {
    for (const host of MOON_HOSTS) expect(tree.has(bodyFrameId(host)), host).toBe(true);
    expect(positionsAt(jd).bodies.get("Titan")!.frame).toBe("BODY:Saturn");
  });
  it("relative() from the Sun to Titan equals the ephemeris, to a metre", () => {
    const sun = positionsAt(jd).bodies.get("Sun")!;
    const titan = tree.relative(sun, positionsAt(jd).bodies.get("Titan")!, jd, "EARTH");
    const sat = position("Saturn", jd);
    const t = position("Titan", jd);
    const s = position("Sun", jd);
    const want = { x: (sat.x - s.x) * AU_KM + t.x, y: (sat.y - s.y) * AU_KM + t.y, z: (sat.z - s.z) * AU_KM + t.z };
    expect(length(sub(titan, want)) * 1000).toBeLessThan(1);
  });
});

describe("the Solar layer places every body (ARCHITECTURE 4.5)", () => {
  it("draws the bodies of the table, Voyager 1 only while it exists", () => {
    const ids = solarPlacements(positionsAt(jd).bodies.get("Sun")!, jd, ONE).map((p) => p.id);
    for (const id of ["Titan", "Pluto", "Ceres", "Halley", "Voyager1", "Charon"]) expect(ids).toContain(id);
    expect(SOLAR_BODIES.length).toBe(BODY_IDS.length);
  });
  it("at true scale a moon sits at its true place; enlarged, its orbit grows with its planet so nothing overlaps", () => {
    const eye = positionsAt(jd).bodies.get("Sun")!;
    const at = (f: number) => {
      const p = solarPlacements(eye, jd, { ...ONE, planetFactor: f });
      const sat = p.find((x) => x.id === "Saturn")!;
      const tit = p.find((x) => x.id === "Titan")!;
      return { sep: length(sub(tit.rel, sat.rel)), tr: tit.radius, sr: sat.radius };
    };
    const one = at(1);
    expect(one.sep * AU_KM).toBeCloseTo(length(position("Titan", jd)), -1);
    const big = at(200);
    expect(big.sep / one.sep).toBeCloseTo(200, 6);
    expect(big.sep).toBeGreaterThan(big.sr + big.tr);
  });
});

describe("flying to any body", () => {
  it("every body has a closest approach and a default viewing distance; the ten of version 1 keep theirs", () => {
    for (const id of BODY_IDS) {
      expect(minDistance(id), id).toBeCloseTo(BODY_TABLE[id].radiusKm * 1250, 6);
      expect(DEFAULT_DISTANCE[id], id).toBeGreaterThan(minDistance(id));
    }
    expect(DEFAULT_DISTANCE.Earth).toBe(1.6e9);
    expect(DEFAULT_DISTANCE.Mars).toBe(3.4e7);
  });
  it("orbiting Titan, the HUD names Titan", () => {
    const o = orbitAt("Titan", { distanceMeters: 5e6, azimuth: 0.3, elevation: 0.2 });
    const w = whereAmI(o, W, jd, 0);
    expect(w.world).toBe("Titan");
    expect(w.key).toBe("hud.where.above");
  });
  it("Titan is a pick candidate when the eye is beside Saturn", () => {
    const o = orbitAt("Saturn", { distanceMeters: 6e8, azimuth: 0.3, elevation: 0.2 });
    const eye = observerPose(o, W, jd, 0).position;
    const ids = bodyCandidates(eye, jd, ONE, false).map((c) => c.id);
    expect(ids).toContain("Titan");
    expect(ids).toContain("Saturn");
  });
});

describe("links name any body (ARCHITECTURE 6.5)", () => {
  it("with v=2, focus=Titan opens Titan; the version 1 focus stays what a version 1 reader opens", () => {
    const v = parseView("?focus=Titan&dist=5e6&v=2", DEFAULT_VIEW);
    expect(v.body).toBe("Titan");
    expect(v.focus).toBe(DEFAULT_VIEW.focus);
    const o = observerFromView(v, true);
    expect(o.anchor).toEqual({ kind: "body", id: "Titan", axes: "inertial" });
    expect(length(o.offsetM)).toBeCloseTo(5e6, 0);
  });
  it("without v=2 an unknown focus still falls back alone (url.test.ts, unchanged)", () => {
    expect(parseView("?focus=Titan", DEFAULT_VIEW).body).toBeUndefined();
    expect(parseView("?focus=Titan", DEFAULT_VIEW).focus).toBe(DEFAULT_VIEW.focus);
  });
  it("round trip: parseView(serializeView(v)) equals v", () => {
    const v = { ...DEFAULT_VIEW, jd, v: 2 as const, body: "Voyager1" as BodyId, ctl: "orbit" as const, az: 0.5, el: 0.1 };
    expect(parseView(serializeView(v), DEFAULT_VIEW)).toStrictEqual({ ...v, hdate: undefined });
  });
  it("the observer writes a body that version 1 did not know into `body`", () => {
    expect(linkFields(orbitAt("Ceres", { distanceMeters: 5e6, azimuth: 0, elevation: 0 })).body).toBe("Ceres");
    expect(linkFields(orbitAt("Mars", { distanceMeters: 5e7, azimuth: 0, elevation: 0 })).body).toBeUndefined();
    expect(FOCI).not.toContain("Ceres");
  });
});

describe("names and menus", () => {
  it("every body has a name in Hebrew and in English", () => {
    for (const id of BODY_IDS) {
      expect((en.body as Record<string, string>)[id], id).toBeTruthy();
      expect((he.body as Record<string, string>)[id], id).toBeTruthy();
    }
  });
  it("the menu: a small body or a spacecraft has no Look from here (JOURNEYS 2.3)", () => {
    expect(menuFor({ kind: "body", id: "Voyager1" }, "explore", "orbit").map((a) => a.id)).not.toContain("lookFrom");
    expect(menuFor({ kind: "body", id: "Halley" }, "explore", "orbit").map((a) => a.id)).not.toContain("lookFrom");
    expect(menuFor({ kind: "body", id: "Titan" }, "explore", "orbit").map((a) => a.id)).toEqual(expect.arrayContaining(["flyTo", "orbit"]));
  });
});

describe("the honesty tag of the new bodies (ARCHITECTURE 6.6)", () => {
  it("a fitted moon on screen is a Model; Mimas carries its note", () => {
    const o = orbitAt("Saturn", { distanceMeters: 2e9, azimuth: 0.3, elevation: 0.4 });
    const pose = observerPose(o, W, jd, 0);
    const s: Shown = { eye: pose.position, look: pose.aim, up: null, fovDeg: 45, width: 1280, height: 800, jd, factors: ONE, standingOnEarth: false, anchorDistanceM: 2e9 };
    const items = honestyItems(s, "real");
    expect(items.find((i) => i.id === "Titan")).toEqual({ id: "Titan", tag: "model", why: "fittedMoon" });
    expect(items.find((i) => i.id === "Mimas")).toEqual({ id: "Mimas", tag: "model", why: "fittedMoonPlace" });
    expect(items.find((i) => i.id === "Saturn")?.tag).toBe("real");
  });
});

describe("U5 audit S6a: comet orbit lines alone", () => {
  it("with no head drawn but the orbit lines on, the comets are an Illustration with their own reason; with heads, approximate", () => {
    const o = orbitAt("Sun", { distanceMeters: 9e11, azimuth: 0.3, elevation: 1.4 });
    const pose = observerPose(o, W, jd, 0);
    const base: Shown = { eye: pose.position, look: pose.aim, up: null, fovDeg: 45, width: 1280, height: 800, jd, factors: ONE, standingOnEarth: false, anchorDistanceM: 9e11 };
    const lines = honestyItems({ ...base, comets: { heads: false, tails: false, stream: false, orbits: true } }, "real");
    expect(lines.find((i) => i.id === "comets")).toEqual({ id: "comets", tag: "illustration", why: "staleCometOrbits" });
    const heads = honestyItems({ ...base, comets: { heads: true, tails: false, stream: false, orbits: true } }, "real");
    expect(heads.find((i) => i.id === "comets")).toEqual({ id: "comets", tag: "approximate", why: "twoBodyComets" });
    expect(en.hud.why.staleCometOrbits).toContain("{{names}}");
    expect(he.hud.why.staleCometOrbits).toContain("{{names}}");
  });
});
