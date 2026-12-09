/**
 * JOURNEYS 2.2–2.3 and 2.8: `menuFor(target, mode, controller)` is pure and table-driven. U1 builds the first
 * three actions: Fly to (Fly here for a point), Orbit, and Look from here on the Earth. The rest arrive in U2.
 */
import { describe, expect, it } from "vitest";
import { vec3 } from "@khu/frames";
import en from "../ui/locales/en.json";
import he from "../ui/locales/he.json";
import { ACTIONS, applyAction, menuFor, type MenuTarget } from "./menu.ts";
import { orbitAt, observerPose, standAt, type Observer } from "./observer.ts";
import { observerWorld as W } from "./world.ts";

const body = (id: string): MenuTarget => ({ kind: "body", id });
const point: MenuTarget = { kind: "point", direction: vec3(0, 1, 0), distanceM: 1e9 };
type Row = [MenuTarget, string];
const show = (t: MenuTarget, mode: "explore" | "calculator" = "explore", ctl: "orbit" | "stand" = "orbit") =>
  menuFor(t, mode, ctl)
    .map((a) => (a.state === "offered" ? a.id : `${a.id}?${a.reason}`))
    .join(" ");

describe("menuFor (JOURNEYS 2.3)", () => {
  // U2 rows (owner decision U2-A9, 8 December 2026): Land here and Float at the cloud tops arrive in U2 item 3,
  // Ride along, Measure, Trail and Card in item 9.
  const rows: Row[] = [
    [body("Earth"), "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    [body("Mercury"), "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    [body("Venus"), "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    [body("Moon"), "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    [body("Mars"), "flyTo orbit lookFrom landHere rideAlong measure trail card months"],
    [body("Jupiter"), "flyTo orbit floatClouds landHere?menu.why.noGround rideAlong measure trail card months"],
    [body("Saturn"), "flyTo orbit floatClouds landHere?menu.why.noGround rideAlong measure trail card months"],
    [body("Uranus"), "flyTo orbit floatClouds landHere?menu.why.noGround rideAlong measure trail card months"],
    [body("Neptune"), "flyTo orbit floatClouds landHere?menu.why.noGround rideAlong measure trail card months"],
    [body("Sun"), "flyTo orbit lookFrom?menu.why.sunNoGround landHere?menu.why.sunNoGround measure trail card"],
    [point, "flyHere measure"],
    [body("Ceres"), "flyTo orbit rideAlong measure trail card"],
    [body("Voyager1"), "flyTo orbit rideAlong measure trail card"],
  ];
  for (const [t, want] of rows) {
    it(`${t.kind === "body" ? t.id : "a point in empty space"}: ${want}`, () => expect(show(t)).toBe(want));
  }

  it("in Stand, Look from here leads; in Orbit, Fly to leads (JOURNEYS 2.4)", () => {
    expect(show(body("Earth"), "explore", "stand")).toBe("lookFrom flyTo orbit landHere rideAlong measure trail card months");
    expect(show(body("Earth"), "explore", "orbit")).toBe("flyTo orbit lookFrom landHere rideAlong measure trail card months");
  });

  it("the Calculator offers the same actions: time is locked, place is free (JOURNEYS 2.7)", () => {
    for (const [t] of rows) expect(show(t, "calculator")).toBe(show(t, "explore"));
  });

  it("every action and every reason has a name in Hebrew and English (JOURNEYS 2.8)", () => {
    const get = (o: object, key: string) => key.split(".").reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], o);
    const keys = new Set<string>(ACTIONS.map((a) => `menu.action.${a}`));
    for (const [t] of rows) for (const a of menuFor(t, "explore", "orbit")) if (a.reason) keys.add(a.reason);
    for (const k of ["menu.kind.star", "menu.kind.planet", "menu.kind.moon", "menu.kind.point", "menu.close", "menu.title"]) keys.add(k);
    for (const k of keys) {
      expect(typeof get(en, k), `en ${k}`).toBe("string");
      expect(typeof get(he, k), `he ${k}`).toBe("string");
    }
  });
});

describe("what the actions do (JOURNEYS 2.2)", () => {
  const jd = 2461383.5;
  const here: Observer = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });
  const settled = (o: Observer) => (o.controller.kind === "flight" ? o.controller.to : o);

  it("Fly to: a flight to the body's good viewing distance, ending in Orbit", () => {
    const o = settled(applyAction("flyTo", body("Mars"), here, W, jd, 0, false));
    expect(o.anchor).toMatchObject({ kind: "body", id: "Mars" });
    expect(o.controller.kind).toBe("orbit");
  });

  it("Orbit: the thing becomes the anchor and the eye does not move", () => {
    const o = settled(applyAction("orbit", body("Moon"), here, W, jd, 0, false));
    expect(o.anchor).toMatchObject({ kind: "body", id: "Moon" });
    const a = observerPose(here, W, jd, 0).position;
    const b = observerPose(o, W, jd, 0).position;
    const gapKm = Math.hypot(...(["x", "y", "z"] as const).map((k) => W.tree.relative(a, b, jd, "EARTH")[k]));
    expect(gapKm).toBeLessThan(1e-3);
  });

  it("Look from here on the Earth: Stand at the place tapped", () => {
    const o = settled(applyAction("lookFrom", { kind: "body", id: "Earth", surface: { latDeg: 40.7, lonDeg: -74 } }, here, W, jd, 0, false));
    expect(o).toMatchObject(standAt("Earth", 40.7, -74));
  });

  it("Fly here: to the point, looking along the tap", () => {
    const o = settled(applyAction("flyHere", { kind: "point", direction: vec3(0, 1, 0), distanceM: 1e9 }, here, W, jd, 0, false));
    expect(o.anchor.kind).toBe("point");
    expect(o.controller).toMatchObject({ kind: "orbit", distanceMeters: 0 });
    const f = observerPose(o, W, jd, 0).forward;
    expect(f.x).toBeCloseTo(0, 12);
    expect(f.y).toBeCloseTo(1, 12);
    expect(f.z).toBeCloseTo(0, 12);
  });

  it("at zero distance, a drag turns the view instead of doing nothing", async () => {
    const { stepObserver } = await import("./observer.ts");
    const o = settled(applyAction("flyHere", point, here, W, jd, 0, false));
    const turned = stepObserver(o, { kind: "drag", dx: 100, dy: 0 }, W);
    expect(observerPose(turned, W, jd, 0).forward).not.toEqual(observerPose(o, W, jd, 0).forward);
  });
});
