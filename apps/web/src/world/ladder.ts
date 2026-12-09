/**
 * The scale ladder (JOURNEYS 3.4): "Powers of ten" made into a control. Its rungs are computed sizes
 * (`journeys-numbers.json`, LAD-*); a rung is lit only when the layer behind it is drawn (U3: the stars). Two markers: the bright
 * bar at the power of ten of your distance to your anchor, the gold tick at that of the Thread's length.
 */
import { isBodyId } from "@khu/ephemeris";
import { MAX_DISTANCE_M, clampDistance, clampStarDistance } from "./camera.ts";
import { minDistance } from "./bodies.ts";
import { threadHome } from "./hud.ts";
import { observerAnchorId, observerPose, orbitAt, startFlight, viewDistance, type Observer, type ObserverWorld } from "./observer.ts";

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
];

const ORDER: Phase[] = ["U1", "U2", "U3", "U4"];
/**
 * The phase this build is at: what is drawn. The stars are drawn from U3, but the rungs stay at U2 until the owner
 * decides flag U3-A5 (a U2 end-to-end test pins the star rungs dark); U3's rungs are built and tested with litRungs("U3").
 */
export const BUILT: Phase = "U2";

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
export function climb(o: Observer, sign: 1 | -1, dtS: number): Observer {
  const id = ladderAnchor(o);
  const want = viewDistance(o, 0) * 10 ** (sign * CLIMB_DECADES_PER_S * dtS);
  // Past 670 AU the climb goes on among the stars (U3), as far as the farthest Orbit.
  const d = want > MAX_DISTANCE_M ? clampStarDistance(want) : clampDistance(want, isBodyId(id) ? minDistance(id) : undefined);
  return { ...orbitAt(id, { distanceMeters: d, ...orbitAngles(o) }, o.fovDeg), lightTime: o.lightTime };
}
