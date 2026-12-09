/**
 * What the eye sees, for adaptation (ARCHITECTURE 5.5): every body in view with its light at the eye, the sky of the
 * world stood on, and the sunlit ground. render/exposure.ts turns this into the adaptation luminance.
 */
import { dot, length, normalize, quatRotate, sub, vec3, type Position, type Quaternion, type Vec3 } from "@khu/frames";
import { BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { AU_KM, bodyMagnitude, magnitudeToLux, moonMagnitude, planetMagnitude, starRadius, sunMagnitude, type PlanetName } from "@khu/sky";
import { PC_M } from "@khu/frames";
import { starPositionPc, type NearStar } from "../world/nearStars.ts";
import { occultersFor, sunVisible } from "../world/shadows.ts";
import { drawnPositionsAt, tree } from "../world/world.ts";
import { starLimitMag } from "../world/sky.ts";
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
};

const R_SUN_PC = 695_700_000 / PC_M;

const ramp = (x: number) => Math.min(1, Math.max(0, x));

/** The light of one body at the eye, lux; null where no brightness rule applies (no albedo, a spacecraft). */
export function luxAt(id: BodyId, toBody: Vec3, toSun: Vec3): number | null {
  const dKm = length(toBody);
  if (id === "Sun") return magnitudeToLux(sunMagnitude(dKm / AU_KM));
  const sunFromBody = sub(toSun, toBody);
  const rAu = length(sunFromBody) / AU_KM;
  const alphaDeg = (Math.acos(Math.max(-1, Math.min(1, dot(normalize(sunFromBody), normalize(vec3(-toBody.x, -toBody.y, -toBody.z)))))) / DEG);
  if (PLANETS.has(id)) return magnitudeToLux(planetMagnitude(id as PlanetName, { rAu, dAu: dKm / AU_KM, alphaDeg }).v);
  if (id === "Moon") return magnitudeToLux(moonMagnitude(rAu, dKm, alphaDeg).v);
  const albedo = BODY_TABLE[id].albedo;
  if (albedo === null) return null;
  return magnitudeToLux(bodyMagnitude(albedo, BODY_TABLE[id].radiusKm, rAu, dKm / AU_KM, alphaDeg));
}

/** The scene the eye adapts to. */
/** How much of the Sun the point of `id` nearest the eye sees (1: all; 0: in an umbra). */
function eclipseFactor(id: BodyId, dirToBody: Vec3, jd: number, bodies: ReturnType<typeof drawnPositionsAt>["bodies"]): number {
  const o = occultersFor(id, jd, (b) => bodies.get(b));
  if (!o || o.occulters.length === 0) return 1;
  const R = BODY_TABLE[id].radiusKm;
  return sunVisible(vec3(-dirToBody.x * R, -dirToBody.y * R, -dirToBody.z * R), o.sun, BODY_TABLE.Sun.radiusKm, o.occulters);
}

export function eyeScene(v: EyeView): EyeScene & { sunAltDeg: number | null } {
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
  const skyLuminance = v.standingOn === "Earth" && sunAltDeg !== null ? luminanceForLimit(starLimitMag(sunAltDeg)) - L_DARK : 0;
  // The sunlit ground of any other world. On the Earth the sky already sets the eye whenever the ground is sunlit.
  let ground: EyeScene["ground"] = null;
  if (v.standingOn && v.standingOn !== "Earth" && zenith && sunAltDeg !== null && sunAltDeg > 0) {
    const albedo = BODY_TABLE[v.standingOn].albedo ?? PLANET_ALBEDO[v.standingOn] ?? 0.12;
    const sunLux = magnitudeToLux(sunMagnitude(length(toSun) / AU_KM));
    const lookAlt = Math.asin(Math.max(-1, Math.min(1, dot(look, zenith))));
    ground = { luminance: (albedo / Math.PI) * sunLux * Math.sin(sunAltDeg * DEG), share: ramp(0.5 - lookAlt / vRad) };
  }
  return { sources, viewSr, skyLuminance, ground, sunAltDeg };
}
