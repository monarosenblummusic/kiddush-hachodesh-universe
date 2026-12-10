/**
 * The scale ladder (JOURNEYS 3.4): "Powers of ten" made into a control. Its rungs are computed sizes
 * (`journeys-numbers.json`, LAD-*); a rung is lit only when the layer behind it is drawn (U3: the stars). Two markers: the bright
 * bar at the power of ten of your distance to your anchor, the gold tick at that of the Thread's length.
 */
import { BODY_TABLE, JERUSALEM, isBodyId, type BodyId } from "@khu/ephemeris";
import { MAX_DISTANCE_M, MIN_DISTANCE_M, STAR_MAX_DISTANCE_M, clampDistance, clampFarDistance, clampStarDistance } from "./camera.ts";
import { minDistance } from "./bodies.ts";
import { threadHome } from "./hud.ts";
import { DEFAULT_LOOK, EYE_HEIGHT_M, MAX_ALT_DEG, standAt, standOrientation, atPoint, farOrbit, observerAnchorId, observerPose, orbitAt, startFlight, viewDistance, type Observer, type ObserverWorld } from "./observer.ts";
import { dot, length, normalize, scale, sub, vec3, type Position, type Vec3 } from "@khu/frames";

export type Phase = "U1" | "U2" | "U3" | "U4";
export type Rung = { id: string; meters: number; lit: Phase };

/** JOURNEYS 3.4's table, nearest first. The sizes are those of `journeys-numbers.json`. */
export const RUNGS: readonly Rung[] = [
  { id: "person", meters: 1.7, lit: "U1" },
  { id: "earth", meters: 1.28e7, lit: "U1" },
  { id: "moon-orbit", meters: 3.85e8, lit: "U1" },
  { id: "au", meters: 1.5e11, lit: "U1" },
  { id: "neptune", meters: 4.51e12, lit: "U1" },
  { id: "lightday", meters: 2.59e13, lit: "U2" },
  { id: "acen", meters: 4.09e16, lit: "U3" },
  { id: "eye", meters: 1.01e19, lit: "U3" },
  { id: "centre", meters: 2.53e20, lit: "U4" },
  { id: "andromeda", meters: 2.42e22, lit: "U4" },
  { id: "web", meters: 1.12e25, lit: "U4" },
  { id: "universe", meters: 4.37e26, lit: "U4" },
];

const ORDER: Phase[] = ["U1", "U2", "U3", "U4"];
/** The phase this build is at: what is drawn (U4: the Galaxy, the galaxies and the edge of what can be seen, so every rung is lit). */
export const BUILT: Phase = "U4";

export const litRungs = (phase: Phase = BUILT) => RUNGS.filter((r) => ORDER.indexOf(r.lit) <= ORDER.indexOf(phase));

/** The lit rung nearest a power of ten. */
export function nearestRung(power: number, phase: Phase = BUILT): Rung {
  let best = litRungs(phase)[0]!;
  for (const r of litRungs(phase)) if (Math.abs(Math.log10(r.meters) - power) < Math.abs(Math.log10(best.meters) - power)) best = r;
  return best;
}

/** `ladderMarkers(observer, jd)` (JOURNEYS 3.9): the view's power of ten, and home's (null at home). */
export function ladderMarkers(o: Observer, w: ObserverWorld, jd: number, nowMs: number, lightTime: "now" | "seen" = "now"): { view: number; home: number | null } {
  const view = Math.log10(Math.max(viewDistance(o, nowMs), 1e-3));
  const h = threadHome(observerPose(o, w, jd, nowMs).position, jd, lightTime);
  return { view, home: h.atHome ? null : Math.log10(h.distanceM) };
}

/** The body the ladder keeps as anchor: the one orbited, or the world stood on; else the Earth. */
function ladderAnchor(o: Observer): string {
  const id = observerAnchorId(o);
  return id && isBodyId(id) ? id : "Earth";
}

const orbitAngles = (o: Observer) => {
  const base = o.controller.kind === "flight" ? o.controller.to : o;
  return base.controller.kind === "orbit" ? { azimuth: base.controller.azimuth, elevation: base.controller.elevation } : { azimuth: -1.2, elevation: 0.35 };
};

