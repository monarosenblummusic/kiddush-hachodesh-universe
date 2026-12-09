/** Per-body camera limits (ARCHITECTURE 4.4): version 1's for its ten bodies, and the same rule for every other body. */
import { BODY_IDS, BODY_TABLE, type BodyId } from "@khu/ephemeris";

/** The closest the camera may come to a body's centre. */
export const minDistance = (id: BodyId) => BODY_TABLE[id].radiusKm * 1000 * 1.25;

/** Version 1's viewing distances, unchanged. */
const V1_DISTANCE = {
  Sun: 1.5e12,
  Mercury: 2.4e7,
  Venus: 6e7,
  Earth: 1.6e9,
  Moon: 1.5e7,
  Mars: 3.4e7,
  Jupiter: 7e8,
  Saturn: 6e8,
  Uranus: 2.5e8,
  Neptune: 2.5e8,
} as const;

/** Every other body: ten radii, as version 1 had for Mars, and never nearer than 50 m (Voyager 1 is 3.7 m across). */
export const DEFAULT_DISTANCE: Readonly<Record<BodyId, number>> = Object.fromEntries(
  BODY_IDS.map((id) => [id, (V1_DISTANCE as Record<string, number>)[id] ?? Math.max(50, BODY_TABLE[id].radiusKm * 1000 * 10)]),
) as Record<BodyId, number>;
