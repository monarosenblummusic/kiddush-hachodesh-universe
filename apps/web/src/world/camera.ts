/** Camera rig maths (ARCHITECTURE 4.4) and layer depth ranges (4.3). Pure functions. */
import { vec3, type Vec3 } from "@khu/frames";

export const MIN_DISTANCE_M = 10;
export const MAX_DISTANCE_M = 1e14; // about 670 AU
export const ZOOM_FACTOR = 1.15;
export const MAX_RANGE = 1e5;

export type Orbit = { distanceMeters: number; azimuth: number; elevation: number };

/** Offset of the camera from its focus, J2000 ecliptic, metres. */
export function cameraOffset(o: Orbit): Vec3 {
  const c = Math.cos(o.elevation);
  return vec3(o.distanceMeters * c * Math.cos(o.azimuth), o.distanceMeters * c * Math.sin(o.azimuth), o.distanceMeters * Math.sin(o.elevation));
}

export const clampDistance = (d: number, min = MIN_DISTANCE_M) => Math.min(MAX_DISTANCE_M, Math.max(min, d));
export const zoom = (d: number, steps: number, min = MIN_DISTANCE_M) => clampDistance(d * ZOOM_FACTOR ** steps, min);

/** Seconds for a flight between two distances: longer across more orders of magnitude, capped at 6. */
export function flyDuration(fromM: number, toM: number, reduceMotion: boolean): number {
  if (reduceMotion) return 0;
  return Math.min(6, 0.8 + 0.35 * Math.abs(Math.log10(toM / fromM)));
}

export type DepthItem = { distance: number; radius: number };

/**
 * Near and far planes for one layer pass. Keeps far ÷ near ≤ 100,000. When the
 * contents span more than that, the nearest object wins; anything farther than
 * `far` is drawn as a marker without depth testing.
 */
export function depthRange(items: readonly DepthItem[]): { near: number; far: number } {
  if (items.length === 0) return { near: 1, far: MAX_RANGE };
  const farthest = Math.max(...items.map((i) => i.distance + i.radius)) * 1.01;
  const nearest = Math.min(...items.map((i) => i.distance - i.radius));
  if (nearest <= 0) {
    // The camera is inside something: keep the range valid.
    const near = Math.max(farthest / MAX_RANGE, 1e-9);
    return { near, far: near * MAX_RANGE };
  }
  const near = nearest * 0.9;
  return { near, far: Math.min(farthest, near * MAX_RANGE) };
}

const FADE_START_M = 3e9;
const FADE_END_M = 3e10;
/** Opacity of the Earth–Moon layer (1 near the Earth, 0 far out), log-linear in between. */
export function earthMoonWeight(cameraToEarthM: number): number {
  if (cameraToEarthM <= FADE_START_M) return 1;
  if (cameraToEarthM >= FADE_END_M) return 0;
  return 1 - Math.log(cameraToEarthM / FADE_START_M) / Math.log(FADE_END_M / FADE_START_M);
}

/** How much Solar System bodies are enlarged (ARCHITECTURE 4.5). Drawing only; never fed back. */
export function enlargement(cameraDistanceM: number, trueScale: boolean): number {
  if (trueScale) return 1;
  return Math.min(60, Math.max(1, cameraDistanceM / 2e9));
}
export const sunEnlargement = (planetFactor: number) => Math.min(15, Math.max(1, planetFactor / 4));