/** Tapping a lit rung: a flight to that scale, keeping your anchor (lifted off the ground if you stand on it). */
export function flyToScale(o: Observer, r: Rung, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean): Observer {
  // U4: a rung past the stars' farthest Orbit is an Orbit about a free point: the one you orbit, else the Sun's place.
  if (r.meters > STAR_MAX_DISTANCE_M) {
    const position: Position = o.anchor.kind === "point" ? o.anchor.position : { frame: "LOCAL", x: 0, y: 0, z: 0 };
    const a = orbitAngles(o);
    return startFlight(o, { ...atPoint(position, a.azimuth, a.elevation, o.fovDeg, clampFarDistance(r.meters)), lightTime: o.lightTime }, w, jd, nowMs, reduceMotion);
  }
  // A star rung (U3) is a distance from the Sun ("Sun to Alpha Centauri"): an Orbit about the Sun at that scale.
  const id = r.meters > MAX_DISTANCE_M ? "Sun" : ladderAnchor(o);
  const d = r.meters > MAX_DISTANCE_M ? clampStarDistance(r.meters) : clampDistance(r.meters, isBodyId(id) ? minDistance(id) : undefined);
  const target = orbitAt(id, { distanceMeters: d, ...orbitAngles(o) }, o.fovDeg);
  return startFlight(o, { ...target, lightTime: o.lightTime }, w, jd, nowMs, reduceMotion);
}

/** Hold to climb: one power of ten a second, up (+1) or down (−1), in Orbit about the same anchor. */
export const CLIMB_DECADES_PER_S = 1;
/** The longest step one frame may take; a slow frame climbs its whole time, a long pause (a hidden tab) does not jump. */
export const CLIMB_MAX_STEP_S = 1;
export function climbStepS(lastMs: number, nowMs: number): number {
  return Math.min(CLIMB_MAX_STEP_S, Math.max(0, (nowMs - lastMs) / 1000));
}
/** What the climb needs to keep the eye where it is when the anchor changes (U4): the world and the instant. */
export type ClimbAt = { w: ObserverWorld; jd: number; nowMs: number };

/** Rising from the ground (U4), the eye stays over the place up to the edge of space, 100 km. */
export const LIFT_TO_ORBIT_M = 1e5;

/** Near a body the climb scales the height above its surface, so it rises from the ground without a jump (U4). */
export const CLIMB_HEIGHT_RADII = 4;

export function climb(o: Observer, sign: 1 | -1, dtS: number, at?: ClimbAt): Observer {
  const k = 10 ** (sign * CLIMB_DECADES_PER_S * dtS);
  if (at) {
    // Holding the bottom: you fall back in along the Thread (JOURNEYS 3.4), straight toward the hilltop.
    if (sign < 0) return towardHome(o, k, at);
    // U4: from the ground the eye first rises straight up over the place, turning with the world and looking down,
    // its height a power of ten a second; at the edge of space an Orbit about the world takes it on through the eye.
    if (o.controller.kind === "stand" && o.anchor.kind === "site") {
      const h = Math.max(length(o.offsetM), 0.1) * k;
      if (h < LIFT_TO_ORBIT_M) {
        const c = { ...o.controller, lookAltDeg: -MAX_ALT_DEG };
        return { ...o, offsetM: { x: 0, y: 0, z: h }, controller: c, orientation: standOrientation(c.lookAzDeg, c.lookAltDeg) };
      }
      return throughEye({ ...o, offsetM: { x: 0, y: 0, z: h } }, o.anchor.body, at);
    }
    // About a free point (beside a star, or out past the stars): the point stays, out to the observable universe.
    if (o.anchor.kind === "point" && o.controller.kind === "orbit") {
      const want = o.controller.distanceMeters * k;
      const d = o.controller.distanceMeters > MAX_DISTANCE_M ? clampFarDistance(want) : clampDistance(want, Math.min(MIN_DISTANCE_M, o.controller.distanceMeters));
      return { ...atPoint(o.anchor.position, o.controller.azimuth, o.controller.elevation, o.fovDeg, d), lightTime: o.lightTime };
    }
  }
  const id = ladderAnchor(o);
  const d0 = o.controller.kind === "orbit" ? o.controller.distanceMeters : viewDistance(o, 0);
  const r = isBodyId(id) ? BODY_TABLE[id as BodyId].radiusKm * 1000 : 0;
  const want = at && r > 0 && d0 < CLIMB_HEIGHT_RADII * r ? r + (d0 - r) * k : d0 * k;
  // U4: up past the stars' farthest Orbit, the anchor passes to the body's place as a free point (the eye stays).
  if (at && want > STAR_MAX_DISTANCE_M && d0 >= STAR_MAX_DISTANCE_M && o.controller.kind === "orbit") return farOrbit(o, want, at.w, at.jd);
  // Past 670 AU the climb goes on among the stars (U3), as far as the farthest Orbit. Below its least distance a
  // world is left only by climbing (from the ground), never entered.
  const least = isBodyId(id) ? (at ? Math.min(minDistance(id), Math.max(d0, r + 1)) : minDistance(id)) : undefined;
  const d = want > MAX_DISTANCE_M ? clampStarDistance(want) : clampDistance(want, least);
  return { ...orbitAt(id, { distanceMeters: d, ...orbitAngles(o) }, o.fovDeg), lightTime: o.lightTime };
}

