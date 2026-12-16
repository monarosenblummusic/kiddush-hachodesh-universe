/**
 * The tap menu (JOURNEYS 2): what it offers for what was tapped, and what each action does. Pure.
 * U1 built Fly to (Fly here for a point), Orbit, and Look from here on the Earth. U2 item 3 adds Look from here and
 * Land here on every world with ground, and "Float at the cloud tops" on the four giants; item 6 adds the rest.
 */
import { AU_M, PC_M, length, scale, type Position, type Vec3 } from "@khu/frames";
import { cameraOffset, clampDistance } from "./camera.ts";
import { DEFAULT_DISTANCE, minDistance } from "./bodies.ts";
import { DEFAULT_LOOK, atHome, flyToBody, observerPose, orbitAt, orientationOf, standAt, startFlight, type Observer, type ObserverWorld, type OrbitController } from "./observer.ts";
import { groundKind, isBodyId, rotationSource, surfaceLatLon, type BodyId } from "@khu/ephemeris";
import type { Mode } from "../url.ts";
import { takeMeHome } from "./thread.ts";
import { rideAngles } from "./instruments.ts";
import { hasCalendar } from "./calendarHere.ts";
import { starRadius } from "@khu/sky";
import type { StarRef } from "./starSky.ts";
import { exoHostOf } from "../data/exoplanets.ts";
import { galaxyFile } from "../data/galaxies.ts";
import type { GalaxyFile } from "@khu/catalog";
import { asteroidPlace } from "./asteroids.ts";
import { cometHelio, cometRow, type CometId } from "@khu/ephemeris";
import { drawnPositionsAt } from "./world.ts";

/** Where a comet is at `jd`, in SOLAR (the drawn Sun's place plus its heliocentric place). */
export function cometPlace(id: CometId, jd: number): Position {
  const p = cometHelio(cometRow(id)!, jd);
  const sun = drawnPositionsAt(jd).bodies.get("Sun")!;
  return { frame: sun.frame, x: sun.x + p.x, y: sun.y + p.y, z: sun.z + p.z };
}

/**
 * U5 audit B1: Fly to an asteroid or comet stops this far short of it, 3 million km. The widest named one, Eris
 * (2,326 km), then spans under a thousandth of a radian, about a pixel; Pallas (513 km) a fifth of that. They are drawn
 * as points, so a nearer stop would show a dot where the body would fill the view.
 */
export const SMALL_BODY_STOP_M = 3e9;

export const ACTIONS = ["flyTo", "flyHere", "orbit", "lookFrom", "floatClouds", "landHere", "takeHome", "homeTime", "rideAlong", "measure", "trail", "card", "months"] as const;
export type ActionId = (typeof ACTIONS)[number];

export type MenuTarget =
  | { kind: "body"; id: string; surface?: { latDeg: number; lonDeg: number } }
  | { kind: "point"; direction: Vec3; distanceM: number }
  /** The gold Thread home (JOURNEYS 3.3): its own two actions. */
  | { kind: "thread" }
  /** U3: a star of the tiles, or the Sun seen as a star from outside its system. */
  | { kind: "star"; ref: StarRef }
  /** U4: a galaxy of the catalogue file, by its row. */
  | { kind: "galaxy"; index: number }
  /** U5: a named asteroid of the asteroid file, by its row. */
  | { kind: "asteroid"; index: number }
  /** U5: a comet of the comet table (Halley is tapped as a body). */
  | { kind: "comet"; id: CometId };
export type MenuItem = { id: ActionId; state: "offered"; reason?: undefined } | { id: ActionId; state: "greyed"; reason: string };

/** The ordered actions for a target (JOURNEYS 2.3, 2.4, 2.7). */
export function menuFor(t: MenuTarget, mode: Mode, controller: "orbit" | "stand" | "fly" | "flight"): MenuItem[] {
  // The Calculator: time is locked, place is free. None of U1's actions runs the clock, so nothing changes.
  void mode;
  if (t.kind === "thread") return [{ id: "takeHome", state: "offered" }, { id: "homeTime", state: "offered" }];
  // A star (U3): fly there, and its card (JOURNEYS "Star card").
  if (t.kind === "star" || t.kind === "galaxy" || t.kind === "asteroid" || t.kind === "comet") return [{ id: "flyTo", state: "offered" }, { id: "card", state: "offered" }];
  // A point: Fly here, and Measure from here (JOURNEYS 2.5; U2-A16, approved on Fable's recommendation).
  if (t.kind === "point") return [{ id: "flyHere", state: "offered" }, { id: "measure", state: "offered" }];
  const items: MenuItem[] = [
    { id: "flyTo", state: "offered" },
    { id: "orbit", state: "offered" },
  ];
  const ground = isBodyId(t.id) ? groundKind(t.id) : null;
  if (t.id === "Sun") {
    items.push({ id: "lookFrom", state: "greyed", reason: "menu.why.sunNoGround" }, { id: "landHere", state: "greyed", reason: "menu.why.sunNoGround" });
  } else if (ground === "ground") {
    items.push({ id: "lookFrom", state: "offered" }, { id: "landHere", state: "offered" });
  } else if (ground === "cloudTops") {
    items.push({ id: "floatClouds", state: "offered" }, { id: "landHere", state: "greyed", reason: "menu.why.noGround" });
  }
  // A small body or a spacecraft, and a world nothing models the turning of: neither (JOURNEYS 2.3).
  // Then the instruments (U2 item 9): everything that moves can be ridden; the Sun cannot.
  if (t.id !== "Sun") items.push({ id: "rideAlong", state: "offered" });
  items.push({ id: "measure", state: "offered" }, { id: "trail", state: "offered" }, { id: "card", state: "offered" });
  // A calendar anywhere (JOURNEYS 5): every world with ground or cloud tops.
  if (hasCalendar(t.id)) items.push({ id: "months", state: "offered" });
  if (controller === "stand") {
    const i = items.findIndex((a) => a.id === "lookFrom" || a.id === "floatClouds");
    if (i > 0) items.unshift(...items.splice(i, 1));
  }
  return items;
}

