/**
 * Where the Solar layer places its bodies (ARCHITECTURE 4.3 layer 3, 4.5 enlargement), relative
 * to the eye, in AU. Pure, so the depth bands can be tested without drawing (12.4 M2).
 */
import { length, sub, type Position, type Vec3 } from "@khu/frames";
import { BODY_RADIUS_KM, KM_PER_AU, PLANETS, type Body } from "@khu/ephemeris";
import { alongSight, type DepthItem } from "./camera.ts";
import { positionsAt, tree } from "./world.ts";

export const SOLAR_BODIES: readonly Body[] = ["Sun", ...PLANETS, "Moon"];

export type SolarPlacement = { id: Body; rel: Vec3; radius: number; distance: number; alpha: number };
export type SolarFactors = { planetFactor: number; sunFactor: number; earthMoonWeight: number };

/** Below this opacity a body is not drawn. */
export const MIN_ALPHA = 0.01;

export function solarPlacements(camera: Position, jd: number, f: SolarFactors): SolarPlacement[] {
  const pos = positionsAt(jd);
  const fadeIn = 1 - f.earthMoonWeight;
  const earthRel = tree.relative(camera, pos.bodies.get("Earth")!, jd, "SOLAR");
  return SOLAR_BODIES.map((b) => {
    let rel = tree.relative(camera, pos.bodies.get(b)!, jd, "SOLAR");
    let factor = b === "Sun" ? f.sunFactor : f.planetFactor;
    if (b === "Moon") {
      // Scale the Moon's orbit with the Earth's enlargement so they never overlap (4.5),
      // easing in as the true-scale Earth–Moon layer fades out.
      factor = 1 + (f.planetFactor - 1) * fadeIn;
      const geo = sub(rel, earthRel);
      rel = { x: earthRel.x + geo.x * factor, y: earthRel.y + geo.y * factor, z: earthRel.z + geo.z * factor };
    }
    const radius = (BODY_RADIUS_KM[b] / KM_PER_AU) * factor;
    const alpha = b === "Earth" || b === "Moon" ? fadeIn : 1;
    return { id: b, rel, radius, distance: length(rel), alpha };
  });
}

/** The depth items of the bodies that are drawn, and which body each one is; with `forward`, depth along it. */
export function solarDepthItems(placed: readonly SolarPlacement[], forward?: Vec3): { items: DepthItem[]; ids: Body[] } {
  const shown = placed.filter((p) => p.alpha > MIN_ALPHA);
  const items = shown.map((p) => ({ distance: p.distance, radius: p.radius, rel: p.rel }));
  return { items: (forward ? alongSight(items, forward) : items).map(({ distance, radius }) => ({ distance, radius })), ids: shown.map((p) => p.id) };
}
