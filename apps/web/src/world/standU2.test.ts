/**
 * U2 item 3 in the app: standing on every world with a rotation model (ARCHITECTURE 4.6, JOURNEYS 2.3 and 4.1).
 * Site frames under the body's own frame, Stand there, Land here, Float at the cloud tops, the sunrise line,
 * links, picking a spot on a globe, and the honesty of what you stand on.
 */
import { describe, expect, it } from "vitest";
import { dot, length, normalize, quatRotate, sub, vec3 } from "@khu/frames";
import { BODY_TABLE, JERUSALEM, orientation, realFrameTree, surfaceLatLon, sunBodyFixed } from "@khu/ephemeris";
import { FrameManager, UNHELD_TTL_MS, siteFrameId } from "./frames.ts";
import { applyAction, menuFor, type MenuTarget } from "./menu.ts";
import { DEFAULT_LOOK, EYE_HEIGHT_M, linkFields, observerFromView, observerPose, orbitAt, settle, standAt, type Observer } from "./observer.ts";
import { bodyCandidates, worldSurface, type Shown } from "./pick.ts";
import { honestyItems } from "./hud.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";
import { parseView, serializeView, type View } from "../url.ts";

const JD = 2461287.5; // 12 September 2026
const D: View = { mode: "explore", jd: JD, focus: "Earth", distanceMeters: 1.6e9, lang: "en" };
const DEG = Math.PI / 180;
const ONE = { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 };
const settled = (o: Observer) => settle(o, 1e12);

/** The eye's place relative to a body's centre, in metres (ecliptic axes). */
const fromCentre = (o: Observer, id: string, jd = JD) => {
  const pose = observerPose(o, W, jd, 0);
  return vec3(...(["x", "y", "z"] as const).map((k) => tree.relative(positionsAt(jd).bodies.get(id as "Mars")!, pose.position, jd, "EARTH")[k] * 1000) as [number, number, number]);
};

describe("site frames on other worlds (ARCHITECTURE 4.6, 4.7)", () => {
  it("are named like the Earth's, and a sunrise line has its own name", () => {
    expect(siteFrameId("Mars", 18.4, 77.5)).toBe("SITE:Mars:18.4,77.5");
    expect(siteFrameId("Mars", 18.4, 77.5, "sunrise")).toBe("SITE:Mars:18.4,sunrise");
  });

  it("hang from the body's own frame, which is attached with them", () => {
    const t = realFrameTree(JERUSALEM);
    const m = new FrameManager(t);
    const mars = m.site("Mars", 18.4, 77.5, 0);
    expect(t.path(mars.id)).toContain("BODY:Mars");
    expect(t.isHeld(mars.id)).toBe(true);
    const titan = m.site("Titan", 10, 20, 0);
    expect(t.path(titan.id)).toEqual(expect.arrayContaining(["BODY:Titan", "BODY:Saturn"]));
  });

  it("are refused where nothing can be stood on", () => {
    const m = new FrameManager(realFrameTree(JERUSALEM));
    for (const id of ["Sun", "Ceres", "Halley", "Voyager1"]) expect(() => m.site(id, 0, 0, 0), id).toThrow();
  });

  it("are swept when nobody holds them, and then the body's frame they made", () => {
    const t = realFrameTree(JERUSALEM);
    const m = new FrameManager(t);
    const s = m.site("Mercury", 5, 5, 0);
    s.release();
    m.sweep(UNHELD_TTL_MS + 1);
    m.sweep(UNHELD_TTL_MS + 2);
    expect(t.has(s.id)).toBe(false);
    expect(t.has("BODY:Mercury")).toBe(false);
  });
});

describe("Stand on another world (JOURNEYS 4.1)", () => {
  it("puts the eye 1.7 m above the sphere of the body's mean radius", () => {
    for (const id of ["Mars", "Moon", "Titan", "Pluto", "Jupiter"]) {
      const o = standAt(id, 18.4, 77.5);
      const r = length(fromCentre(o, id));
      expect(Math.abs(r - (BODY_TABLE[id as "Mars"].radiusKm * 1000 + EYE_HEIGHT_M)), id).toBeLessThan(0.01);
    }
  });

  it("the view's up is the site's zenith: the horizon is level", () => {
    const o = standAt("Mars", -4.6, 137.4, { lookAzDeg: 90, lookAltDeg: 0 });
    const pose = observerPose(o, W, JD, 0);
    const zenith = normalize(fromCentre(o, "Mars"));
    expect(dot(pose.forward, zenith)).toBeCloseTo(0, 9);
    expect(dot(pose.up, zenith)).toBeCloseTo(1, 9);
  });

  it("on the sunrise line the Sun stays on the horizon while the clock runs", () => {
    const o = standAt("Mars", 18.4, 77.5, DEFAULT_LOOK, 45, "sunrise");
    expect(o.anchor).toMatchObject({ kind: "site", body: "Mars", latDeg: 18.4, follow: "sunrise" });
    for (const jd of [JD, JD + 0.3, JD + 5]) {
      const up = normalize(fromCentre(o, "Mars", jd));
      const sun = quatRotate(orientation("Mars", jd), sunBodyFixed("Mars", jd));
      expect(Math.abs(Math.asin(dot(up, sun)) / DEG), String(jd)).toBeLessThan(0.05);
    }
  });
});

