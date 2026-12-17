/**
 * ARCHITECTURE 6.6 and JOURNEYS 3: the HUD's values for what exists in U1. Where you are, the thread home,
 * and the honesty tag, computed from what is on screen with the weakest item winning.
 */
import { describe, expect, it } from "vitest";
import { BODY_RADIUS_KM, JERUSALEM } from "@khu/ephemeris";
import numbers from "../../../../docs/reference/journeys-numbers.json";
import { orbitAt, observerPose, standAt } from "./observer.ts";
import { observerWorld as W } from "./world.ts";
import { MIN_ALPHA } from "./solar.ts";
import { HOME_RADIUS_M, TAG_ORDER, honestyItems, honestyTag, hudAt, threadHome, whereAmI, type HonestyItem } from "./hud.ts";
import type { Shown } from "./pick.ts";

const AU_M = 149_597_870_700;
const C = 299_792_458;
const jd = 2461383.5; // 8 December 2026
const num = (id: string) => numbers.numbers.find((n) => n.id === id) as { value: number; tolerance: number };

describe("where you are (JOURNEYS 3.2)", () => {
  it("standing at the named site", () => {
    expect(whereAmI(standAt("Earth", JERUSALEM.lat, JERUSALEM.lon), W, jd, 0)).toEqual({ key: "hud.where.site", world: "Earth", site: "Jerusalem" });
  });
  it("standing at an unnamed place gives latitude and longitude", () => {
    const w = whereAmI(standAt("Earth", -33.9, 18.4), W, jd, 0);
    expect(w).toMatchObject({ key: "hud.where.latLon", world: "Earth" });
    expect(w.latDeg).toBeCloseTo(-33.9, 6);
    expect(w.lonDeg).toBeCloseTo(18.4, 6);
  });
  it("orbiting close: the height above the surface", () => {
    const w = whereAmI(orbitAt("Earth", { distanceMeters: BODY_RADIUS_KM.Earth * 1000 + 400e3, azimuth: 0.3, elevation: 0.2 }), W, jd, 0);
    expect(w.key).toBe("hud.where.above");
    expect(w.world).toBe("Earth");
    expect(w.distanceM).toBeCloseTo(400e3, -1);
  });
  it("inside a planet's system: the distance from the planet", () => {
    const w = whereAmI(orbitAt("Jupiter", { distanceMeters: 1.2e9, azimuth: 1, elevation: 0 }), W, jd, 0);
    expect(w).toMatchObject({ key: "hud.where.from", world: "Jupiter" });
    expect(w.distanceM).toBeCloseTo(1.2e9, -2);
  });
  it("in the Solar System near nothing: astronomical units from the Sun", () => {
    const w = whereAmI(orbitAt("Sun", { distanceMeters: 100 * AU_M, azimuth: 0, elevation: 0.5 }), W, jd, 0);
    expect(w.key).toBe("hud.where.fromSun");
    expect(w.distanceM! / AU_M).toBeCloseTo(100, 6);
  });
  it("far from the planet it orbits, you are placed by the Sun", () => {
    const w = whereAmI(orbitAt("Earth", { distanceMeters: 2 * AU_M, azimuth: 0, elevation: 1.2 }), W, jd, 0);
    expect(w.key).toBe("hud.where.fromSun");
  });
});

describe("the thread home (ARCHITECTURE 6.3, JOURNEYS 3.3)", () => {
  it("on the hilltop the thread has no length: Home", () => {
    const o = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon);
    const h = threadHome(observerPose(o, W, jd, 0).position, jd);
    expect(h.distanceM).toBeLessThan(HOME_RADIUS_M);
    expect(h.atHome).toBe(true);
  });
  it("from Mars on 12 September 2026: [J3-mars-earth-dist] and [J3-mars-lighttime]", () => {
    const t = 2461295.5;
    const o = orbitAt("Mars", { distanceMeters: BODY_RADIUS_KM.Mars * 1000 + 10e3, azimuth: 0, elevation: 0 });
    const h = threadHome(observerPose(o, W, t, 0).position, t);
    const dist = num("J3-mars-earth-dist");
    const light = num("J3-mars-lighttime");
    expect(Math.abs(h.distanceM / AU_M - dist.value)).toBeLessThanOrEqual(dist.tolerance);
    expect(Math.abs(h.lightTimeS / 60 - light.value)).toBeLessThanOrEqual(light.tolerance);
    expect(h.atHome).toBe(false);
  });
  it("light-time is the distance over c", () => {
    const o = orbitAt("Moon", { distanceMeters: 5e6, azimuth: 0, elevation: 0 });
    const h = threadHome(observerPose(o, W, jd, 0).position, jd);
    expect(h.lightTimeS).toBeCloseTo(h.distanceM / C, 12);
  });
  it("is hidden in the Calculator (JOURNEYS 2.7)", () => {
    const o = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });
    expect(hudAt(o, W, jd, 0, "explore").home).not.toBeNull();
    expect(hudAt(o, W, jd, 0, "calculator").home).toBeNull();
  });
});

