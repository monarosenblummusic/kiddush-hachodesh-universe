/**
 * How worlds turn, and standing on them (ARCHITECTURE 4.6, U2 item 3).
 *
 * - `orientation(id, jd)`: body-fixed axes (x toward the prime meridian on the equator, z toward the north pole)
 *   to J2000 ecliptic axes. The Earth keeps `earthOrientation`. The Sun, Mercury, Venus, the Moon, Mars, the four
 *   giants and Pluto use astronomy-engine's `RotationAxis` (the IAU WGCCRE 2015 models). Every other moon keeps
 *   one face to its planet: x toward the planet, z along its orbit's pole (Model).
 * - `siteFrame`: a place to stand, built the way TOPO is built, on the sphere of the body's mean radius.
 * - Latitude is planetocentric and longitude is east of the prime meridian that `RotationAxis` uses.
 */
import * as A from "astronomy-engine";
import { cross, dot, normalize, quatConjugate, quatFromBasis, quatMultiply, quatRotate, scale, sub, add, vec3, type Frame, type FrameId, type Quaternion, type Vec3 } from "@khu/frames";
import { J2000 } from "@khu/time";
import { BODY_TABLE, bodyFrameId, position, type BodyId } from "./bodies.ts";
import { KM_PER_AU, earthOrientation } from "./index.ts";

const DEG = Math.PI / 180;
const time = (jd: number) => A.MakeTime(jd - J2000);
const EQJ_TO_ECL = A.Rotation_EQJ_ECL();
const eqjToEcl = (v: Vec3, t: A.AstroTime): Vec3 => {
  const r = A.RotateVector(EQJ_TO_ECL, new A.Vector(v.x, v.y, v.z, t));
  return vec3(r.x, r.y, r.z);
};

const LIBRARY = { Sun: A.Body.Sun, Mercury: A.Body.Mercury, Venus: A.Body.Venus, Moon: A.Body.Moon, Mars: A.Body.Mars, Jupiter: A.Body.Jupiter, Saturn: A.Body.Saturn, Uranus: A.Body.Uranus, Neptune: A.Body.Neptune, Pluto: A.Body.Pluto } as const;
const GIANTS = new Set<BodyId>(["Jupiter", "Saturn", "Uranus", "Neptune"]);

export type RotationSource = "earth" | "library" | "tidal";

/** Where a body's turning comes from, or null when nothing in the app models it. */
export function rotationSource(id: BodyId): RotationSource | null {
  if (id === "Earth") return "earth";
  if (id in LIBRARY) return "library";
  if (BODY_TABLE[id].kind === "moon") return "tidal";
  return null;
}

/** What standing there means (JOURNEYS 2.3): ground, the cloud tops of a giant, or nothing to stand on. */
export function groundKind(id: BodyId): "ground" | "cloudTops" | null {
  if (rotationSource(id) === null || id === "Sun") return null;
  return GIANTS.has(id) ? "cloudTops" : "ground";
}

/** Body-fixed axes to J2000 ecliptic axes. Throws for a body without a rotation model. */
export function orientation(id: BodyId, jd: number): Quaternion {
  const source = rotationSource(id);
  if (source === "earth") return earthOrientation(jd);
  if (source === "library") {
    const t = time(jd);
    const info = A.RotationAxis(LIBRARY[id as keyof typeof LIBRARY], t);
    const α = info.ra * 15 * DEG;
    const n = vec3(info.north.x, info.north.y, info.north.z);
    // The prime meridian is W east of the node where the body's equator crosses the J2000 equator (IAU).
    const node = vec3(-Math.sin(α), Math.cos(α), 0);
    const W = info.spin * DEG;
    const x = add(scale(node, Math.cos(W)), scale(cross(n, node), Math.sin(W)));
    const y = cross(n, x);
    return quatFromBasis(eqjToEcl(x, t), eqjToEcl(y, t), eqjToEcl(n, t));
  }
  if (source === "tidal") {
    const at = (t: number) => {
      const p = position(id, t);
      return vec3(p.x, p.y, p.z);
    };
    const r = at(jd);
    const x = normalize(scale(r, -1));
    const z = normalize(cross(r, sub(at(jd + 0.001), at(jd - 0.001))));
    // x is exactly toward the planet; z is the orbit's pole made square to it.
    const zz = normalize(sub(z, scale(x, dot(z, x))));
    return quatFromBasis(x, cross(zz, x), zz);
  }
  throw new Error(`no rotation model for ${id}`);
}

/** A unit vector from the centre through latitude and longitude, in body-fixed axes. */
const surfaceUp = (latDeg: number, lonDeg: number): Vec3 => {
  const φ = latDeg * DEG;
  const λ = lonDeg * DEG;
  return vec3(Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ));
};

/** East, north, up at a place, as body-fixed axes. */
function enuBasis(latDeg: number, lonDeg: number): Quaternion {
  const φ = latDeg * DEG;
  const λ = lonDeg * DEG;
  const east = vec3(-Math.sin(λ), Math.cos(λ), 0);
  const north = vec3(-Math.sin(φ) * Math.cos(λ), -Math.sin(φ) * Math.sin(λ), Math.cos(φ));
  return quatFromBasis(east, north, surfaceUp(latDeg, lonDeg));
}

