/** Per-body camera limits shared by the old rig and the Observer (ARCHITECTURE 4.4). */
import { BODY_RADIUS_KM } from "@khu/ephemeris";
import type { FocusId } from "../url.ts";

/** The closest the camera may come to a body's centre. */
export const minDistance = (focus: FocusId) => BODY_RADIUS_KM[focus] * 1000 * 1.25;

export const DEFAULT_DISTANCE: Record<FocusId, number> = {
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
};