/** The eye's place at home: 1.7 m over the hilltop (the TOPO frame's origin is the ground there). */
const HOME_EYE: Position = { frame: "TOPO", x: 0, y: 0, z: EYE_HEIGHT_M };
/** Coming home, the last 100 km are straight down onto the hilltop when the line in is within this of the vertical. */
export const LAND_WITHIN_DEG = 30;

/**
 * One step of the fall home (U4): the eye moves straight toward the hilltop, its distance shrinking by `k`, re-anchored
 * each step to the hilltop's place now (an Orbit about that point through the eye, so nothing jumps). Below the edge
 * of space, if the line in is near the vertical, it becomes a Stand over the hilltop that sinks to eye height.
 */
function towardHome(o: Observer, k: number, at: ClimbAt): Observer {
  if (o.controller.kind === "stand" && o.anchor.kind === "site") {
    const h = Math.max(EYE_HEIGHT_M, length(o.offsetM) * k);
    const c = h <= EYE_HEIGHT_M ? { ...o.controller, ...DEFAULT_LOOK } : o.controller;
    return { ...o, offsetM: { x: 0, y: 0, z: h }, controller: c, orientation: standOrientation(c.lookAzDeg, c.lookAltDeg) };
  }
  const { tree } = at.w;
  const km = tree.get("EARTH").unitMeters;
  const home = tree.toFrame(HOME_EYE, "EARTH", at.jd);
  const eye = tree.toFrame(observerPose(o, at.w, at.jd, at.nowMs).position, "EARTH", at.jd);
  const rel = scale(sub(eye, home), km);
  const d = length(rel);
  if (d <= EYE_HEIGHT_M) return { ...standAt("Earth", JERUSALEM.lat, JERUSALEM.lon, DEFAULT_LOOK, o.fovDeg), lightTime: o.lightTime };
  let d1 = d * k;
  if (d1 < LIFT_TO_ORBIT_M) {
    const up = normalize(tree.vectorToFrame(vec3(0, 0, 1), "TOPO", "EARTH", at.jd));
    if (dot(rel, up) >= d * Math.cos((LAND_WITHIN_DEG * Math.PI) / 180)) {
      const s = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon, { lookAzDeg: DEFAULT_LOOK.lookAzDeg, lookAltDeg: -MAX_ALT_DEG }, o.fovDeg);
      return { ...s, offsetM: { x: 0, y: 0, z: Math.max(EYE_HEIGHT_M, d1) }, lightTime: o.lightTime };
    }
    d1 = Math.min(d, LIFT_TO_ORBIT_M);
  }
  const azimuth = Math.atan2(rel.y, rel.x);
  const elevation = Math.asin(Math.max(-1, Math.min(1, rel.z / d)));
  return { ...atPoint({ frame: "EARTH", x: home.x, y: home.y, z: home.z }, azimuth, elevation, o.fovDeg, d1), lightTime: o.lightTime };
}

/** An Orbit about `id` with the eye exactly where it is now: its distance and angles from the eye's place. */
function throughEye(o: Observer, id: string, at: ClimbAt): Observer {
  const eye = observerPose(o, at.w, at.jd, at.nowMs).position;
  const c = at.w.bodyAt(id, at.jd);
  const rel: Vec3 = sub(at.w.tree.toFrame(eye, c.frame, at.jd), c);
  const m = at.w.tree.get(c.frame).unitMeters;
  const d = length(rel) * m;
  const azimuth = Math.atan2(rel.y, rel.x);
  const elevation = Math.asin(Math.max(-1, Math.min(1, rel.z / length(rel))));
  return { ...orbitAt(id, { distanceMeters: d, azimuth, elevation }, o.fovDeg), lightTime: o.lightTime };
}
