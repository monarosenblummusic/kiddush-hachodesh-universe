/** Prologue: The Witness (STORYBOARDS 2). The evening of 25 April 2028, which begins 30 Nisan 5788. */
import type { LessonInput } from "@khu/lessons";

const EVENING = "2028-04-25";

export const lesson = {
  id: "00-prologue",
  number: 0,
  titleKey: "title",
  minutes: 2,
  steps: [
    {
      id: "hilltop",
      say: "hilltop.say",
      time: { civil: EVENING, at: "sunset", offsetMin: 2, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 280, alt: 8 }, fov: 45, durationS: 4 },
      check: [{ fn: "calendar.eveningOf", args: [EVENING], equals: "5788-1-30" }],
      labels: "hidden", // the question "Can you find it?" is asked here (PHASE3-AUDIT R2)
      next: "tap",
    },
    {
      id: "find",
      say: "find.say",
      act: { kind: "tap", target: "Moon", hint: "find.hint", alt: "find.alt" },
      labels: "hidden", // STORYBOARDS 2, beat 1: "No interface"; the hint after 20 seconds brings them back
      check: [
        { fn: "ephemeris.crescent", args: [EVENING], path: "deltaLonDeg", near: 10.0, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [EVENING], path: "moonAltDeg", near: 9.2, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [EVENING], path: "lagMin", near: 52, tol: 0.5 },
        { fn: "ephemeris.crescent", args: [EVENING], path: "ageH", near: 20.5, tol: 0.05 },
      ],
      next: "goal",
    },
    {
      id: "rise",
      say: "rise.say",
      show: ["thread"],
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 3.0e7, az: 2.0, el: 0.5, durationS: 5 },
      next: "auto",
    },
    {
      id: "ball",
      say: "ball.say",
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 1.0e9, az: 2.2, el: 1.3, durationS: 4 },
      check: [{ fn: "ephemeris.crescent", args: [EVENING], path: "ageH", min: 0, max: 24 }],
      next: "tap",
    },
    {
      id: "out",
      say: "out.say",
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 6.0e12, az: 0.6, el: 0.9, durationS: 6 },
      next: "auto",
    },
    {
      id: "home",
      say: "home.say",
      sources: [{ work: "rambam", ref: "17" }],
      observer: { ctl: "stand", site: "jerusalem", look: { body: "Moon" }, fov: 45, durationS: 6 },
      check: [
        { fn: "calendar.visibility", args: [5788, 1, 30], path: "long1", equals: "10°36′00″" },
        { fn: "calendar.visibility", args: [5788, 1, 30], path: "arc", equals: "13°19′00″" },
        { fn: "calendar.visibility", args: [5788, 1, 30], path: "verdict", equals: "VISIBLE" },
      ],
      next: "tap",
    },
  ],
} satisfies LessonInput;
