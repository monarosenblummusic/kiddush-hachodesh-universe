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
 * A layer's depth item, with what draws it when it has an object of its own (opaque to this file), and where
 * it is relative to the eye (ecliptic axes, layer units), so its depth can be measured along the line of sight.
 */
export type LayerItem = DepthItem & { object?: { visible: boolean }; rel?: Vec3 };

/**
 * Items with `distance` replaced by depth along the line of sight (`forward`, a unit vector). The near and far
 * planes are planes, not spheres: a body far off the axis is shallower than it is distant (ARCHITECTURE 4.3).
 */
export function alongSight<T extends LayerItem>(items: readonly T[], forward: Vec3): T[] {
  return items.map((it) => (it.rel ? { ...it, distance: it.rel.x * forward.x + it.rel.y * forward.y + it.rel.z * forward.z } : it));
}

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

/** Scene passes per frame, all layers and bands together (ARCHITECTURE 11). */
export const MAX_PASSES = 8;

/** One depth band: its planes, and the indices of the items it draws. */
export type DepthBand = { near: number; far: number; items: number[] };

const lowEdge = (i: DepthItem) => i.distance - i.radius;
const highEdge = (i: DepthItem) => i.distance + i.radius;

/** True when depthRange gives these items planes that cut none of them, its far plane not capped. */
function fits(items: readonly DepthItem[]): boolean {
  const { near, far } = depthRange(items);
  if (Math.max(...items.map(highEdge)) * 1.01 > far) return false;
  return items.every((i) => (lowEdge(i) > 0 ? lowEdge(i) >= near : highEdge(i) >= near));
}

/** The planes of one band: depthRange's, with the far plane pushed out to the farthest item if needed (4.3 step 5). */
function bandOf(items: readonly DepthItem[], indices: number[]): DepthBand {
  const members = indices.map((i) => items[i]!);
  const r = depthRange(members);
  const farthest = Math.max(...members.map(highEdge)) * 1.01;
  return { near: r.near, far: Math.max(r.far, farthest), items: indices };
}

/**
 * Depth bands for one layer (ARCHITECTURE 4.3). Items whose distance intervals overlap form a
 * cluster; clusters are grouped nearest first into bands while far ÷ near stays within 100,000.
 * Distances are depths along the line of sight (see alongSight); items wholly behind the eye are in no band.
 * Returned farthest first, the order they are drawn in, with the depth buffer cleared between them.
 * Bands never overlap, and no band's far plane cuts an item. Past `maxBands` the farthest bands
 * are merged: their depth is coarser, but nothing is cut.
 */
export function depthBands(items: readonly DepthItem[], maxBands = MAX_PASSES): DepthBand[] {
  // Items wholly behind the eye cannot be seen: they are in no band.
  const order = items
    .map((_, i) => i)
    .filter((i) => highEdge(items[i]!) > 0)
    .sort((a, b) => lowEdge(items[a]!) - lowEdge(items[b]!) || a - b);

  if (order.length === 0) return [{ ...depthRange([]), items: [] }];
  // Clusters: runs of overlapping intervals.
  const clusters: number[][] = [];
  let reach = -Infinity;
  for (const i of order) {
    if (clusters.length > 0 && lowEdge(items[i]!) <= reach) clusters[clusters.length - 1]!.push(i);
    else clusters.push([i]);
    reach = Math.max(reach, highEdge(items[i]!));
  }

  // Bands, nearest first: a band takes the next cluster while every member still fits.
  const groups: number[][] = [];
  for (const c of clusters) {
    const last = groups[groups.length - 1];
    if (last && fits([...last, ...c].map((i) => items[i]!))) last.push(...c);
    else groups.push([...c]);
  }
  // Keep within the pass budget: merge the farthest bands.
  while (groups.length > Math.max(1, maxBands)) {
    const far = groups.pop()!;
    groups[groups.length - 1]!.push(...far);
  }

  const bands = groups.map((g) => bandOf(items, g));
  // Neighbouring bands must not overlap: where their margins meet, split the gap between their items.
  for (let k = 1; k < bands.length; k++) {
    const nearer = bands[k - 1]!;
    const farther = bands[k]!;
    if (nearer.far <= farther.near) continue;
    const a = Math.max(...nearer.items.map((i) => highEdge(items[i]!)));
    const b = Math.min(...farther.items.map((i) => lowEdge(items[i]!)));
    const cut = Math.sqrt(a * b);
    nearer.far = cut;
    farther.near = cut;
  }
  return bands.reverse();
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