describe("links to a place on another world (ARCHITECTURE 6.5)", () => {
  it("Stand on Mars opens Stand on Mars", () => {
    const o = observerFromView(parseView("?focus=Mars&v=2&ctl=stand&site=18.4,77.5&look=90,5", D), false);
    expect(o.anchor).toEqual({ kind: "site", body: "Mars", latDeg: 18.4, lonDeg: 77.5 });
    expect(o.controller).toEqual({ kind: "stand", lookAzDeg: 90, lookAltDeg: 5 });
  });

  it("Stand on Titan writes its body and comes back the same", () => {
    const o = standAt("Titan", 10, -20, { lookAzDeg: 45, lookAltDeg: 3 });
    const fields = linkFields(o);
    expect(fields).toMatchObject({ v: 2, ctl: "stand", body: "Titan", site: { lat: 10, lon: -20 } });
    const back = observerFromView(parseView(`?${serializeView({ ...D, focus: "Earth", ...fields })}`, D), false);
    expect(back.anchor).toEqual(o.anchor);
  });

  it("Stand on a world with nothing to stand on opens Orbit there", () => {
    const o = observerFromView(parseView("?focus=Ceres&v=2&ctl=stand&site=0,0", D), false);
    expect(o.controller.kind).toBe("orbit");
    expect(o.anchor).toMatchObject({ kind: "body", id: "Ceres" });
  });
});

describe("the tap menu on other worlds (JOURNEYS 2.3)", () => {
  const body = (id: string): MenuTarget => ({ kind: "body", id });
  const show = (t: MenuTarget, ctl: "orbit" | "stand" = "orbit") =>
    menuFor(t, "explore", ctl)
      .map((a) => (a.state === "offered" ? a.id : `${a.id}?${a.reason}`))
      .join(" ");
  const rows: [string, string][] = [
    ["Earth", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Mercury", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Moon", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Mars", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Pluto", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Titan", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Phobos", "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    ["Jupiter", "flyTo orbit floatClouds landHere?menu.why.noGround rideAlong measure trail card months"],
    ["Neptune", "flyTo orbit floatClouds landHere?menu.why.noGround rideAlong measure trail card months"],
    ["Sun", "flyTo orbit lookFrom?menu.why.sunNoGround landHere?menu.why.sunNoGround measure trail card"],
    ["Ceres", "flyTo orbit rideAlong measure trail card"],
    ["Halley", "flyTo orbit rideAlong measure trail card"],
    ["Voyager1", "flyTo orbit rideAlong measure trail card"],
  ];
  for (const [id, want] of rows) it(`${id}: ${want}`, () => expect(show(body(id))).toBe(want));

  it("in Stand, Look from here leads", () => {
    expect(show(body("Mars"), "stand")).toBe("lookFrom flyTo orbit landHere rideAlong measure trail card months");
  });

  const here = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });

  it("Land here stands at the spot tapped", () => {
    const o = settled(applyAction("landHere", { kind: "body", id: "Mars", surface: { latDeg: -4.6, lonDeg: 137.4 } }, here, W, JD, 0, false));
    expect(o.anchor).toEqual({ kind: "site", body: "Mars", latDeg: -4.6, lonDeg: 137.4 });
    expect(o.controller.kind).toBe("stand");
  });

  it("Float at the cloud tops stands on the giant's radius", () => {
    const o = settled(applyAction("floatClouds", { kind: "body", id: "Jupiter", surface: { latDeg: 0, lonDeg: 10 } }, here, W, JD, 0, false));
    expect(o.anchor).toEqual({ kind: "site", body: "Jupiter", latDeg: 0, lonDeg: 10 });
  });

  it("Look from here, with no spot tapped, stands where the world faces you", () => {
    const o = settled(applyAction("lookFrom", { kind: "body", id: "Mars" }, here, W, JD, 0, false));
    expect(o.anchor).toMatchObject({ kind: "site", body: "Mars" });
    const eye = observerPose(here, W, JD, 0).position;
    const toEye = normalize(tree.relative(positionsAt(JD).bodies.get("Mars")!, eye, JD, "EARTH"));
    expect(dot(normalize(fromCentre(o, "Mars")), toEye)).toBeGreaterThan(0.9999);
  });
});

