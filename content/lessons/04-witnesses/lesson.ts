/**
 * Lesson 4: Beit Din and the witnesses (STORYBOARDS 3, Lesson 4). The evening is the Prologue's, 25 April 2028,
 * which begins 30 Nisan 5788 and on which the crescent is seen. Pair C came another month: the evening after
 * 29 Kislev 5787 (9 December 2026), when the calculation says it could not be seen (first longitude 6°51′).
 */
import type { LessonInput } from "@khu/lessons";

const EVENING = "2028-04-25";
const PAIR_C = "2026-12-09";
const HILLTOP = { ctl: "stand", site: "jerusalem", look: { body: "Moon" }, fov: 50, durationS: 3 } as const;

export const lesson = {
  id: "04-witnesses",
  number: 4,
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "road",
      say: "road.say",
      sources: [
        { work: "mishnahRH", ref: "1:4" },
        { work: "mishnahRH", ref: "2:5" },
        { work: "rambam", ref: "3" },
      ],
      time: { civil: EVENING, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: HILLTOP,
      show: ["witness-map"],
      act: { kind: "press", action: "reveal", count: 1, button: "road.button" },
      check: [{ fn: "calendar.eveningOf", args: [EVENING], equals: "5788-1-30" }],
      next: "goal",
    },
    {
      id: "court",
      say: "court.say",
      sources: [{ work: "mishnahRH", ref: "2:6" }],
      hide: ["witness-map"],
      show: ["court"],
      act: { kind: "press", action: "reveal", count: 3, button: "court.button" },
      check: [
        { fn: "calendar.verdictOf", args: [EVENING], equals: "VISIBLE" },
        { fn: "ephemeris.crescent", args: [EVENING], path: "moonAltDeg", near: 9.2, tol: 0.05 },
      ],
      next: "goal",
    },
    {
      id: "judge",
      say: "judge.say",
      sources: [
        { work: "mishnahRH", ref: "2:8" },
        { work: "rambam", ref: "2" },
      ],
      act: {
        kind: "choose",
        options: [
          { id: "a", label: "judge.a" },
          { id: "ab", label: "judge.ab" },
          { id: "ac", label: "judge.ac" },
          { id: "abc", label: "judge.abc" },
        ],
        reveal: "judge.reveal",
      },
      check: [
        // The bright edge faces the Sun: below the horizon, so the edge faces down (within 90° of straight down).
        { fn: "ephemeris.crescent", args: [EVENING], path: "brightLimbDeg", min: -90, max: 90 },
        { fn: "calendar.eveningOf", args: [PAIR_C], equals: "5787-9-30" },
        { fn: "calendar.verdictOf", args: [PAIR_C], equals: "NOT_VISIBLE" },
        { fn: "calendar.firstLongitude", args: [5787, 9, 30], max: 9 },
        { fn: "calendar.firstLongitude", args: [5787, 9, 30], near: 7, tol: 0.5 },
      ],
      next: "goal",
    },
    {
      id: "mekudash",
      say: "mekudash.say",
      sources: [{ work: "mishnahRH", ref: "2:7" }],
      hide: ["court"],
      show: ["mekudash"],
      act: { kind: "press", action: "reveal", count: 1, button: "mekudash.button" },
      next: "goal",
    },
    {
      id: "beacons",
      say: "beacons.say",
      sources: [{ work: "mishnahRH", ref: "2:2–4" }],
      hide: ["mekudash"],
      show: ["beacons"],
      time: { civil: EVENING, at: "sunset", offsetMin: 90, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 70, alt: 10 }, fov: 60, durationS: 3 },
      act: { kind: "press", action: "reveal", count: 1, button: "beacons.button" },
      next: "goal",
    },
    {
      id: "riders",
      say: "riders.say",
      sources: [
        { work: "mishnahRH", ref: "2:2" },
        { work: "mishnahRH", ref: "1:3–4" },
      ],
      hide: ["beacons"],
      show: ["messengers"],
      act: { kind: "press", action: "reveal", count: 15, button: "riders.button" },
      next: "goal",
    },
    {
      id: "counting",
      say: "counting.say",
      sources: [{ work: "rambam", ref: "5:1–3" }],
      hide: ["messengers"],
      next: "tap",
    },
  ],
} satisfies LessonInput;
