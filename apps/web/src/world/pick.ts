/**
 * Picking, at every scale and in empty space (ARCHITECTURE 4.9). Runs on the CPU, on the tap only.
 * `pick` is pure; `bodyCandidates` lists what the layers show, relative to the eye.
 */
import { MPC_M, add, cross, dot, length, normalize, quatConjugate, quatRotate, scale, sub, vec3, type Position, type Quaternion, type Vec3 } from "@khu/frames";
import { pickStar, starCard, type StarSky } from "./starSky.ts";
import { pickGalaxy, type GalaxySky } from "./galaxySky.ts";
import { PC_LY } from "@khu/sky";
import { BODY_RADIUS_KM, BODY_TABLE, earthOrientation, isBodyId, rotationSource, surfaceLatLon, type BodyId } from "@khu/ephemeris";
import type { MenuTarget } from "./menu.ts";
import { drawnPositionsAt, tree } from "./world.ts";
import { MIN_ALPHA, solarPlacements, type SolarFactors } from "./solar.ts";
import { asteroidFile, asteroidInfo } from "../data/asteroids.ts";
import { pickComet } from "./comets.ts";
import { cometHelio, cometRow } from "@khu/ephemeris";
import { ASTEROIDS_PER_TIER, beltState, pickNamed, relOf, sharedBeltPlaces } from "./asteroids.ts";

export const FINGER_PX = 22;
export const MOUSE_PX = 8;
/** The reference plane is used only when the ray meets it at more than this. */
const MIN_PLANE_ANGLE = (10 * Math.PI) / 180;

/** Something drawn, seen from the eye: unit direction (ecliptic axes), angular radius, distance in metres. */
export type Candidate = { id: string; direction: Vec3; angularRadius: number; distance: number; labelled?: boolean };
export type PickOptions = {
  radiusPx: number;
  pixelsPerRadian: number;
  /** How far the eye is from its anchor, metres: the depth of a point when the plane cannot give one. */
  anchorDistanceM: number;
  /** Height of the eye above the reference plane (north positive), metres; null when there is none. */
  planeHeightM: number | null;
};
export type PickResult = { kind: "body"; id: string; distance: number } | { kind: "point"; direction: Vec3; distanceM: number };

export function pick(ray: Vec3, candidates: readonly Candidate[], o: PickOptions): PickResult {
  const r = normalize(ray);
  let disc: Candidate | null = null;
  let near: { c: Candidate; px: number } | null = null;
  for (const c of candidates) {
    const cos = dot(r, normalize(c.direction));
    if (cos <= 0) continue; // behind the eye
    const angle = Math.acos(Math.min(1, cos));
    if (angle <= c.angularRadius) {
      // Inside its disc: the nearest such wins.
      if (!disc || c.distance < disc.distance) disc = c;
      continue;
    }
    const px = (angle - c.angularRadius) * o.pixelsPerRadian;
    if (px > o.radiusPx) continue;
    const tie = near !== null && Math.abs(px - near.px) <= 1e-9;
    if (!near || (!tie && px < near.px) || (tie && c.labelled === true && near.c.labelled !== true)) near = { c, px };
  }
  const won = disc ?? near?.c;
  if (won) return { kind: "body", id: won.id, distance: won.distance };

  // Empty space: on the reference plane if it is in front, steep enough and near enough; else at the anchor's distance.
  let distanceM = o.anchorDistanceM;
  if (o.planeHeightM !== null && Math.abs(r.z) > Math.sin(MIN_PLANE_ANGLE)) {
    const t = -o.planeHeightM / r.z;
    if (t > 0 && t <= 10 * o.anchorDistanceM) distanceM = t;
  }
  return { kind: "point", direction: r, distanceM };
}

const WGS84_E2 = 0.00669437999014;

/**
 * Where a ray from the eye meets the Earth (4.9 step 5): `centre` is the Earth's centre from the eye (ecliptic,
 * metres), `earthQ` carries Earth-fixed axes into the ecliptic. Geodetic latitude and longitude, or null on a miss.
 */
export function earthSurface(ray: Vec3, centre: Vec3, radiusM: number, earthQ: Quaternion): { latDeg: number; lonDeg: number } | null {
  const r = normalize(ray);
  const b = dot(r, centre);
  const disc = b * b - (dot(centre, centre) - radiusM * radiusM);
  if (disc < 0) return null;
  let t = b - Math.sqrt(disc);
  if (t < 0) t = b + Math.sqrt(disc);
  if (t < 0) return null;
  return surfaceAt(sub(scale(r, t), centre), earthQ);
}