/** What an action does to the observer: a flight from where you are (ARCHITECTURE 4.4). */
export function applyAction(a: ActionId, t: MenuTarget, current: Observer, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean): Observer {
  const eye = observerPose(current, w, jd, nowMs).position;
  const kmM = w.tree.get("EARTH").unitMeters;
  // The Thread: Take me home flies; What time is it at home? only shows (the menu draws its two lines).
  if (t.kind === "thread") return a === "takeHome" ? takeMeHome(current, w, jd, nowMs, reduceMotion) : current;
  if (t.kind === "star") return flyToStar(t.ref, current, w, jd, nowMs, reduceMotion);
  if (t.kind === "galaxy") return flyToGalaxy(t.index, current, w, jd, nowMs, reduceMotion);
  // U5: an asteroid moves; Fly to takes the eye to where it is now, as Fly here does for a point.
  if (t.kind === "asteroid" || t.kind === "comet") {
    const at = t.kind === "asteroid" ? asteroidPlace(t.index, jd) : cometPlace(t.id, jd);
    if (!at) return current;
    const rel = scale(w.tree.relative(eye, at, jd, "EARTH"), kmM);
    const d = length(rel);
    // Stop short of it where a dot is honest (U5 audit B1): no asteroid or comet is wider than a pixel from there.
    return applyAction("flyHere", { kind: "point", direction: scale(rel, 1 / d), distanceM: Math.max(0, d - SMALL_BODY_STOP_M) }, current, w, jd, nowMs, reduceMotion);
  }
  if (t.kind === "point") {
    // Fly here: to the point, then Orbit at zero distance, looking along the tap.
    const p = w.tree.vectorToFrame(scale(t.direction, t.distanceM / kmM), "EARTH", eye.frame, jd);
    const d = t.direction;
    const target: Observer = {
      // Stored in its home frame (ARCHITECTURE 4.4), never in the frame the eye happens to be in: a site frame
      // turns with the Earth, and nothing holds it once the eye has left (audit B1).
      anchor: { kind: "point", position: atHome({ frame: eye.frame, x: eye.x + p.x, y: eye.y + p.y, z: eye.z + p.z }, w, jd) },
      offsetM: { x: 0, y: 0, z: 0 },
      orientation: orientationOf(d, { x: 0, y: 0, z: 1 }),
      fovDeg: current.fovDeg,
      lightTime: current.lightTime,
      controller: { kind: "orbit", distanceMeters: 0, azimuth: Math.atan2(-d.y, -d.x), elevation: Math.asin(Math.max(-1, Math.min(1, -d.z))) },
    };
    return startFlight(current, target, w, jd, nowMs, reduceMotion);
  }
  const id = t.id as BodyId;
  switch (a) {
    case "flyTo":
    case "flyHere":
      return flyToBody(current, id, w, jd, nowMs, reduceMotion);
    case "orbit": {
      // The thing becomes the anchor; the eye stays where it is and turns to it.
      const off = scale(w.tree.relative(w.bodyAt(id, jd), eye, jd, "EARTH"), kmM);
      const d = length(off);
      const target = orbitAt(id, { distanceMeters: clampDistance(d, minDistance(id)), azimuth: Math.atan2(off.y, off.x), elevation: Math.asin(off.z / d) }, current.fovDeg);
      return startFlight(current, target, w, jd, nowMs, reduceMotion);
    }
    case "lookFrom":
    case "floatClouds":
    case "landHere": {
      if (!isBodyId(id) || groundKind(id) === null || rotationSource(id) === null) return current;
      // The spot tapped; with none, the point of the world that faces the eye.
      const facing = () => surfaceLatLon(id, w.tree.relative(w.bodyAt(id, jd), eye, jd, "EARTH"), jd);
      const at = t.surface ?? facing();
      return startFlight(current, standAt(id, at.latDeg, at.lonDeg, DEFAULT_LOOK, current.fovDeg), w, jd, nowMs, reduceMotion);
    }
    case "rideAlong": {
      if (!isBodyId(id)) return current;
      const target = orbitAt(id, { distanceMeters: clampDistance(DEFAULT_DISTANCE[id], minDistance(id)), ...rideAngles(id, jd) }, current.fovDeg);
      return startFlight(current, { ...target, lightTime: current.lightTime, controller: { ...(target.controller as OrbitController), ride: true } }, w, jd, nowMs, reduceMotion);
    }
    case "takeHome":
    case "homeTime":
    case "measure":
    case "trail":
    case "card":
    case "months":
      return current; // the Thread's own actions, above; the instruments draw and show, and move nothing
  }
}