describe("the honesty tag (ARCHITECTURE 6.6, JOURNEYS 3.5)", () => {
  const item = (id: string, tag: HonestyItem["tag"], why = "data"): HonestyItem => ({ id, tag, why });
  it("the order is Real data, approximate, Model, Illustration", () => {
    expect(TAG_ORDER).toEqual(["real", "approximate", "model", "illustration"]);
  });
  it("nothing on screen is Real data", () => {
    expect(honestyTag([]).tag).toBe("real");
  });
  it("the weakest item wins, and the list is weakest first", () => {
    const t = honestyTag([item("Sun", "real"), item("Mars", "illustration", "enlarged"), item("Moon", "approximate")]);
    expect(t.tag).toBe("illustration");
    expect(t.list.map((g) => g.tag)).toEqual(["illustration", "approximate", "real"]);
    expect(t.list[0]).toEqual({ tag: "illustration", why: "enlarged", ids: ["Mars"] });
  });

  const frame = (over: Partial<Shown>): Shown => {
    const o = orbitAt("Sun", { distanceMeters: 3e12, azimuth: -1.2, elevation: 0.6 });
    const p = observerPose(o, W, jd, 0);
    return {
      eye: p.position,
      look: p.aim,
      up: p.up,
      fovDeg: 45,
      width: 1280,
      height: 800,
      jd,
      factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 },
      standingOnEarth: false,
      anchorDistanceM: 3e12,
      ...over,
    };
  };
  it("enlarged planets on screen make it an Illustration; at true scale it is Real data", () => {
    const enlarged = honestyTag(honestyItems(frame({ factors: { planetFactor: 15, sunFactor: 3.75, earthMoonWeight: 0 } }), "real"));
    expect(enlarged.tag).toBe("illustration");
    expect(enlarged.list[0]!.why).toBe("enlarged");
    const trueScale = honestyTag(honestyItems(frame({}), "real"));
    expect(trueScale.tag).toBe("real");
    expect(trueScale.list).toHaveLength(1);
    expect(trueScale.list[0]!.ids).toEqual(expect.arrayContaining(["Sun", "Earth", "Jupiter"]));
  });
  it("while the eye is still adjusting, the tag says Illustration for it (ARCHITECTURE 5.5)", () => {
    const t = honestyTag(honestyItems(frame({ adapting: true }), "real"));
    expect(t.tag).toBe("illustration");
    expect(t.list.some((g) => g.why === "adapting")).toBe(true);
    expect(honestyTag(honestyItems(frame({}), "real")).list.some((g) => g.why === "adapting")).toBe(false);
  });
  it("Saturn's rings, once they show, are an Illustration (their transparency is not yet sourced)", () => {
    const near = honestyItems(frame({ factors: { planetFactor: 400, sunFactor: 3.75, earthMoonWeight: 0 } }), "real");
    expect(near.some((i) => i.why === "rings")).toBe(true);
    expect(honestyItems(frame({}), "real").some((i) => i.why === "rings")).toBe(false);
  });
  it("a world's air glow (rim), once it shows, is an Illustration; the Earth has none yet", () => {
    const near = honestyItems(frame({ factors: { planetFactor: 400, sunFactor: 3.75, earthMoonWeight: 0 } }), "real");
    expect(near.filter((i) => i.why === "airGlow").map((i) => i.id)).toEqual(expect.arrayContaining(["Jupiter"]));
    expect(near.some((i) => i.why === "airGlow" && i.id === "Earth")).toBe(false);
    expect(honestyItems(frame({}), "real").some((i) => i.why === "airGlow")).toBe(false);
  });
  it("far from today the bodies are Real data, approximate", () => {
    expect(honestyTag(honestyItems(frame({ jd: 2151494.5 }), "approximate")).tag).toBe("approximate");
  });
  it("V1: a surface map on screen is an item of its own class, and the weakest still wins", () => {
    const f = frame({});
    const seen = [...new Set(honestyItems(f, "real").map((i) => i.id))].filter((id) => ["Sun", "Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"].includes(id) && id !== "Sun");
    expect(seen.length).toBeGreaterThan(1);
    const [a, b] = seen as [string, string];
    expect(honestyItems(f, "real").some((i) => i.why.startsWith("surface"))).toBe(false);
    const withMaps = honestyItems({ ...f, surfaces: [{ id: a, tag: "real", why: "surfaceMosaic" }, { id: b, tag: "illustration", why: "surfaceArtist" }] }, "real");
    expect(withMaps).toContainEqual({ id: a, tag: "real", why: "surfaceMosaic" });
    expect(withMaps).toContainEqual({ id: b, tag: "illustration", why: "surfaceArtist" });
    expect(honestyTag(withMaps).tag).toBe("illustration");
  });
  it("V1A-AUDIT B1: a map or the haze counts only for a world on screen, and not under deep time", () => {
    const f = frame({});
    const onScreenIds = new Set(honestyItems(f, "real").map((i) => i.id));
    const off = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"].find((id) => !onScreenIds.has(id));
    const turned = { ...f, look: { x: -f.look.x, y: -f.look.y, z: -f.look.z }, fovDeg: 1 };
    const maps = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"].map((id) => ({ id, tag: "illustration" as const, why: "surfaceArtist" }));
    expect(honestyItems({ ...turned, surfaces: maps, earthHaze: true }, "real").filter((i) => i.why === "surfaceArtist" || i.why === "airHaze")).toEqual([]);
    if (off) expect(honestyItems({ ...f, surfaces: [{ id: off, tag: "illustration", why: "surfaceArtist" }] }, "real").some((i) => i.why === "surfaceArtist")).toBe(false);
    const deep = honestyItems({ ...f, surfaces: maps, earthHaze: true, deepYears: 1e6 }, "real");
    expect(deep.some((i) => i.why === "surfaceArtist" || i.why === "airHaze")).toBe(false);
    if (onScreenIds.has("Earth")) expect(honestyItems({ ...f, earthHaze: true }, "real")).toContainEqual({ id: "Earth", tag: "illustration", why: "airHaze" });
  });
  it("V2-DESIGN D11: a brightness continued past its formula's range adds one Model item for a world on screen, none off screen, and nothing when absent", () => {
    const f = frame({});
    const onScreen = [...new Set(honestyItems(f, "real").map((i) => i.id))].filter((id) => ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"].includes(id));
    expect(onScreen.length).toBeGreaterThan(0);
    const id = onScreen[0]!;
    const items = honestyItems({ ...f, brightnessExtrapolated: [id] }, "real");
    expect(items.filter((i) => i.why === "brightnessExtrapolated")).toEqual([{ id, tag: "model", why: "brightnessExtrapolated" }]);
    expect(honestyItems(f, "real").some((i) => i.why === "brightnessExtrapolated")).toBe(false);
    const turned = { ...f, look: { x: -f.look.x, y: -f.look.y, z: -f.look.z }, fovDeg: 1 };
    expect(honestyItems({ ...turned, brightnessExtrapolated: [id] }, "real").some((i) => i.why === "brightnessExtrapolated")).toBe(false);
  });
  it("V1: close to the Earth, its map and haze are listed once each", () => {
    const o = orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0.3, elevation: 0.2 });
    const p = observerPose(o, W, jd, 0);
    const near = frame({ eye: p.position, look: p.aim, up: p.up, anchorDistanceM: 3e7, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 } });
    const items = honestyItems({ ...near, surfaces: [{ id: "Earth", tag: "real", why: "surfaceComposite" }], earthHaze: true }, "real");
    expect(items.filter((i) => i.id === "Earth" && i.why === "surfaceComposite")).toHaveLength(1);
    expect(items).toContainEqual({ id: "Earth", tag: "illustration", why: "airHaze" });
  });
  it("only what is on screen counts: an enlarged planet behind you does not", () => {
    const f = frame({ factors: { planetFactor: 15, sunFactor: 3.75, earthMoonWeight: 0 } });
    const turned = { ...f, look: { x: -f.look.x, y: -f.look.y, z: -f.look.z }, fovDeg: 1 };
    const items = honestyItems(turned, "real");
    expect(items.length).toBeLessThan(honestyItems(f, "real").length);
    for (const i of items) expect(i.id).not.toBe("");
    expect(MIN_ALPHA).toBeGreaterThan(0);
  });
});

describe("S2: the body you orbit is named out to its default distance (audit U1-AUDIT)", () => {
  const DATES = [2451545.0, 2460000.5, 2461383.5, 2461650.25, 2462000.75];
  const FOCI = ["Mercury", "Venus", "Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"] as const;

  it("the opening view (the Earth at 1.6 million km) says it is from the Earth, on every date", () => {
    for (const d of DATES) {
      const w = whereAmI(orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 }), W, d, 0);
      expect(w, `jd ${d}`).toMatchObject({ key: "hud.where.from", world: "Earth" });
      expect(w.distanceM).toBeCloseTo(1.6e9, -1);
    }
  });

  it("each body, at its own default distance, is the one named", async () => {
    const { DEFAULT_DISTANCE } = await import("./bodies.ts");
    for (const id of FOCI)
      for (const d of DATES) {
        const w = whereAmI(orbitAt(id, { distanceMeters: DEFAULT_DISTANCE[id], azimuth: -1.2, elevation: 0.35 }), W, d, 0);
        expect(w.world, `${id} at jd ${d}`).toBe(id);
      }
  });
});

