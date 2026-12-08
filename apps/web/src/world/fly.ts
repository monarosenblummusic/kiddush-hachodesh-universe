/**
 * The Fly controller (ARCHITECTURE 4.4, U2 item 4). Full throttle covers half the distance to the nearest surface
 * each second: after t seconds at throttle 1 that distance is 2^−t of what it was, so you never touch it, and far
 * from everything the speed grows with the distance. Pure apart from asking the world for positions.
 * The observer is a free point (re-expressed in its home frame after each step) with its own orientation.
 */
import { length, quatRotate, scale, vec3, type Position, type Quaternion } from "@khu/frames";
import { BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { atHome, flyAt, observerPose, turnCamera, type Observer, type ObserverWorld } from "./observer.ts";
import { positionsAt } from "./world.ts";

export { flyAt } from "./observer.ts";

export const C_M_S = 299_792_458;
export const speedInC = (metresPerSecond: number): number => metresPerSecond / C_M_S;

/** What the stick, keys or pad ask for this step: throttle −1 to 1, and turns in radians. */
export type FlyInput = { throttle: number; yawRad: number; pitchRad: number; rollRad: number };

/** The nearest surface of anything in the body table that exists at `jd`, from `p`, in metres. */
export function nearestSurface(p: Position, w: ObserverWorld, jd: number): { id: BodyId; distanceM: number } {
  const kmM = w.tree.get("EARTH").unitMeters;
  let best: { id: BodyId; distanceM: number } = { id: "Sun", distanceM: Infinity };
  for (const [id, at] of positionsAt(jd).bodies) {
    const d = length(w.tree.relative(p, at, jd, "EARTH")) * kmM - BODY_TABLE[id].radiusKm * 1000;
    if (d < best.distanceM) best = { id, distanceM: d };
  }
  return best;
}

/** Enter Fly where you are, looking where you look, at rest. */
export function flyFrom(current: Observer, w: ObserverWorld, jd: number, nowMs: number): Observer {
  const pose = observerPose(current, w, jd, nowMs);
  const q: Quaternion = pose.orientation;
  return flyAt(atHome(pose.position, w, jd), [q.x, q.y, q.z, q.w], current.fovDeg);
}

/** One step of `dtS` real seconds. Returns the new observer and the speed of this step, metres per second. */
export function stepFly(o: Observer, input: FlyInput, dtS: number, w: ObserverWorld, jd: number): { observer: Observer; speedMS: number } {
  if (o.controller.kind !== "fly" || o.anchor.kind !== "point") return { observer: o, speedMS: 0 };
  const orientation = turnCamera(o.orientation, input.yawRad, input.pitchRad, input.rollRad);
  const t = Math.max(-1, Math.min(1, input.throttle));
  if (t === 0 || dtS <= 0) return { observer: { ...o, orientation, controller: { kind: "fly", throttle: t } }, speedMS: 0 };
  const p = o.anchor.position;
  const d = Math.max(0, nearestSurface(p, w, jd).distanceM);
  // Forward: the gap shrinks by 2^(−t·dt). Backward: the same law run the other way.
  const stepM = t > 0 ? d * (1 - 2 ** (-t * dtS)) : d * (2 ** (-t * dtS) - 1);
  const forward = quatRotate(orientation, vec3(0, 0, t > 0 ? -1 : 1));
  const move = w.tree.vectorToFrame(scale(forward, stepM / 1000), "EARTH", p.frame, jd);
  const moved: Position = { frame: p.frame, x: p.x + move.x, y: p.y + move.y, z: p.z + move.z };
  return {
    observer: { ...o, anchor: { kind: "point", position: atHome(moved, w, jd) }, orientation, controller: { kind: "fly", throttle: t } },
    speedMS: stepM / dtS,
  };
}
