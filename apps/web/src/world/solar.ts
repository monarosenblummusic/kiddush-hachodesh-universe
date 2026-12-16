/**
 * Where the Solar layer places its bodies (ARCHITECTURE 4.3 layer 3, 4.5 enlargement), relative
 * to the eye, in AU. Pure, so the depth bands can be tested without drawing (12.4 M2).
 */
import { length, sub, type Position, type Vec3 } from "@khu/frames";
import { BODY_IDS, BODY_TABLE, KM_PER_AU, type BodyId } from "@khu/ephemeris";
import { alongSight, type DepthItem, type Span } from "./camera.ts";
import { drawnPositionsAt, tree } from "./world.ts";

/** Every body of the body table (ARCHITECTURE 7.3). Bodies that do not exist at an instant (Voyager 1 before launch) are skipped. */
export const SOLAR_BODIES: readonly BodyId[] = BODY_IDS;

export type SolarPlacement = { id: BodyId; rel: Vec3; radius: number; distance: number; alpha: number };
export type SolarFactors = {
  planetFactor: number;
  sunFactor: number;
  earthMoonWeight: number;
  /** Pixels per radian of the view. A moon closer than MOON_SEPARATION_PX to its planet's disc on screen is not drawn. */
  pixelsPerRadian?: number;
  /** The body the eye is anchored to or flying to: always drawn. */
  focusId?: string | null;
};

/**
 * U2-A7. A moon whose planet's disc it would touch on screen is not drawn: it adds no light you could see, and a
 * fitted moon would set the tag of a view of the planets to Model. Below this gap, in pixels, it is hidden.
 */
export const MOON_SEPARATION_PX = 4;
/**
 * U2-A7. A moon (other than ours) is drawn only while the eye is within this many of its planet's radii of the
 * planet (Jupiter: 0.47 AU), or it is the focus. From the Earth the moons of the giants are telescope objects;
 * a fitted moon must not set the tag of an ordinary view of the planets (Phoebe, seen from the Earth in 1178).
 */
export const MOON_REACH_RADII = 1000;
/**
 * U2-A7. Small bodies, Ceres and spacecraft are drawn within this many AU of the eye, or when they are the focus.
 * A view of the planets is not crowded by them, and stays Real data.
 */
export const SMALL_BODY_REACH_AU = 2;

/** Below this opacity a body is not drawn. */
export const MIN_ALPHA = 0.01;

export function solarPlacements(camera: Position, jd: number, f: SolarFactors): SolarPlacement[] {
  const pos = drawnPositionsAt(jd);
  const fadeIn = 1 - f.earthMoonWeight;
  const rel = new Map<BodyId, Vec3>();
  const relOf = (b: BodyId): Vec3 => {
    let r = rel.get(b);
    if (!r) {
      r = tree.relative(camera, pos.bodies.get(b)!, jd, "SOLAR");
      rel.set(b, r);
    }
    return r;
  };
  const out: SolarPlacement[] = [];
  for (const b of SOLAR_BODIES) {
    if (!pos.bodies.has(b)) continue;
    const row = BODY_TABLE[b];
    let r = relOf(b);
    let factor = b === "Sun" ? f.sunFactor : f.planetFactor;
    if (row.kind === "moon" && row.parent) {
      // Scale a moon's orbit with its planet's enlargement so they never overlap (4.5). Our Moon eases in as the
      // true-scale Earth–Moon layer fades out.
      factor = b === "Moon" ? 1 + (f.planetFactor - 1) * fadeIn : f.planetFactor;
      const planet = relOf(row.parent);
      const geo = sub(r, planet);
      r = { x: planet.x + geo.x * factor, y: planet.y + geo.y * factor, z: planet.z + geo.z * factor };
    }
    const radius = (row.radiusKm / KM_PER_AU) * factor;
    let alpha = b === "Earth" || b === "Moon" ? fadeIn : 1;
    if (b !== f.focusId) {
      if (row.kind === "moon" && row.parent && b !== "Moon") {
        const planet = relOf(row.parent);
        const planetR = (BODY_TABLE[row.parent].radiusKm / KM_PER_AU) * f.planetFactor;
        const d = length(planet);
        const sepRad = Math.acos(Math.max(-1, Math.min(1, (r.x * planet.x + r.y * planet.y + r.z * planet.z) / (length(r) * d)))) - Math.asin(Math.min(1, planetR / d));
        if (sepRad * (f.pixelsPerRadian ?? 1000) < MOON_SEPARATION_PX) alpha = 0;
        if (d > (MOON_REACH_RADII * BODY_TABLE[row.parent].radiusKm) / KM_PER_AU) alpha = 0;
      } else if (row.kind === "small" || row.kind === "spacecraft" || (row.kind === "dwarf" && b !== "Pluto")) {
        if (length(r) > SMALL_BODY_REACH_AU) alpha = 0;
      }
    }
    out.push({ id: b, rel: r, radius, distance: length(r), alpha });
  }
  return out;
}

/** The depth items of the bodies that are drawn, and which body each one is; with `forward`, depth along it. */
export function solarDepthItems(placed: readonly SolarPlacement[], forward?: Vec3): { items: DepthItem[]; ids: BodyId[] } {
  const shown = placed.filter((p) => p.alpha > MIN_ALPHA);
  const items = shown.map((p) => ({ distance: p.distance, radius: p.radius, rel: p.rel }));
  return { items: (forward ? alongSight(items, forward) : items).map(({ distance, radius }) => ({ distance, radius })), ids: shown.map((p) => p.id) };
}

/**
 * How far from the Sun the orbit lines reach, in AU: Neptune's aphelion (a(1 + e) = 30.07 × 1.0086), with a
 * margin. The lines are drawn centred on the Sun (SolarLayer).
 */
export const ORBIT_REACH_AU = 30.4;

/**
 * U5 audit B1: the near and far planes of the small bodies' own pass, in AU. They draw without depth, so the
 * planes only clip: near is 150 km (a Fly to stops 20,000 times farther; a nearer plane put every point at the
 * very edge of the depth range, where rounding clipped them), far is past the Oort cloud's inner edge and
 * every asteroid and comet in the files.
 */
export const SMALL_BODY_NEAR_AU = 1e-6;
export const SMALL_BODY_FAR_AU = 1e5;

/**
 * The depth the Solar layer's orbit lines span along the line of sight `forward` (a unit vector), in AU, from
 * the eye at `camera`; null when they are all behind the eye (audit S1). A sphere round the Sun bounds them.
 */
export function orbitSpan(camera: Position, jd: number, forward: Vec3): Span | null {
  const sun = tree.relative(camera, drawnPositionsAt(jd).bodies.get("Sun")!, jd, "SOLAR");
  const depth = sun.x * forward.x + sun.y * forward.y + sun.z * forward.z;
  const hi = (depth + ORBIT_REACH_AU) * 1.01;
  return hi > 0 ? { lo: depth - ORBIT_REACH_AU, hi } : null;
}
