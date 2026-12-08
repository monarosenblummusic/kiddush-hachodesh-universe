/**
 * The world: clock, the Observer and per-frame position cache (ARCHITECTURE 6.1).
 * Plain mutable objects read inside the render loop, outside React.
 */
import { length, type Position, type Quaternion } from "@khu/frames";
import {
  JERUSALEM,
  bodyPosition,
  earthOrientation,
  moonGeocentric,
  observerPosition,
  realFrameTree,
  type Body,
} from "@khu/ephemeris";
import { bindClock, createClock, type Clock } from "./clock.ts";
import { FrameManager } from "./frames.ts";
import { orbitAt, type Observer, type ObserverWorld } from "./observer.ts";
import type { FocusId } from "../url.ts";

export const tree = realFrameTree(JERUSALEM);

export const frameManager = new FrameManager(tree);

export const world = {
  clock: createClock(2451545) as Clock,
  /** The Observer (ARCHITECTURE 4.4): where the eye is, and how it moves. */
  observer: orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 }) as Observer,
  invalidate: () => {},
};

// Only the gate in clock.ts assigns world.clock from here on (ARCHITECTURE 3.1).
bindClock(world);

/* ---------- positions, cached per jd ---------- */

type Cache = { jd: number; bodies: Map<Body, Position>; earthQ: Quaternion; jerusalem: Position };
let cache: Cache | null = null;

export function positionsAt(jd: number): Cache {
  if (cache && cache.jd === jd) return cache;
  const bodies = new Map<Body, Position>();
  for (const b of ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"] as const) {
    bodies.set(b, { frame: "SOLAR", ...bodyPosition(b, jd) });
  }
  bodies.set("Earth", { frame: "EARTH", x: 0, y: 0, z: 0 });
  bodies.set("Moon", { frame: "EARTH", ...moonGeocentric(jd) });
  cache = {
    jd,
    bodies,
    earthQ: earthOrientation(jd),
    jerusalem: { frame: "EARTH", ...observerPosition(jd, JERUSALEM) },
  };
  return cache;
}

/* ---------- the camera ---------- */

export { DEFAULT_DISTANCE, minDistance } from "./bodies.ts";

/** What the Observer reads from the world: the frame tree, body positions (cached per jd), site frames. */
export const observerWorld: ObserverWorld = {
  tree,
  bodyAt: (id, jd) => {
    const p = positionsAt(jd).bodies.get(id as Body);
    if (!p) throw new Error(`no position for ${id}`);
    return p;
  },
  site: (body, latDeg, lonDeg) => frameManager.ensureSite(body, latDeg, lonDeg, typeof performance === "undefined" ? 0 : performance.now()),
};

export const cameraDistanceTo = (body: FocusId, camera: Position, jd: number): number =>
  length(tree.relative(camera, positionsAt(jd).bodies.get(body)!, jd, "EARTH")) * 1000;
