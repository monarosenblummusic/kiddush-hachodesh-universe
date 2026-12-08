/**
 * The world: clock, camera rig and per-frame position cache (ARCHITECTURE 6.1).
 * Plain mutable objects read inside the render loop, outside React.
 */
import { add, length, scale, sub, type Position, type Quaternion, type Vec3 } from "@khu/frames";
import {
  JERUSALEM,
  bodyPosition,
  earthOrientation,
  moonGeocentric,
  observerPosition,
  realFrameTree,
  type Body,
} from "@khu/ephemeris";
import { cameraOffset, clampDistance, flyDuration, type Orbit } from "./camera.ts";
import { bindClock, createClock, type Clock } from "./clock.ts";
import { DEFAULT_DISTANCE, minDistance } from "./bodies.ts";
import { FrameManager } from "./frames.ts";
import { orbitAt, type Observer, type ObserverWorld } from "./observer.ts";
import type { FocusId } from "../url.ts";

export const tree = realFrameTree(JERUSALEM);

export type Flight = { from: FocusId; to: FocusId; fromDist: number; toDist: number; startMs: number; durationS: number };

export type Rig = Orbit & { focus: FocusId; flight: Flight | null };

export const frameManager = new FrameManager(tree);

export const world = {
  clock: createClock(2451545) as Clock,
  rig: { focus: "Earth", distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35, flight: null } as Rig,
  /** The Observer (ARCHITECTURE 4.4). Used when settings.observer is "observer"; the old rig otherwise. */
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

const UNIT_M: Record<string, number> = { SOLAR: 149_597_870_700, EARTH: 1000 };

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

function focusInSolar(focus: FocusId, jd: number): Vec3 {
  const p = positionsAt(jd).bodies.get(focus)!;
  return tree.toFrame(p, "SOLAR", jd);
}

const smooth = (s: number) => s * s * (3 - 2 * s);

/** The camera's true position. In flight it lives in SOLAR; otherwise in its focus's own frame. */
export function cameraPosition(jd: number, nowMs: number): Position {
  const rig = world.rig;
  const f = rig.flight;
  if (f) {
    const s = f.durationS === 0 ? 1 : Math.min(1, (nowMs - f.startMs) / (f.durationS * 1000));
    if (s >= 1) {
      rig.focus = f.to;
      rig.distanceMeters = f.toDist;
      rig.flight = null;
    } else {
      const k = smooth(s);
      const a = focusInSolar(f.from, jd);
      const b = focusInSolar(f.to, jd);
      const centre = add(a, scale(sub(b, a), k));
      const d = Math.exp(Math.log(f.fromDist) + (Math.log(f.toDist) - Math.log(f.fromDist)) * k);
      rig.distanceMeters = d;
      const off = scale(cameraOffset({ ...rig, distanceMeters: d }), 1 / UNIT_M.SOLAR!);
      return { frame: "SOLAR", ...add(centre, off) };
    }
  }
  const p = positionsAt(jd).bodies.get(rig.focus)!;
  const off = scale(cameraOffset(rig), 1 / UNIT_M[p.frame]!);
  return { frame: p.frame, x: p.x + off.x, y: p.y + off.y, z: p.z + off.z };
}

export function flyTo(to: FocusId, reduceMotion: boolean, nowMs = performance.now()): void {
  const rig = world.rig;
  const jd = world.clock.jd;
  const from = rig.focus;
  const toDist = DEFAULT_DISTANCE[to];
  const sepM = length(sub(focusInSolar(to, jd), focusInSolar(from, jd))) * UNIT_M.SOLAR!;
  const span = Math.max(toDist, rig.distanceMeters, sepM);
  const durationS = flyDuration(Math.min(toDist, rig.distanceMeters), span, reduceMotion);
  rig.flight = { from, to, fromDist: rig.distanceMeters, toDist: clampDistance(toDist, minDistance(to)), startMs: nowMs, durationS };
  world.invalidate();
}

export const cameraDistanceTo = (body: FocusId, camera: Position, jd: number): number =>
  length(tree.relative(camera, positionsAt(jd).bodies.get(body)!, jd, "EARTH")) * 1000;
