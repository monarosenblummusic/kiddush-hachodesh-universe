/**
 * The world: clock, the Observer and per-frame position cache (ARCHITECTURE 6.1).
 * Plain mutable objects read inside the render loop, outside React.
 */
import { starField } from "../data/starField.ts";
import { length, type Position, type Quaternion } from "@khu/frames";
import {
  BODY_IDS,
  JERUSALEM,
  MOON_HOSTS,
  earthOrientation,
  frameFor,
  isVisibleAt,
  observerPosition,
  position,
  realFrameTree,
  type BodyId,
} from "@khu/ephemeris";
import { bindClock, createClock, type Clock } from "./clock.ts";
import { FrameManager } from "./frames.ts";
import { orbitAt, type Observer, type ObserverWorld } from "./observer.ts";
import type { FocusId } from "../url.ts";

export const tree = realFrameTree(JERUSALEM);

export const frameManager = new FrameManager(tree);

// The BODY frames the moons live in (ARCHITECTURE 4.1). Attached once and held by the world for good: every frame
// draws the moons, so the sweep must never take these away.
for (const host of MOON_HOSTS) {
  tree.attach(frameFor(host));
  tree.hold(frameFor(host).id);
}

export const world = {
  clock: createClock(2451545) as Clock,
  /** The Observer (ARCHITECTURE 4.4): where the eye is, and how it moves. */
  observer: orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 }) as Observer,
  invalidate: () => {},
};

// Only the gate in clock.ts assigns world.clock from here on (ARCHITECTURE 3.1).
bindClock(world);

/* ---------- positions, cached per jd ---------- */

export type Cache = { jd: number; bodies: Map<BodyId, Position>; earthQ: Quaternion; jerusalem: Position };
let cache: Cache | null = null;

export function positionsAt(jd: number): Cache {
  if (cache && cache.jd === jd) return cache;
  const bodies = new Map<BodyId, Position>();
  for (const b of BODY_IDS) {
    if (b === "Earth") bodies.set(b, { frame: "EARTH", x: 0, y: 0, z: 0 });
    else if (isVisibleAt(b, jd)) bodies.set(b, position(b, jd));
  }
  cache = {
    jd,
    bodies,
    earthQ: earthOrientation(jd),
    jerusalem: { frame: "EARTH", ...observerPosition(jd, JERUSALEM) },
  };
  return cache;
}

/* ---------- what is drawn: now, or as seen (ARCHITECTURE 3.3) ---------- */

/**
 * Set by the frame loop each frame: the eye, while the observer's light-time switch is on "as you would see it"
 * (outside the Calculator); null otherwise. Only what is drawn and picked reads it; every number stays geometric.
 */
export const drawn: { seenFrom: Position | null } = { seenFrom: null };

/** The positions to draw at `jd`: `positionsAt(jd)`, or each body where its light left it (world/lightTime.ts). */
export function drawnPositionsAt(jd: number): Cache {
  return drawn.seenFrom ? seenHook.fn(drawn.seenFrom, jd) : positionsAt(jd);
}
/** Filled by world/lightTime.ts (which imports this module) so the two do not import each other at load. */
export const seenHook: { fn: (eye: Position, jd: number) => Cache } = { fn: (_eye, jd) => positionsAt(jd) };

/* ---------- the camera ---------- */

export { DEFAULT_DISTANCE, minDistance } from "./bodies.ts";

/** What the Observer reads from the world: the frame tree, body positions (cached per jd), site frames. */
export const observerWorld: ObserverWorld = {
  tree,
  bodyAt: (id, jd) => {
    const p = positionsAt(jd).bodies.get(id as BodyId);
    if (!p) throw new Error(`no position for ${id}`);
    return p;
  },
  site: (body, latDeg, lonDeg, follow) => frameManager.ensureSite(body, latDeg, lonDeg, typeof performance === "undefined" ? 0 : performance.now(), follow),
  starFrame: (s) => frameManager.ensureStar(s, typeof performance === "undefined" ? 0 : performance.now()),
  nearStars: () => starField.near,
};

export const cameraDistanceTo = (body: FocusId | BodyId, camera: Position, jd: number): number =>
  length(tree.relative(camera, positionsAt(jd).bodies.get(body)!, jd, "EARTH")) * 1000;