/** How far from a star "Fly to" stops: 200 of its radii (the Sun would be about 0.5° wide), at least 0.05 AU. */
export const STAR_STOP_RADII = 200;
/** A star with known planets: stop this many of its largest orbits out, so the whole system is in view. */
export const STAR_STOP_ORBITS = 3;

/** Where Fly to a star stops, metres from it: 200 radii (at least 0.05 AU), or 3 of its largest orbits if farther. */
export function starStopDistanceM(s: { absMag: number; bv: number }, planets: readonly { a: number | null }[] | null): number {
  const bare = Math.max(STAR_STOP_RADII * starRadius(s.absMag, s.bv) * R_SUN_M, 0.05 * AU_M);
  const a = Math.max(0, ...(planets ?? []).map((p) => p.a ?? 0));
  return Math.max(bare, STAR_STOP_ORBITS * a * AU_M);
}
const R_SUN_M = 695_700_000;

/** Fly to a star (U3): to its `SYS` frame, then Orbit it, looking at it from the side you came from. */
export function flyToStar(s: StarRef, current: Observer, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean): Observer {
  if (s.source === "sun") return flyToBody(current, "Sun", w, jd, nowMs, reduceMotion);
  if (!w.starFrame) return current;
  const frame = w.starFrame(s);
  const eye = observerPose(current, w, jd, nowMs).position;
  const at = w.tree.toFrame(eye, frame, jd);
  const back = length(at) > 0 ? scale(at, 1 / length(at)) : { x: 1, y: 0, z: 0 };
  const distanceMeters = starStopDistanceM(s, exoHostOf(s)?.planets ?? null);
  const orbit = { distanceMeters, azimuth: Math.atan2(back.y, back.x), elevation: Math.asin(Math.max(-1, Math.min(1, back.z))) };
  const offsetM = cameraOffset(orbit);
  const target: Observer = {
    anchor: { kind: "point", position: { frame, x: 0, y: 0, z: 0 } },
    offsetM,
    orientation: orientationOf(scale(offsetM, -1), { x: 0, y: 0, z: 1 }),
    fovDeg: current.fovDeg,
    lightTime: current.lightTime,
    controller: { kind: "orbit", ...orbit },
  };
  return startFlight(current, target, w, jd, nowMs, reduceMotion);
}

/** Fly to a galaxy stops this far from it, metres (100 kpc: a large galaxy is about 30 kpc across). */
export const GALAXY_STOP_M = 1e5 * PC_M;

/**
 * Fly to a galaxy (U4): to Orbit about its place in COSMOS, GALAXY_STOP_M out on the side you come from. The place is
 * the catalogue's, from the Sun; a galaxy placed by its redshift is placed by a Model (its card says so).
 */
export function flyToGalaxy(index: number, current: Observer, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean, f: GalaxyFile | null = galaxyFile()): Observer {
  if (!f) return current;
  const mpc = [f.pos[index * 3]!, f.pos[index * 3 + 1]!, f.pos[index * 3 + 2]!];
  const at = w.tree.toFrame({ frame: "LOCAL", x: mpc[0]! * 1e6, y: mpc[1]! * 1e6, z: mpc[2]! * 1e6 }, "COSMOS", jd);
  const position = { frame: "COSMOS", x: at.x, y: at.y, z: at.z };
  const eye = w.tree.toFrame(observerPose(current, w, jd, nowMs).position, "COSMOS", jd);
  const back = { x: eye.x - at.x, y: eye.y - at.y, z: eye.z - at.z };
  const n = length(back) || 1;
  const orbit = { distanceMeters: GALAXY_STOP_M, azimuth: Math.atan2(back.y, back.x), elevation: Math.asin(Math.max(-1, Math.min(1, back.z / n))) };
  const offsetM = cameraOffset(orbit);
  const target: Observer = {
    anchor: { kind: "point", position },
    offsetM,
    orientation: orientationOf(scale(offsetM, -1), { x: 0, y: 0, z: 1 }),
    fovDeg: current.fovDeg,
    lightTime: current.lightTime,
    controller: { kind: "orbit", ...orbit },
  };
  return startFlight(current, target, w, jd, nowMs, reduceMotion);
}