describe("picking a spot on a globe (ARCHITECTURE 4.9 step 5)", () => {
  it("a ray through the centre of a world meets it where it faces the eye", () => {
    const centre = vec3(4e9, 1e9, 0); // metres from the eye, ecliptic
    const r = BODY_TABLE.Mars.radiusKm * 1000;
    const s = worldSurface("Mars", normalize(centre), centre, r, JD);
    const want = surfaceLatLon("Mars", sub(vec3(0, 0, 0), centre), JD);
    expect(s!.latDeg).toBeCloseTo(want.latDeg, 6);
    expect(s!.lonDeg).toBeCloseTo(want.lonDeg, 6);
  });

  it("a ray that misses gives null", () => {
    expect(worldSurface("Mars", vec3(0, 0, 1), vec3(4e9, 0, 0), 3.4e6, JD)).toBeNull();
  });

  it("standing on Mars, Mars is the ground, not something to tap", () => {
    const o = standAt("Mars", 18.4, 77.5);
    const eye = observerPose(o, W, JD, 0).position;
    const ids = bodyCandidates(eye, JD, ONE, "Mars").map((c) => c.id);
    expect(ids).not.toContain("Mars");
    expect(ids).toContain("Sun");
  });
});

describe("what you stand on, in the honesty tag (ARCHITECTURE 6.6)", () => {
  const shownFrom = (o: Observer): Shown => {
    const pose = observerPose(o, W, JD, 0);
    const body = o.anchor.kind === "site" ? o.anchor.body : null;
    return { eye: pose.position, look: pose.aim, up: pose.up, fovDeg: 45, width: 1280, height: 800, jd: JD, factors: ONE, standingOnEarth: false, standingOn: body, anchorDistanceM: EYE_HEIGHT_M };
  };

  it("a moon that keeps one face to its planet by assumption is a Model", () => {
    expect(honestyItems(shownFrom(standAt("Titan", 0, 0)), "real")).toContainEqual({ id: "ground", tag: "model", why: "tidalTurn" });
  });

  it("the cloud tops of a giant are an Illustration", () => {
    expect(honestyItems(shownFrom(standAt("Jupiter", 0, 0)), "real")).toContainEqual({ id: "ground", tag: "illustration", why: "cloudTops" });
  });

  it("the ground of another world is a plain sphere: an Illustration", () => {
    expect(honestyItems(shownFrom(standAt("Mars", 0, 0)), "real")).toContainEqual({ id: "ground", tag: "illustration", why: "plainGround" });
  });

  it("standing there, the world itself is not listed as a body in the sky", () => {
    expect(honestyItems(shownFrom(standAt("Mars", 0, 0)), "real").map((i) => i.id)).not.toContain("Mars");
  });

});

describe("U2-A7: the moons of other planets are drawn only near their planet", () => {
  it("from near the Earth no moon of Saturn is drawn, even when its offset on screen is large", async () => {
    const { solarPlacements, MOON_REACH_RADII } = await import("./solar.ts");
    const jd1178 = 2151337.15; // 28 April 1178
    const eye = observerPose(orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 }), W, jd1178, 0).position;
    const placed = solarPlacements(eye, jd1178, { planetFactor: 30, sunFactor: 1, earthMoonWeight: 0, pixelsPerRadian: 960 });
    for (const id of ["Phoebe", "Titan", "Iapetus", "Io", "Triton"]) expect(placed.find((p) => p.id === id)!.alpha, id).toBe(0);
    expect(MOON_REACH_RADII).toBe(1000);
  });

  it("Pluto's tag is the ephemeris's, not a two-body orbit's", () => {
    const o = orbitAt("Pluto", { distanceMeters: 1e7, azimuth: 0, elevation: 0 });
    const pose = observerPose(o, W, JD, 0);
    const s: Shown = { eye: pose.position, look: pose.aim, up: null, fovDeg: 45, width: 1280, height: 800, jd: JD, factors: ONE, standingOnEarth: false, anchorDistanceM: 1e7 };
    expect(honestyItems(s, "real").find((i) => i.id === "Pluto")?.why).toBe("ephemeris");
  });
});