/** Geodetic latitude and longitude of the direction `fromCentre` (ecliptic) on the Earth. */
export function surfaceAt(fromCentre: Vec3, earthQ: Quaternion): { latDeg: number; lonDeg: number } {
  const f = quatRotate(quatConjugate(earthQ), fromCentre);
  const geocentric = Math.atan2(f.z, Math.hypot(f.x, f.y));
  const lat = Math.atan(Math.tan(geocentric) / (1 - WGS84_E2));
  return { latDeg: (lat * 180) / Math.PI, lonDeg: (Math.atan2(f.y, f.x) * 180) / Math.PI };
}

/**
 * Where a ray from the eye meets another world, drawn as a sphere of `radiusM` whose centre is `centre` from the
 * eye (ecliptic, metres): planetocentric latitude and longitude on the body's own axes, or null on a miss.
 */
export function worldSurface(id: BodyId, ray: Vec3, centre: Vec3, radiusM: number, jd: number): { latDeg: number; lonDeg: number } | null {
  const r = normalize(ray);
  const b = dot(r, centre);
  const disc = b * b - (dot(centre, centre) - radiusM * radiusM);
  if (disc < 0) return null;
  let t = b - Math.sqrt(disc);
  if (t < 0) t = b + Math.sqrt(disc);
  if (t < 0) return null;
  return surfaceLatLon(id, sub(scale(r, t), centre), jd);
}

/**
 * What the layers show, as pick candidates. Solar System bodies at their drawn (enlarged) size; the Earth and
 * Moon at true scale while the Earth–Moon layer is the one showing them. Standing on the Earth, the Earth is
 * the ground, not a candidate.
 */
export function bodyCandidates(eye: Position, jd: number, f: SolarFactors, standing: boolean | string | null): Candidate[] {
  // `true` is version U1's "standing on the Earth"; a name is the world stood on (U2).
  const standingOn = standing === true ? "Earth" : standing === false ? null : standing;
  const auM = tree.get("SOLAR").unitMeters;
  const kmM = tree.get("EARTH").unitMeters;
  const pos = drawnPositionsAt(jd);
  const out: Candidate[] = [];
  for (const p of solarPlacements(eye, jd, f)) {
    let rel = p.rel;
    let radiusM = p.radius * auM;
    let unit = auM;
    if ((p.id === "Earth" || p.id === "Moon") && f.earthMoonWeight >= 0.5) {
      rel = tree.relative(eye, pos.bodies.get(p.id)!, jd, "EARTH");
      radiusM = BODY_TABLE[p.id].radiusKm * kmM;
      unit = kmM;
    } else if (p.alpha <= MIN_ALPHA) continue;
    if (p.id === standingOn) continue;
    const distance = length(rel) * unit;
    if (distance === 0) continue;
    out.push({ id: p.id, direction: normalize(rel), angularRadius: Math.asin(Math.min(1, radiusM / distance)), distance, labelled: true });
  }
  return out;
}

/** What the last frame drew, for turning a tap into a ray (ARCHITECTURE 4.9: on the tap only, never per frame). */
const MPC_IN_M = MPC_M;

