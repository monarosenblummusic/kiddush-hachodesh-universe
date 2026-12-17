/**
 * What the body shader needs each frame (ARCHITECTURE 5.7): the Sun and the occulters, relative to the body's true
 * centre in km and turned into three's axes, and a moon's planetshine.
 */
import { Vector3 } from "three";
import { length, vec3, type Vec3 } from "@khu/frames";
import { BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { AU_KM, magnitudeToLux, sunMagnitude } from "@khu/sky";
import { drawnPositionsAt, tree } from "../world/world.ts";
import { occultersFor, sunVisible } from "../world/shadows.ts";
import { luxAt } from "./eye.ts";
import { toThree } from "./toThree.ts";
import { E_MAX } from "./exposure.ts";
import type { EclipseState } from "./materials/eclipse.ts";

const t3 = (v: Vec3) => toThree(v, new Vector3());

/**
 * V3 D5 (V2-9): the share of the Sun seen from the centre of `id`, for a world drawn as a point. A point is smaller
 * than a pixel, so its centre stands for the whole disc: a Moon in the Earth's umbra, or a Galilean moon in Jupiter's
 * shadow, sends almost nothing.
 */
export function pointSunSeen(id: BodyId, jd: number): number {
  if (id === "Sun") return 1;
  const pos = drawnPositionsAt(jd).bodies;
  const o = occultersFor(id, jd, (b) => pos.get(b));
  if (!o || o.occulters.length === 0) return 1;
  return sunVisible(vec3(0, 0, 0), o.sun, BODY_TABLE.Sun.radiusKm, o.occulters);
}

/**
 * `centre`: the mesh's centre in the layer; `drawScale`: layer units per true km; `sunIntensity`: the light's
 * irradiance, so planetshine is in the same units (lux at the moon from its planet ÷ lux from the Sun).
 */
export function eclipseState(id: BodyId, jd: number, centre: Vector3, drawScale: number, sunIntensity: number, exposure?: number): EclipseState | null {
  const pos = drawnPositionsAt(jd).bodies;
  const o = occultersFor(id, jd, (b) => pos.get(b));
  if (!o) return null;
  const s: EclipseState = {
    sun: t3(o.sun),
    sunR: BODY_TABLE.Sun.radiusKm,
    occulters: o.occulters.map((x) => ({ centre: t3(x.centre), radiusKm: x.radiusKm })),
    centre,
    drawScale,
  };
  const planet = BODY_TABLE[id].kind === "moon" ? BODY_TABLE[id].parent : null;
  const me = pos.get(id);
  const there = planet ? pos.get(planet) : undefined;
  if (planet && me && there) {
    const toPlanet = tree.relative(me, there, jd, "EARTH");
    const lux = luxAt(planet, toPlanet, o.sun);
    const sunLux = magnitudeToLux(sunMagnitude(length(o.sun) / AU_KM));
    if (lux !== null) {
      s.shineDir = t3(toPlanet);
      // On the worlds' exposure (V1b) the planetshine is exposure × lux, capped as sunlight is: taken from the capped
      // sunlight it could never pass E_MAX × 10⁻⁴, and earthshine never showed (V1B-AUDIT S3b).
      s.shine = exposure !== undefined ? Math.min(E_MAX, exposure * lux) : (sunIntensity * lux) / sunLux;
    }
  }
  return s;
}

/**
 * V1b step 6: a moon's planetshine as the highlight floor reads it (render/exposure.ts LitDisc.shineWhite): its
 * planet's light at the moon ÷ π, cd/m² for an albedo-1 surface facing the planet. Undefined for a body that is not
 * a moon, or whose planet has no brightness rule.
 */
export function shineWhiteOf(id: BodyId, jd: number): number | undefined {
  const row = BODY_TABLE[id];
  const planet = row.kind === "moon" ? row.parent : null;
  if (!planet) return undefined;
  const pos = drawnPositionsAt(jd).bodies;
  const me = pos.get(id);
  const there = pos.get(planet);
  const sun = pos.get("Sun");
  if (!me || !there || !sun) return undefined;
  const lux = luxAt(planet, tree.relative(me, there, jd, "EARTH"), tree.relative(me, sun, jd, "EARTH"));
  return lux === null ? undefined : lux / Math.PI;
}
