/**
 * Journey 1's beam (JOURNEYS 6, Journey 1, beats 2–4; U2-AUDIT O1): one beam of light leaves the Sun so that it
 * lands on the hilltop at sunset on 4 October 2021. Its front is where light has got to by the clock's time; the
 * stopwatch is the clock's time since it left. Pure apart from the cached ephemeris.
 */
import type { TimeCue } from "@khu/lessons";
import { C_KM_S } from "@khu/sky";
import { resolveTime } from "./cues.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";

export const BEAM_DAY = "2021-10-04";
/** The ride's time cue: sunset on the day, less the light's 8.32 minutes from the Sun (flag P4b-A1). */
export const BEAM_CUE = { civil: BEAM_DAY, at: "sunset", offsetMin: -8.32 } as const satisfies TimeCue;
/** The two paces the learner may choose, simulated days per real second. */
export const BEAM_PACES = { real: 1 / 86400, fast: 60 / 86400 } as const;

let depart: number | null = null;
/** The moment the beam leaves the Sun (Julian Date, UT). */
export function beamDepartJd(): number {
  depart ??= resolveTime(BEAM_CUE, 0).jd!;
  return depart;
}

let marks: { id: "Mercury" | "Venus" | "Earth"; minutes: number }[] | null = null;
/** The roads it crosses on the way, by light-minutes from the Sun on the day (the Journey's own checks). */
export function beamMarks(): readonly { id: "Mercury" | "Venus" | "Earth"; minutes: number }[] {
  marks ??= (["Mercury", "Venus", "Earth"] as const).map((id) => ({ id, minutes: Number(JOURNEY_CHECKS["ephemeris.lightMinutesFromSun"]!(id, BEAM_DAY)) }));
  return marks;
}

/** The beam at time jd: minutes since it left, and how far its front has gone (km), up to the Earth. */
export function beamAt(jd: number): { minutes: number; km: number; landed: boolean } {
  const earth = beamMarks()[2]!.minutes;
  const minutes = Math.max(0, (jd - beamDepartJd()) * 1440);
  const landed = minutes >= earth;
  return { minutes, km: Math.min(minutes, earth) * 60 * C_KM_S, landed };
}
