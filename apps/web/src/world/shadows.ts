/**
 * Shadows of round bodies, exact geometry (ARCHITECTURE 5.7): how much of the Sun's disc a lit point sees, and which
 * bodies may hide it. The body shader (render/materials/eclipse.ts) runs the same formula per pixel; this is its
 * twin on the CPU, so the picture and the numbers can be checked against each other and against the catalogue.
 */
import { length, sub, type Position, type Vec3 } from "@khu/frames";
import { BODY_IDS, BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { EARTH_SHADOW_RADIUS_KM, discOverlap, shadowAt } from "@khu/sky";
import { tree } from "./world.ts";

export type Occulter = { id: BodyId; centre: Vec3; radiusKm: number };
/** The shader takes at most this many occulters per body per frame. */
export const MAX_OCCULTERS = 4;

const dotv = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;

/** The share of the Sun's disc seen from `point` (0 inside an umbra, 1 in full sunlight). All in one unit. */
export function sunVisible(point: Vec3, sun: Vec3, rSun: number, occulters: readonly { centre: Vec3; radiusKm: number }[]): number {
  const toSun = sub(sun, point);
  const dSun = length(toSun);
  const thetaS = Math.asin(Math.min(1, rSun / dSun));
  let seen = 1;
  for (const o of occulters) {
    const toOcc = sub(o.centre, point);
    const dOcc = length(toOcc);
    if (dOcc <= o.radiusKm || dOcc >= dSun || dotv(toOcc, toSun) <= 0) continue;
    const thetaO = Math.asin(o.radiusKm / dOcc);
    const sep = Math.acos(Math.max(-1, Math.min(1, dotv(toOcc, toSun) / (dOcc * dSun))));
    seen *= 1 - discOverlap(thetaS, thetaO, sep).obscuration;
  }
  return seen;
}

/** Bodies that may shadow `receiver`: the Earth and the Moon each other; a planet and its moons; moons of one planet each other. */
export function shadowCandidates(receiver: BodyId): BodyId[] {
  const row = BODY_TABLE[receiver];
  if (receiver === "Earth") return ["Moon"];
  if (receiver === "Moon") return ["Earth"];
  if (row.kind === "moon" && row.parent) return [row.parent, ...BODY_IDS.filter((b) => b !== receiver && BODY_TABLE[b].parent === row.parent)];
  return BODY_IDS.filter((b) => BODY_TABLE[b].parent === receiver);
}

/** The radius that casts a body's shadow: the Earth's is enlarged for its air on the Moon (decision S11, Danjon). */
export const shadowRadiusKm = (occulter: BodyId, receiver: BodyId): number =>
  occulter === "Earth" && receiver === "Moon" ? EARTH_SHADOW_RADIUS_KM : BODY_TABLE[occulter].radiusKm;

/**
 * Up to four occulters whose penumbra reaches the receiver now (sky.shadowAt), deepest first, with centres relative
 * to the receiver's centre in km. `at` gives a body's position (the frame loop passes the drawn positions).
 */
export function occultersFor(receiver: BodyId, jd: number, at: (id: BodyId) => Position | undefined): { sun: Vec3; occulters: Occulter[] } | null {
  const r = at(receiver);
  const s = at("Sun");
  if (!r || !s) return null;
  const sun = tree.relative(r, s, jd, "EARTH");
  const rR = BODY_TABLE[receiver].radiusKm;
  const rS = BODY_TABLE.Sun.radiusKm;
  const found: { o: Occulter; depth: number }[] = [];
  for (const id of shadowCandidates(receiver)) {
    const p = at(id);
    if (!p) continue;
    const centre = tree.relative(r, p, jd, "EARTH");
    const radiusKm = shadowRadiusKm(id, receiver);
    const toSun = [sun.x, sun.y, sun.z] as const;
    const sh = shadowAt(toSun, rS, [centre.x, centre.y, centre.z], radiusKm, [0, 0, 0]);
    if (sh.behind <= 0 || sh.offAxis > sh.penumbraRadius + rR) continue;
    found.push({ o: { id, centre, radiusKm }, depth: sh.penumbraRadius + rR - sh.offAxis });
  }
  found.sort((a, b) => b.depth - a.depth);
  return { sun, occulters: found.slice(0, MAX_OCCULTERS).map((f) => f.o) };
}