export type Shown = {
  eye: Position;
  look: Vec3;
  /** null: ecliptic north. */
  up: Vec3 | null;
  fovDeg: number;
  width: number;
  height: number;
  jd: number;
  factors: SolarFactors;
  standingOnEarth: boolean;
  /** The world stood on, if any (U2: any world; `standingOnEarth` stays for what is the Earth's alone). */
  standingOn?: string | null;
  anchorDistanceM: number;
  /** How much larger than life the Moon is drawn from the ground (ARCHITECTURE 4.5); 1 or absent: true size. */
  moonGround?: number;
  /** The gradient sky was drawn (ARCHITECTURE 5.6). */
  skyGradient?: boolean;
  /** The ground sky was drawn by `scattering` (ARCHITECTURE 5.6; mid and high tiers). */
  skyScattering?: boolean;
  /** The Earth's air was drawn from space by `scattering`. */
  earthAir?: boolean;
  /** V1: the surface maps on screen (render/surfaces.ts), each with the class the data manifest gives it (ARCHITECTURE 6.6). */
  surfaces?: readonly { id: string; tag: "real" | "model" | "illustration"; why: string }[];
  /**
   * V2 (V2-DESIGN D11): the worlds whose point is drawn on a brightness formula packages/sky flags as continued past
   * its published range (a Model).
   */
  brightnessExtrapolated?: readonly string[];
  /** V1: the low tier's haze over the Earth, drawn where the scattering shell is not (an Illustration). */
  earthHaze?: boolean;
  /** Stars of the home file were drawn. */
  starsShown?: boolean;
  /** U4: the galaxies drawn, for picking; "placesModel" when some are placed by their redshift away from home. */
  galaxySky?: GalaxySky;
  galaxies?: "real" | "placesModel";
  /** U4: the edge of the observable universe is drawn (a Model). */
  universeEdge?: boolean;
  /** U4: the Sun's lap round the centre of the Galaxy drawn, with home marked on it (under deep time the Sun's place there is a Model). */
  sunLap?: boolean;
  /** U4: the Milky Way model drawn (a Model, ARCHITECTURE 9). */
  milkyWay?: boolean;
  /** U3: exoplanet orbits drawn (an Illustration, ARCHITECTURE 9). */
  exoplanets?: boolean;
  /** U3: deep time, years (ARCHITECTURE 3.2); planets and moons are hidden while it is not zero. */
  deepYears?: number;
  /** U3: a star drawn at its true width shows its radius, with this tag (SPEC-SKY 3.7). */
  starDisc?: "model" | "illustration" | null;
  /** U3: the tile sky drawn, for picking stars. */
  starSky?: StarSky;
  /** U3: the stars drawn were the tiles of both catalogues, not the home file. */
  starTiles?: boolean;
  /** U3: stars brighter than the limit left out because nobody knows where they are (ARCHITECTURE 9.2). */
  starsNoDistance?: number;
  /** In Fly: the speed of the last step, in units of the speed of light (ARCHITECTURE 6.6). */
  speedC?: number;
  /** The lesson's overlays on screen (ARCHITECTURE 6.3). */
  overlays?: readonly string[];
  /** The eye is still adjusting (ARCHITECTURE 5.5): its speed is compressed, an Illustration. */
  adapting?: boolean;
  /** U5: the tier in use, for how many asteroids are drawn. */
  tier?: "low" | "mid" | "high";
  /** U5: the asteroids drawn, and their tag (world/asteroids.ts beltState). */
  asteroids?: "approximate" | "illustration";
  /** U5: the comets drawn: heads (Real data, approximate), tails (Illustration), the Perseids' stream (Illustration). */
  comets?: { heads: boolean; tails: boolean; stream: boolean; orbits?: boolean };
};
export const shown: { current: Shown | null } = { current: null };

/** The ray (ecliptic axes, unit) through the pixel (x, y) from the top-left, for a camera aimed as `setAim` aims it. */
export function screenRay(look: Vec3, up: Vec3 | null, fovDeg: number, width: number, height: number, x: number, y: number): Vec3 {
  const f = normalize(look);
  let right = cross(f, up ?? vec3(0, 0, 1));
  if (length(right) < 1e-12) right = cross(f, Math.abs(f.x) < 0.9 ? vec3(1, 0, 0) : vec3(0, 1, 0));
  right = normalize(right);
  const u = cross(right, f);
  const tanH = Math.tan(((fovDeg / 2) * Math.PI) / 180);
  const nx = ((2 * x) / width - 1) * tanH * (width / height);
  const ny = (1 - (2 * y) / height) * tanH;
  return normalize(add(f, add(scale(right, nx), scale(u, ny))));
}

