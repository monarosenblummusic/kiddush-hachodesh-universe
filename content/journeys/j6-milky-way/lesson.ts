/**
 * Journey 6: Inside the Milky Way (JOURNEYS 6, Journey 6). The places out in the Galaxy are named (apps/web
 * world/farPlaces.ts), computed from the Galaxy's frame (SPEC-SKY 17) and the ladder's rungs; every number in the
 * words is a check's (journeys_numbers.py), computed from the star catalogue and the Galaxy model.
 */
import type { LessonInput } from "@khu/lessons";

/** 22:00 in Jerusalem on 15 July 2026, the night after the new Moon: the Milky Way high in the south. */
const SUMMER = { civil: "2026-07-15", offsetMin: 1140, rate: 0, playing: false, deepYears: 0 } as const;
const HILL = { ctl: "stand", site: "jerusalem", look: { az: 168, alt: 30 }, durationS: 4 } as const;
const FAR = (place: "bubble" | "centre" | "above", durationS = 8) => ({ ctl: "far", place, durationS }) as const;

export const lesson = {
  id: "j6-milky-way",
  number: 6,
  kind: "journey",
  titleKey: "title",
  minutes: 6,
  steps: [
    {
      id: "hill",
      say: "hill.say",
      time: SUMMER,
      show: ["milky-way"],
      observer: HILL,
      act: { kind: "choose", options: [{ id: "across", label: "hill.across" }, { id: "half", label: "hill.half" }, { id: "little", label: "hill.little" }], reveal: "hill.reveal" },
      next: "goal",
    },
    {
      id: "bubble",
      say: "bubble.say",
      show: ["eye-bubble"],
      observer: FAR("bubble"),
      check: [
        { id: "J6-eye-count", fn: "catalog.eyeBubble", args: [], path: "count", equals: 8714 },
        { id: "J6-eye-50", fn: "catalog.eyeBubble", args: [], path: "p50Ly", near: 396, tol: 3 },
        { id: "J6-eye-90", fn: "catalog.eyeBubble", args: [], path: "p90Ly", near: 1069, tol: 3 },
        { id: "J6-eye-99", fn: "catalog.eyeBubble", args: [], path: "p99Ly", near: 2434, tol: 3 },
      ],
      next: "tap",
    },
    {
      id: "centre",
      say: "centre.say",
      show: ["galactic-centre"],
      observer: FAR("centre"),
      check: [
        { id: "J6-centre-ly", fn: "sky.galacticCentreLy", args: [], near: 26700, tol: 100 },
        { id: "J6-eye-share", fn: "catalog.eyeBubble", args: [], path: "sharePct", near: 4.0, tol: 0.1 },
      ],
      next: "tap",
    },
    {
      id: "sun",
      say: "sun.say",
      // Near the Earth, on the far side from the Sun and a little north, so the Sun and the mark are both in view.
      time: { civil: "2026-12-01", offsetMin: 720, rate: 1, playing: true },
      hide: ["eye-bubble"],
      show: ["ecliptic"],
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 1e9, az: 1.5157, el: 0.15, fov: 60, durationS: 6 },
      act: { kind: "stop", goal: "sun-at-centre", hint: "sun.hint", alt: "sun.alt" },
      check: [
        { id: "J6-centre-in", fn: "ephemeris.galacticCentre", args: [], path: "constellation", equals: "Sagittarius" },
        { id: "J6-centre-ecl", fn: "ephemeris.galacticCentre", args: [], path: "lon", near: 266.84, tol: 0.01 },
        { id: "J6-centre-ecl", fn: "ephemeris.galacticCentre", args: [], path: "lat", near: -5.54, tol: 0.01 },
        { id: "J6-sun-miss", fn: "ephemeris.galacticCentre", args: [], path: "miss", near: 5.54, tol: 0.01 },
      ],
      next: "goal",
    },
    {
      id: "date",
      say: "date.say",
      check: [
        { id: "J6-sun-at-centre", fn: "ephemeris.sunAtGalacticCentre", args: [2026], path: "civil", equals: "2026-12-19 03:15 UT" },
        { id: "J6-sun-at-centre", fn: "ephemeris.sunAtGalacticCentre", args: [2026], path: "lonDate", near: 267.22, tol: 0.01 },
        { id: "J6-sun-at-centre", fn: "ephemeris.sunAtGalacticCentre", args: [2026], path: "hebrew", equals: "5787-10-9" },
      ],
      next: "tap",
    },
    {
      id: "above",
      say: "above.say",
      time: { ...SUMMER, deepYears: 0 },
      hide: ["ecliptic"],
      observer: FAR("above", 10),
      next: "tap",
    },
    {
      id: "lap",
      say: "lap.say",
      // The dial at its end: the Sun's place on its lap moves on, by a fraction of a degree.
      time: { deepYears: 200000 },
      check: [
        { id: "J6-lap", fn: "sky.sunLapMillionYears", args: [], near: 200, tol: 10 },
        { id: "J6-dial", fn: "sky.sunPathDegrees", args: [200000], near: 0.35, tol: 0.01 },
      ],
      next: "tap",
    },
    {
      id: "home",
      say: "home.say",
      time: { ...SUMMER },
      hide: ["galactic-centre"],
      observer: { ...HILL, durationS: 8 },
      next: "tap",
    },
  ],
} satisfies LessonInput;
