/**
 * What the eye sees, for adaptation (ARCHITECTURE 5.5): every body in view with its light at the eye, the sky of the
 * world stood on, and the sunlit ground. render/exposure.ts turns this into the adaptation luminance.
 */
import { add, cross, dot, length, normalize, quatConjugate, quatRotate, scale, sub, vec3, type Position, type Quaternion, type Vec3 } from "@khu/frames";
import { BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { AU_KM, bodyMagnitude, discOverlap, magnitudeToLux, moonMagnitude, planetMagnitude, starRadius, sunMagnitude, type PlanetName } from "@khu/sky";
import { PC_M } from "@khu/frames";
import { starPositionPc, type NearStar } from "../world/nearStars.ts";
import { occultersFor, sunVisible } from "../world/shadows.ts";
import { drawnPositionsAt, tree } from "../world/world.ts";
import { starLimitMag } from "../world/sky.ts";
import { SCATTERING } from "../world/scattering.ts";
import { EYE_HEIGHT_M } from "../world/observer.ts";
import { L_DARK, luminanceForLimit, viewSolidAngle, type EyeScene, type Source } from "./exposure.ts";

const DEG = Math.PI / 180;
/** Visual geometric albedo of the planets (NASA NSSDC planetary fact sheets, read 8 December 2026): their sunlit ground. */
export const PLANET_ALBEDO: Partial<Record<BodyId, number>> = {
  Mercury: 0.142, Venus: 0.689, Earth: 0.434, Mars: 0.17, Jupiter: 0.538, Saturn: 0.499, Uranus: 0.488, Neptune: 0.442,
};
const PLANETS = new Set<string>(["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]);
/** A body eases into the count over this much beyond its edge, so nothing jumps as it enters the view. */
const EDGE_RAD = 1 * DEG;

export type EyeView = {
  eye: Position;
  jd: number;
  look: Vec3;
  fovDeg: number;
  aspect: number;
  heightPx: number;
  /** The world stood on, and its east-north-up axes, when standing. */
  standingOn: BodyId | null;
  enuToEcliptic: Quaternion | null;
  /** U3: the nearest stars, and the eye in LOCAL parsecs, so a star you stand beside sets the eye as the Sun does. */
  stars?: readonly NearStar[];
  eyePc?: [number, number, number];
  /**
   * Phase 4b (U2-A22, flag P4b-A4): the Earth's air is drawn by scattering, so the eye adapts to that computed sky as it
   * fills the view. Without it (the gradient tier, and every test written before), the sky term is Phase 3's.
   */
  air?: "scattering";
};

const R_SUN_PC = 695_700_000 / PC_M;

const ramp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * The light of one body at the eye, lux, and whether packages/sky flags its formula as continued past its published
 * range (V2-DESIGN D4, D11); null where no brightness rule applies (no albedo, a spacecraft).
 */
export function brightnessAt(id: BodyId, toBody: Vec3, toSun: Vec3): { lux: number; extrapolated: boolean } | null {
  const dKm = length(toBody);
  if (id === "Sun") return { lux: magnitudeToLux(sunMagnitude(dKm / AU_KM)), extrapolated: false };
  const sunFromBody = sub(toSun, toBody);
  const rAu = length(sunFromBody) / AU_KM;
  const alphaDeg = (Math.acos(Math.max(-1, Math.min(1, dot(normalize(sunFromBody), normalize(vec3(-toBody.x, -toBody.y, -toBody.z)))))) / DEG);
  if (PLANETS.has(id)) {
    const b = planetMagnitude(id as PlanetName, { rAu, dAu: dKm / AU_KM, alphaDeg });
    return { lux: magnitudeToLux(b.v), extrapolated: b.extrapolated };
  }
  if (id === "Moon") {
    const b = moonMagnitude(rAu, dKm, alphaDeg);
    return { lux: magnitudeToLux(b.v), extrapolated: b.extrapolated };
  }
  const albedo = BODY_TABLE[id].albedo;
  if (albedo === null) return null;
  return { lux: magnitudeToLux(bodyMagnitude(albedo, BODY_TABLE[id].radiusKm, rAu, dKm / AU_KM, alphaDeg)), extrapolated: false };
}

/** The light of one body at the eye, lux; null where no brightness rule applies (no albedo, a spacecraft). */
export function luxAt(id: BodyId, toBody: Vec3, toSun: Vec3): number | null {
  return brightnessAt(id, toBody, toSun)?.lux ?? null;
}

/**
 * V2-DESIGN D7: the share of the Sun's disc not covered by any world nearer than it, seen from the eye (true sizes).
 * The product over the worlds of 1 − their overlap's obscuration (@khu/sky discOverlap).
 */
export function sunSeen(sunDir: Vec3, sunAngR: number, sunDist: number, worlds: readonly { dir: Vec3; angR: number; dist: number }[]): number {
  let seen = 1;
  for (const w of worlds) {
    if (!(w.dist < sunDist)) continue;
    const sep = Math.acos(Math.max(-1, Math.min(1, dot(sunDir, w.dir))));
    seen *= 1 - discOverlap(sunAngR, w.angR, sep).obscuration;
    if (seen <= 0) return 0;
  }
  return seen;
}

function sunSeenFrom(v: EyeView, bodies: ReturnType<typeof drawnPositionsAt>["bodies"], toSun: Vec3, sunRho: number): number {
  const worlds: { dir: Vec3; angR: number; dist: number }[] = [];
  const sunDir = normalize(toSun);
  const sunDist = length(toSun);
  for (const [id, at] of bodies) {
    if (id === "Sun" || id === "Voyager1") continue;
    const to = tree.relative(v.eye, at, v.jd, "EARTH");
    const d = length(to);
    const R = BODY_TABLE[id].radiusKm;
    if (!(d > R) || d >= sunDist) continue;
    const angR = Math.asin(R / d);
    // Only a world within the Sun's reach on the sky can cover it.
    if (dot(normalize(to), sunDir) < Math.cos(angR + sunRho)) continue;
    worlds.push({ dir: normalize(to), angR, dist: d });
  }
  return worlds.length ? sunSeen(sunDir, sunRho, sunDist, worlds) : 1;
}

/** The scene the eye adapts to. */
/** How much of the Sun the point of `id` nearest the eye sees (1: all; 0: in an umbra). */
function eclipseFactor(id: BodyId, dirToBody: Vec3, jd: number, bodies: ReturnType<typeof drawnPositionsAt>["bodies"]): number {
  const o = occultersFor(id, jd, (b) => bodies.get(b));
  if (!o || o.occulters.length === 0) return 1;
  const R = BODY_TABLE[id].radiusKm;
  return sunVisible(vec3(-dirToBody.x * R, -dirToBody.y * R, -dirToBody.z * R), o.sun, BODY_TABLE.Sun.radiusKm, o.occulters);
}

/** The view is sampled on this grid for the computed sky (columns × rows). */
const SKY_COLS = 5;
const SKY_ROWS = 3;
/** A direction below this height is read as the sky just above the horizon: the ground's light is the sky's, kept simple. */
const LOW_SIN = Math.sin(1 * DEG);
let skyCache: { key: string; value: number } | null = null;

/**
 * The computed sky's mean luminance (cd/m², Y) over the view: what the eye on the Earth's ground adapts to when the
 * scattering air is drawn (ARCHITECTURE 5.5, 5.6). Directions in east-north-up axes. Cached on the rounded Sun, look and
 * view, so a still picture costs nothing.
 */
export function computedSkyLuminance(lookEnu: Vec3, sunEnu: Vec3, fovDeg: number, aspect: number): number {
  const key = [sunEnu.x, sunEnu.y, sunEnu.z].map((x) => x.toFixed(3)).join(",") + ";" + [lookEnu.x, lookEnu.y, lookEnu.z].map((x) => x.toFixed(2)).join(",") + `;${fovDeg.toFixed(0)};${aspect.toFixed(2)}`;
  if (skyCache?.key === key) return skyCache.value;
  const f = normalize(lookEnu);
  const up0 = Math.abs(f.z) > 0.999 ? vec3(0, 1, 0) : vec3(0, 0, 1);
  const right = normalize(cross(f, up0));
  const up = cross(right, f);
  const tv = Math.tan((fovDeg * DEG) / 2);
  const th = tv * aspect;
  let sum = 0;
  for (let i = 0; i < SKY_COLS; i++)
    for (let j = 0; j < SKY_ROWS; j++) {
      const u = (2 * (i + 0.5)) / SKY_COLS - 1;
      const w = (2 * (j + 0.5)) / SKY_ROWS - 1;
      let d = normalize(add(f, add(scale(right, u * th), scale(up, w * tv))));
      if (d.z < LOW_SIN) {
        const hz = Math.hypot(d.x, d.y) || 1;
        const c = Math.sqrt(1 - LOW_SIN * LOW_SIN);
        d = vec3((d.x / hz) * c, (d.y / hz) * c, LOW_SIN);
      }
      const L = SCATTERING.skyLuminance(d, sunEnu, EYE_HEIGHT_M);
      sum += 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
    }
  const value = sum / (SKY_COLS * SKY_ROWS);
  skyCache = { key, value };
  return value;
}

export function eyeScene(v: EyeView): EyeScene & { sunAltDeg: number | null; skyRule: number; sunSeen: number } {
  const viewSr = viewSolidAngle(v.fovDeg, v.aspect);
  const vRad = v.fovDeg * DEG;
  const hRad = 2 * Math.atan(Math.tan(vRad / 2) * v.aspect);
  const halfDiag = Math.atan(Math.hypot(Math.tan(vRad / 2), Math.tan(hRad / 2)));
  const pxPerRad = v.heightPx / 2 / Math.tan(vRad / 2);
  const look = normalize(v.look);
  const zenith = v.enuToEcliptic ? quatRotate(v.enuToEcliptic, vec3(0, 0, 1)) : null;
  const bodies = drawnPositionsAt(v.jd).bodies;
  const toSun = tree.relative(v.eye, bodies.get("Sun")!, v.jd, "EARTH");
  const sunAltDeg = zenith ? Math.asin(Math.max(-1, Math.min(1, dot(normalize(toSun), zenith)))) / DEG : null;

  const sources: Source[] = [];
  let sunSeenNow = 1;
  for (const [id, at] of bodies) {
    if (id === v.standingOn || id === "Voyager1") continue;
    const to = id === "Sun" ? toSun : tree.relative(v.eye, at, v.jd, "EARTH");
    const d = length(to);
    const R = BODY_TABLE[id].radiusKm;
    if (d <= R) continue;
    const rho = Math.asin(R / d);
    const dir = normalize(to);
    const sep = Math.acos(Math.max(-1, Math.min(1, dot(dir, look))));
    let inView = ramp((halfDiag + rho + EDGE_RAD - sep) / (2 * rho + EDGE_RAD));
    // From the ground, what is below the horizon is hidden by it.
    if (zenith) inView *= ramp((Math.asin(Math.max(-1, Math.min(1, dot(dir, zenith)))) + rho) / (2 * rho + EDGE_RAD));
    if (inView <= 0) continue;
    let lux = luxAt(id, to, toSun);
    if (lux === null || !(lux > 0)) continue;
    // A body in another's shadow sends only the sunlight that reaches it (U2-AUDIT S2): the same factor the shader
    // draws, taken at the middle of the disc you see.
    if (id !== "Sun") lux *= eclipseFactor(id, dir, v.jd, bodies);
    // V2 (V2-DESIGN D7, RN5): in space, a Sun covered by a nearer world sends only what of it shows. From a world's
    // ground the air and the horizon already govern the Sun, and the tested ground views keep their eye.
    else if (v.standingOn === null) {
      sunSeenNow = sunSeenFrom(v, bodies, to, rho);
      lux *= sunSeenNow;
    }
    if (!(lux > 0)) continue;
    const discSr = 2 * Math.PI * (1 - Math.cos(rho));
    sources.push({ id, lux, sizePx: 2 * rho * pxPerRad, share: Math.min(1, discSr / viewSr), inView });
  }

  // The nearest stars (U3), each a disc of its radius (SPEC-SKY 3.7) or a point, by the same rule as the bodies.
  // LOCAL has the ecliptic axes of the EARTH frame, so directions compare directly.
  if (v.stars && v.eyePc) {
    const [ex, ey, ez] = v.eyePc;
    for (const s of v.stars) {
      const q = starPositionPc(s, v.jd);
      const to = vec3(q[0] - ex, q[1] - ey, q[2] - ez);
      const d = length(to);
      const R = starRadius(s.absMag, s.bv) * R_SUN_PC;
      if (!(d > R)) continue;
      const rho = Math.asin(R / d);
      const dir = normalize(to);
      const sep = Math.acos(Math.max(-1, Math.min(1, dot(dir, look))));
      let inView = ramp((halfDiag + rho + EDGE_RAD - sep) / (2 * rho + EDGE_RAD));
      if (zenith) inView *= ramp((Math.asin(Math.max(-1, Math.min(1, dot(dir, zenith)))) + rho) / (2 * rho + EDGE_RAD));
      if (inView <= 0) continue;
      const lux = magnitudeToLux(s.absMag + 5 * Math.log10(d / 10));
      const discSr = 2 * Math.PI * (1 - Math.cos(rho));
      sources.push({ id: `star:${s.source}:${s.id}`, lux, sizePx: 2 * rho * pxPerRad, share: Math.min(1, discSr / viewSr), inView });
    }
  }

  // The Earth's air (ARCHITECTURE 5.6): the twilight model's sky, which counts whole since you stand inside it. Its
  // brightness above the dark sky's, which the dark-adapted eye already counts, so the limit is Phase 3's exactly.
  const skyRule = v.standingOn === "Earth" && sunAltDeg !== null ? luminanceForLimit(starLimitMag(sunAltDeg)) - L_DARK : 0;
  // Phase 4b (U2-A22): where the scattering air is drawn, the eye adapts to it instead. Which stars show keeps skyRule
  // (P4b-A4): the computed sky may change how the picture looks, never what is counted as visible.
  const skyLuminance =
    v.air === "scattering" && v.standingOn === "Earth" && v.enuToEcliptic
      ? computedSkyLuminance(quatRotate(quatConjugate(v.enuToEcliptic), look), quatRotate(quatConjugate(v.enuToEcliptic), toSun), v.fovDeg, v.aspect)
      : skyRule;
  // The sunlit ground of any other world. On the Earth the sky already sets the eye whenever the ground is sunlit.
  let ground: EyeScene["ground"] = null;
  if (v.standingOn && v.standingOn !== "Earth" && zenith && sunAltDeg !== null && sunAltDeg > 0) {
    const albedo = BODY_TABLE[v.standingOn].albedo ?? PLANET_ALBEDO[v.standingOn] ?? 0.12;
    const sunLux = magnitudeToLux(sunMagnitude(length(toSun) / AU_KM));
    const lookAlt = Math.asin(Math.max(-1, Math.min(1, dot(look, zenith))));
    ground = { luminance: (albedo / Math.PI) * sunLux * Math.sin(sunAltDeg * DEG), share: ramp(0.5 - lookAlt / vRad) };
  }
  return { sources, viewSr, skyLuminance, ground, sunAltDeg, skyRule, sunSeen: sunSeenNow };
}
