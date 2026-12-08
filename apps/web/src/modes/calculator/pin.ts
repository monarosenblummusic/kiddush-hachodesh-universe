/**
 * Calculator mode pins the sky to the evening being calculated (ARCHITECTURE 6.4): 20 minutes after
 * sunset in Jerusalem on the evening that begins the Hebrew date (ARCHITECTURE 8).
 * If the evening is outside the real data the clock allows, it cannot be pinned, and the panel says so.
 */
import { JERUSALEM, sunset } from "@khu/ephemeris";
import { JD_MAX, JD_MIN } from "../../world/clock.ts";
import { eveningSearchStartJd } from "./model.ts";

export const MINUTES_AFTER_SUNSET = 20;

export type Pin = { kind: "pinned"; jd: number; sunsetJd: number } | { kind: "outOfRange" } | { kind: "noSunset" };

export function pinTarget(eday: number): Pin {
  const start = eveningSearchStartJd(eday);
  if (start < JD_MIN || start > JD_MAX) return { kind: "outOfRange" };
  const s = sunset(start, JERUSALEM);
  if (s === null) return { kind: "noSunset" };
  const jd = s + MINUTES_AFTER_SUNSET / 1440;
  if (jd > JD_MAX) return { kind: "outOfRange" };
  return { kind: "pinned", jd, sunsetJd: s };
}