/** A tap at (x, y): what it hit, as the menu's target, and how far that is from the eye in metres. */
export function tapTarget(s: Shown, x: number, y: number, radiusPx: number): { target: MenuTarget; distanceM: number } {
  const ray = screenRay(s.look, s.up, s.fovDeg, s.width, s.height, x, y);
  const pixelsPerRadian = s.height / 2 / Math.tan(((s.fovDeg / 2) * Math.PI) / 180);
  const pos = drawnPositionsAt(s.jd);
  // Inside the Solar System the reference plane is the plane of the planets, through the Sun.
  const auM = tree.get("SOLAR").unitMeters;
  const planeHeightM = tree.relative(pos.bodies.get("Sun")!, s.eye, s.jd, "SOLAR").z * auM;
  // Under deep time only the Sun of the Solar System is drawn, so only the Sun can be tapped (ARCHITECTURE 3.2).
  const candidates = bodyCandidates(s.eye, s.jd, { ...s.factors, pixelsPerRadian }, s.standingOn ?? s.standingOnEarth).filter((c) => !s.deepYears || c.id === "Sun");
  const hit = pick(ray, candidates, { radiusPx, pixelsPerRadian, anchorDistanceM: s.anchorDistanceM, planeHeightM });
  if (hit.kind === "point") {
    // U3: nothing of the Solar System there; a star, if one is drawn within reach of the tap.
    const star = s.starSky ? pickStar(s.starSky, ray, radiusPx / pixelsPerRadian) : null;
    if (star) {
      const o = tree.toFrame(s.eye, "LOCAL", s.jd);
      const c = starCard(star, [o.x, o.y, o.z], s.jd);
      return { target: { kind: "star", ref: star }, distanceM: (c.distanceLy / PC_LY) * tree.get("LOCAL").unitMeters };
    }
    // U4: a galaxy, if the map is drawn and one is within reach of the tap.
    if (s.galaxySky) {
      // The ray is in the ecliptic axes every frame but a turning site shares (ARCHITECTURE 4.1), as pickStar takes it.
      const g = pickGalaxy(s.galaxySky, [ray.x, ray.y, ray.z], radiusPx / pixelsPerRadian);
      if (g !== null) return { target: { kind: "galaxy", index: g }, distanceM: s.galaxySky.dist[g]! * MPC_IN_M };
    }
    // U5: a named asteroid, if the asteroids are drawn and one is within reach of the tap.
    if (s.asteroids) {
      const f = asteroidFile();
      const info = asteroidInfo();
      if (f && info) {
        const sunEye = tree.relative(s.eye, pos.bodies.get("Sun")!, s.jd, "SOLAR");
        const named = info.named.filter((x) => x.index < ASTEROIDS_PER_TIER[s.tier ?? "low"] && beltState(f, s.jd).classes.includes(x.cls));
        const places = sharedBeltPlaces(f).at(s.jd, f.count);
        const k = pickNamed(ray, named, places, sunEye, radiusPx / pixelsPerRadian);
        if (k !== null) return { target: { kind: "asteroid", index: k }, distanceM: length(relOf(places, k, sunEye)) * auM };
      }
    }
    // U5: a comet's head, if the comets are drawn and one is within reach of the tap.
    if (s.comets?.heads) {
      const sunEye = tree.relative(s.eye, pos.bodies.get("Sun")!, s.jd, "SOLAR");
      const id = pickComet(ray, s.jd, sunEye, radiusPx / pixelsPerRadian);
      if (id) return { target: { kind: "comet", id }, distanceM: length(add(sunEye, cometHelio(cometRow(id)!, s.jd))) * auM };
    }
    return { target: hit, distanceM: hit.distanceM };
  }
  if (hit.id !== "Earth") {
    // Another world that turns: where on it, as drawn (Land here). A tap beside it takes the nearest point of its rim.
    const c = candidates.find((x) => x.id === hit.id);
    if (!c || !isBodyId(hit.id) || rotationSource(hit.id) === null) return { target: { kind: "body", id: hit.id }, distanceM: hit.distance };
    const centre = scale(c.direction, c.distance);
    const drawnM = c.distance * Math.sin(c.angularRadius);
    const id = hit.id;
    const surface = worldSurface(id, ray, centre, drawnM, s.jd) ?? surfaceLatLon(id, sub(scale(ray, Math.max(0, dot(ray, centre))), centre), s.jd);
    return { target: { kind: "body", id, surface }, distanceM: hit.distance };
  }
  // The Earth: where on it, for "Look from here". A tap beside a small globe takes the nearest point of its rim.
  const kmM = tree.get("EARTH").unitMeters;
  const centre = scale(tree.relative(s.eye, pos.bodies.get("Earth")!, s.jd, "EARTH"), kmM);
  const q = earthOrientation(s.jd);
  const surface = earthSurface(ray, centre, BODY_RADIUS_KM.Earth * kmM, q) ?? surfaceAt(sub(scale(ray, Math.max(0, dot(ray, centre))), centre), q);
  return { target: { kind: "body", id: "Earth", surface }, distanceM: hit.distance };
}
