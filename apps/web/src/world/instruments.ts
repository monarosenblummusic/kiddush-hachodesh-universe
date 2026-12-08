/**
 * The instruments of ARCHITECTURE 6.3 (U2 item 9), pure apart from the cached ephemeris: the ruler, trails, the
 * card, Ride along, the shadow cones and the telescope's star limit (ARCHITECTURE 5.5).
 */
import { add, cross, dot, length, normalize, scale, sub, vec3, type Position, type Vec3 } from "@khu/frames";
import { BODY_TABLE, bodyTag, isBodyId, solarPosition, type BodyId } from "@khu/ephemeris";
import { MOONS, shadowCones } from "@khu/sky";
import { drawnPositionsAt, tree } from "./world.ts";
import { threadHome } from "./hud.ts";

const C_M_S = 299_792_458;
const kmM = () => tree.get("EARTH").unitMeters;

/** The ruler: from where you stand, the angle between two things and the distance between them. */
export function measure(eye: Position, a: Position, b: Position, jd: number): { angleDeg: number; distanceM: number } {
  const da = tree.relative(eye, a, jd, "EARTH");
  const db = tree.relative(eye, b, jd, "EARTH");
  const angleDeg = (Math.atan2(length(cross(da, db)), dot(da, db)) * 180) / Math.PI;
  return { angleDeg, distanceM: length(sub(db, da)) * kmM() };
}

/**
 * A trail: the body's place relative to `anchor` at `n` instants across `spanDays` centred on `jd`, in AU on the
 * J2000 ecliptic. Computed from the ephemeris, not recorded, so it works backwards and a lesson can assert it.
 */
export function trail(id: BodyId, anchor: BodyId, jd: number, spanDays: number, n: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = jd + spanDays * (i / (n - 1) - 0.5);
    return sub(solarPosition(id, t), solarPosition(anchor, t));
  });
}
/** A trail's span: a year, or two laps for a moon traced about its own planet, so its shape shows (U2-AUDIT S3). */
export const TRAIL_DAYS = 365.25;
export const TRAIL_POINTS = 361;
/** The Moon's sidereal month, days (NASA NSSDC Moon fact sheet). */
const MOON_SIDEREAL_DAYS = 27.321661;

export function trailSpanDays(id: BodyId, anchor: BodyId): number {
  if (BODY_TABLE[id].kind !== "moon" || BODY_TABLE[id].parent !== anchor) return TRAIL_DAYS;
  if (id === "Moon") return 2 * MOON_SIDEREAL_DAYS;
  const row = (MOONS as Readonly<Record<string, { LRate: number }>>)[id];
  return row ? Math.min(TRAIL_DAYS, (2 * 360) / Math.abs(row.LRate)) : TRAIL_DAYS;
}

export type Fact = { key: "radius" | "fromYou" | "lightFromYou" | "fromHome" | "fromSun"; value: number; tag: "real" | "real-approx" | "model" | "illustration" };

/** The card: the facts of a body, each with its tag (JOURNEYS 2.2). Distances in metres, times in seconds. */
export function bodyCard(id: BodyId, eye: Position, jd: number): Fact[] {
  const place = bodyTag(id, jd).tag;
  const at: Position = { frame: "SOLAR", ...solarPosition(id, jd) };
  const fromYou = length(tree.relative(eye, at, jd, "EARTH")) * kmM();
  const facts: Fact[] = [
    { key: "radius", value: BODY_TABLE[id].radiusKm * 1000, tag: "real" },
    { key: "fromYou", value: fromYou, tag: place },
    { key: "lightFromYou", value: fromYou / C_M_S, tag: place },
    { key: "fromHome", value: threadHome(at, jd).distanceM, tag: place },
  ];
  if (id !== "Sun") facts.push({ key: "fromSun", value: length(sub(solarPosition(id, jd), solarPosition("Sun", jd))) * tree.get("SOLAR").unitMeters, tag: place });
  return facts;
}

/** Ride along: the orbit angles that put the eye behind the body and a little above, looking where it is going. */
export const RIDE_LIFT = 0.15; // radians above the line of travel
export function rideAngles(id: BodyId, jd: number): { azimuth: number; elevation: number } {
  const v = normalize(sub(solarPosition(id, jd + 0.01), solarPosition(id, jd - 0.01)));
  const back = scale(v, -1);
  return { azimuth: Math.atan2(back.y, back.x), elevation: Math.max(-1.4, Math.min(1.4, Math.asin(back.z) + RIDE_LIFT)) };
}

/** Shadow cones (`sky.shadowCones`): generator lines of the umbra (rim to tip) and of the penumbra (rim outward). */
export function coneLines(sun: Vec3, body: Vec3, rSunKm: number, rBodyKm: number, lines = 12): { umbra: [Vec3, Vec3][]; penumbra: [Vec3, Vec3][] } {
  const axis = sub(body, sun);
  const d = length(axis);
  const u = normalize(axis);
  const c = shadowCones(rSunKm, rBodyKm, d);
  let p = cross(u, vec3(0, 0, 1));
  if (length(p) < 1e-9) p = cross(u, vec3(1, 0, 0));
  p = normalize(p);
  const q = cross(u, p);
  const L = c.umbraLengthKm ?? rBodyKm * 200;
  const tip = add(body, scale(u, L));
  const tanP = Math.tan((c.penumbraHalfAngleDeg * Math.PI) / 180);
  const umbra: [Vec3, Vec3][] = [];
  const penumbra: [Vec3, Vec3][] = [];
  for (let i = 0; i < lines; i++) {
    const a = (2 * Math.PI * i) / lines;
    const out = add(scale(p, Math.cos(a)), scale(q, Math.sin(a)));
    const rim = add(body, scale(out, rBodyKm));
    umbra.push([rim, tip]);
    penumbra.push([rim, add(add(body, scale(u, 1.5 * L)), scale(out, rBodyKm + 1.5 * L * tanP))]);
  }
  return { umbra, penumbra };
}

/** The telescope (ARCHITECTURE 5.5): narrowing the 45° view N times gains 5·log10(N) magnitudes. */
export const NORMAL_FOV_DEG = 45;
export function telescopeGain(fovDeg: number): number {
  return Math.max(0, 5 * Math.log10(NORMAL_FOV_DEG / fovDeg));
}

/** Where a ruler end is now: a body where it is drawn, a point where it was put. */
export function rulerPosition(e: { body: string | null; point: Position | null }, jd: number): Position | null {
  if (e.point) return e.point;
  return e.body && isBodyId(e.body) ? (drawnPositionsAt(jd).bodies.get(e.body) ?? null) : null;
}
