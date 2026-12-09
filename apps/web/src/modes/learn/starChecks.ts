/**
 * The check functions of Journeys 4 and 5 and of J1-AlphaCen (JOURNEYS 6; docs/reference/journeys_numbers.py
 * journey_4, journey_5). They read the same catalogue the sky draws its constellation figures from
 * (data/constellations.json, HYG v4.1 at J2000.0, LOCAL axes), named by HYG id (world/starCatalogue.ts).
 */
import { edayToHebrew } from "@khu/calendar";
import { constellationInfo } from "@khu/ephemeris";
import { length, sub, vec3, type Vec3 } from "@khu/frames";
import { PC_LY, apparentMagnitude, sunMagnitude } from "@khu/sky";
import { civilFromJd } from "@khu/time";
import { DIPPER, ORION, namedStar, orionSideways, starAt, type NamedStar } from "../../world/starCatalogue.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const DEG = Math.PI / 180;
/** Jerusalem's longitude, degrees east (ARCHITECTURE 3), for the day that begins there. */
const JER_LON_DEG = 35.2354;
const GROUPS: Record<string, readonly string[]> = { orion: Object.values(ORION), dipper: Object.values(DIPPER) };
const star = (id: Scalar): NamedStar => namedStar(String(id));
const num = (x: Scalar) => {
  if (typeof x !== "number") throw new Error("a number is needed");
  return x;
};
const cross = (a: Vec3, b: Vec3) => vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const angle = (a: Vec3, b: Vec3) => Math.atan2(length(cross(a, b)), a.x * b.x + a.y * b.y + a.z * b.z) / DEG;
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
const M_SUN = namedStar("Sun").absMag;

/** The largest change in the angle between any two stars of a group, seen from `obs` instead of the Sun. */
function figureChange(ids: readonly string[], obs: Vec3): number {
  const p = ids.map((id) => star(id).p);
  let worst = 0;
  for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++) worst = Math.max(worst, Math.abs(angle(sub(p[i]!, obs), sub(p[j]!, obs)) - angle(p[i]!, p[j]!)));
  return worst;
}

export const STAR_CHECKS: Record<string, Fn> = {
  /** The Sun's magnitude from `au` AU (SPEC-SKY 4). */
  "sky.sunMagnitude": (au) => sunMagnitude(num(au)),
  "catalog.distance": (id) => {
    const d = length(star(id).p);
    return { pc: d, ly: d * PC_LY };
  },
  /** Where the Sun stands as bright as magnitude `mag` (solve sky.apparentMagnitude(4.83, d) = mag). */
  "sky.sunDistanceForMagnitude": (mag) => {
    const pc = 10 ** ((num(mag) - M_SUN) / 5 + 1);
    return { pc, ly: pc * PC_LY };
  },
  /** How bright `target` (a HYG id or "Sun") looks from `from`. */
  "catalog.magnitudeFrom": (target, from) => {
    const t = star(target);
    const o = star(from).p;
    return apparentMagnitude(t.absMag, [t.p.x, t.p.y, t.p.z], [o.x, o.y, o.z]);
  },
  /** The constellation `target` stands in, seen from `from`: its name, and its RA (hours) and Dec (degrees) there. */
  "catalog.constellationFrom": (target, from) => {
    const c = constellationInfo(sub(star(target).p, star(from).p));
    return { name: c.name, raH: round(c.raH, 2), decDeg: round(c.decDeg, 1) };
  },
  /** The angle between `a` and `b`, seen from `from`. */
  "catalog.gapFrom": (a, b, from) => {
    const o = star(from).p;
    return angle(sub(star(a).p, o), sub(star(b).p, o));
  },
  /** How far `target` moves on the sky between the Sun and `from`. */
  "catalog.shiftFrom": (target, from) => {
    const p = star(target).p;
    return angle(p, sub(p, star(from).p));
  },
  /** The angle between `a` and `b` from the Sun, `years` after J2000.0 (straight-line motion, sky.starPosition). */
  "catalog.gapAt": (a, b, years) => {
    return angle(starAt(star(a), num(years)), starAt(star(b), num(years)));
  },
  /** The nearest and farthest star of a group, light-years, and their ratio. */
  "catalog.depth": (group) => {
    const d = GROUPS[String(group)]!.map((id) => length(star(id).p) * PC_LY);
    const near = Math.min(...d);
    const far = Math.max(...d);
    return { near, far, ratio: far / near };
  },
  /** Step `ly` light-years sideways: the largest change in the angle between any two stars of the group. */
  "catalog.figureChange": (group, ly) => {
    const d = orionSideways();
    const pc = num(ly) / PC_LY;
    return figureChange(GROUPS[String(group)]!, vec3(d.x * pc, d.y * pc, d.z * pc));
  },
  /** The day at home whose light reaches `id` at the moment `jd` (journey_4, J4-seen-date). */
  "catalog.seenDate": (id, jd) => {
    const seen = num(jd) - length(star(id).p) * PC_LY * 365.25;
    const c = civilFromJd(seen);
    const h = edayToHebrew(Math.floor(seen + JER_LON_DEG / 360 - 347996.25));
    const p = (n: number) => String(n).padStart(2, "0");
    return { civil: `${c.year}-${p(c.month)}-${p(c.day)}`, hebrew: `${h.y}-${h.m}-${h.d}` };
  },
};