/** Latitude and longitude (degrees, east positive, −180 to 180) of a direction from the body's centre (ecliptic axes). */
export function surfaceLatLon(id: BodyId, fromCentre: Vec3, jd: number): { latDeg: number; lonDeg: number } {
  const f = quatRotate(quatConjugate(orientation(id, jd)), fromCentre);
  return { latDeg: Math.atan2(f.z, Math.hypot(f.x, f.y)) / DEG, lonDeg: Math.atan2(f.y, f.x) / DEG };
}

/**
 * A place to stand (ARCHITECTURE 4.6): a child of the body's `BODY` frame, in metres, its origin on the sphere of
 * the body's mean radius and its axes east, north, up. `lonDeg` may follow time (the sunrise line).
 * The Earth is refused: TOPO and the Earth's sites keep the Earth's own model.
 */
export function siteFrame(frameId: FrameId, id: BodyId, latDeg: number, lonDeg: number | ((jd: number) => number)): Frame {
  if (id === "Earth" || groundKind(id) === null) throw new Error(`no place to stand on ${id}`);
  const lon = typeof lonDeg === "number" ? () => lonDeg : lonDeg;
  const radiusKm = BODY_TABLE[id].radiusKm;
  return {
    id: frameId,
    parent: bodyFrameId(id),
    unitMeters: 1,
    // The parent is in kilometres.
    originInParent: (jd) => quatRotate(orientation(id, jd), scale(surfaceUp(latDeg, lon(jd)), radiusKm)),
    rotationToParent: (jd) => quatMultiply(orientation(id, jd), enuBasis(latDeg, lon(jd))),
  };
}

/** Where a body is in SOLAR, AU, from the barycentre (a moon through its planet). Geometric. */
export function solarPosition(id: BodyId, jd: number): Vec3 {
  return solarAu(id, jd);
}

function solarAu(id: BodyId, jd: number): Vec3 {
  const p = position(id, jd);
  const parent = BODY_TABLE[id].parent;
  if (parent === null) return vec3(p.x, p.y, p.z);
  return add(solarAu(parent, jd), scale(vec3(p.x, p.y, p.z), 1 / KM_PER_AU));
}

/** The Sun's direction from a body (geometric), as a unit vector in the body's own axes. */
export function sunBodyFixed(id: BodyId, jd: number): Vec3 {
  const d = normalize(sub(solarAu("Sun", jd), solarAu(id, jd)));
  return quatRotate(quatConjugate(orientation(id, jd)), d);
}

/** Which way the world turns about its z axis: +1 counter-clockwise (forwards), −1 backwards. */
function spinSense(id: BodyId, jd: number): 1 | -1 {
  const q0 = orientation(id, jd);
  const q1 = orientation(id, jd + 0.001);
  const x0 = quatRotate(q0, vec3(1, 0, 0));
  const x1 = quatRotate(q1, vec3(1, 0, 0));
  return dot(cross(x0, x1), quatRotate(q0, vec3(0, 0, 1))) >= 0 ? 1 : -1;
}

/**
 * The longitude (degrees east) at `latDeg` where the Sun is rising at `jd`: the morning edge of day.
 * Where the Sun does not rise or set that day (polar day or night), the place on that latitude where the Sun
 * comes nearest the horizon in the morning (the hour-angle formula held at its limit).
 */
export function sunriseLongitude(id: BodyId, latDeg: number, jd: number): number {
  const s = sunBodyFixed(id, jd);
  const λs = Math.atan2(s.y, s.x);
  const δs = Math.atan2(s.z, Math.hypot(s.x, s.y));
  const c = -Math.tan(latDeg * DEG) * Math.tan(δs);
  const H = Math.acos(Math.max(-1, Math.min(1, c)));
  // The ground turns toward the Sun: on a forward-turning world the morning lies west of the noon meridian.
  const λ = λs - spinSense(id, jd) * H;
  return ((((λ / DEG + 180) % 360) + 360) % 360) - 180;
}

/**
 * A body's azimuth (from north through east, degrees 0–360) and altitude (degrees) seen from a site on any world:
 * geometric, from the surface point, no refraction. For a cue that faces a body off the Earth (U2-AUDIT B3).
 */
export function horizontalFrom(id: BodyId, latDeg: number, lonDeg: number, target: BodyId, jd: number): { az: number; alt: number } {
  const q = orientation(id, jd);
  const siteAu = add(solarAu(id, jd), scale(quatRotate(q, surfaceUp(latDeg, lonDeg)), BODY_TABLE[id].radiusKm / KM_PER_AU));
  const d = normalize(sub(solarAu(target, jd), siteAu));
  const enu = quatRotate(quatConjugate(quatMultiply(q, enuBasis(latDeg, lonDeg))), d);
  const az = (Math.atan2(enu.x, enu.y) / DEG + 360) % 360;
  return { az, alt: Math.asin(Math.max(-1, Math.min(1, enu.z))) / DEG };
}
