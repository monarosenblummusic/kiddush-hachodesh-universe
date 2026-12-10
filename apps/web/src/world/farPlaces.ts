/**
 * The places out in the Galaxy and beyond that Journeys 6 and 7 go to (JOURNEYS 6), named in a lesson by an
 * observer cue `{ ctl: "far", place }` (U4). Each is an Orbit about a free point, computed from the Galaxy's frame
 * (SPEC-SKY 17), the ladder's rungs and the galaxy map, never typed into a lesson file.
 */
import { PC_M } from "@khu/frames";
import { GAL_R0_PC, galacticAxesEcl } from "@khu/sky";
import { atPoint, type Observer } from "./observer.ts";
import { RUNGS } from "./ladder.ts";

export const FAR_PLACES = ["bubble", "centre", "above", "outside", "wedges", "stripe"] as const;
export type FarPlace = (typeof FAR_PLACES)[number];

/** The naked-eye stars' reach (LAD-eye, nine in ten of them are nearer), parsecs: the bubble Journey 6 draws round home. */
export const EYE_BUBBLE_PC = RUNGS.find((r) => r.id === "eye")!.meters / PC_M;
/** The galaxy map's reach (LAD-web), parsecs. */
const MAP_PC = RUNGS.find((r) => r.id === "web")!.meters / PC_M;

type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const unit = (a: V): V => {
  const n = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / n, a[1] / n, a[2] / n];
};

/**
 * An Orbit about `centre` (LOCAL, parsecs from the Sun) with the eye `distancePc` out along `dir` (ecliptic axes),
 * looking back at the centre.
 */
function orbitAbout(centre: V, dir: V, distancePc: number, fovDeg?: number): Observer {
  const u = unit(dir);
  return atPoint({ frame: "LOCAL", x: centre[0], y: centre[1], z: centre[2] }, Math.atan2(u[1], u[0]), Math.asin(u[2]), fovDeg, distancePc * PC_M);
}

export function farPlace(place: FarPlace, fovDeg?: number): Observer {
  const { x, y, z } = galacticAxesEcl() as unknown as { x: V; y: V; z: V };
  const sun: V = [0, 0, 0];
  const centre: V = [x[0] * GAL_R0_PC, x[1] * GAL_R0_PC, x[2] * GAL_R0_PC];
  switch (place) {
    // Four times the bubble's radius out, above home and a little toward the centre, looking down at home.
    case "bubble":
      return orbitAbout(sun, add(z, x, 0.4), 4 * EYE_BUBBLE_PC, fovDeg);
    // Above the point halfway from home to the centre, high enough that both are well inside the view.
    case "centre":
      return orbitAbout(add(sun, centre, 0.5), add(z, y, 0.3), 2.5 * GAL_R0_PC, fovDeg);
    // Out of the disc, five times the Sun's distance from the centre straight above it, looking down.
    case "above":
      return orbitAbout(centre, add(z, x, -0.05), 5 * GAL_R0_PC, fovDeg);
    // A hundred thousand parsecs from home along the plane (toward galactic longitude 270), looking back at home.
    case "outside":
      return orbitAbout(sun, [-y[0], -y[1], -y[2]], 1e5, fovDeg);
    // Out past the whole map along the plane, looking back at home: the hole is two wedges with their points at home.
    case "wedges":
      return orbitAbout(sun, [-y[0], -y[1], -y[2]], 3 * MAP_PC, fovDeg);
    // A million parsecs out toward galactic longitude 90, looking on along the plane where no map can see.
    case "stripe":
      return orbitAbout(add(sun, y, 1e8), [-y[0], -y[1], -y[2]], 1e8 - 1e6, fovDeg);
  }
}
