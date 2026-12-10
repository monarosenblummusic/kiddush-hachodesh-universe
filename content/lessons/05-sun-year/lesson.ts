/**
 * Lesson 5: The year of the Sun (STORYBOARDS 3, Lesson 5), with bridge beat 4a (STORYBOARDS 7.3, U2). Noon in
 * Jerusalem from 21 December 2026, a month at a time. The storyboard's "in Tevet … in Tammuz" is said as dates:
 * 21 December 2026 is 11 Tevet 5787, but 21 June 2027 is 17 Sivan (STATUS, Phase 4 step 3).
 */
import type { LessonInput } from "@khu/lessons";

const MIDWINTER = "2026-12-21";
const MIDSUMMER = "2027-06-21";

export const lesson = {
  id: "05-sun-year",
  number: 5,
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "noon",
      say: "noon.say",
      // Noon in Jerusalem is near 09:39 UT in December; the panel finds the exact transit of each day.
      time: { civil: MIDWINTER, offsetMin: 579, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 180, alt: 45 }, fov: 80, durationS: 3 },
      show: ["noon-shadow"],
      act: { kind: "press", action: "next-noon", count: 12, button: "noon.button" },
      check: [
        { fn: "ephemeris.noonAltitude", args: [MIDWINTER], near: 34.8, tol: 0.05 },
        { fn: "ephemeris.noonAltitude", args: [MIDSUMMER], near: 81.7, tol: 0.05 },
        { fn: "ephemeris.dayLength", args: [MIDWINTER], near: 10.1, tol: 0.05 },
        { fn: "ephemeris.dayLength", args: [MIDSUMMER], near: 14.2, tol: 0.05 },
        { fn: "calendar.eveningOf", args: ["2026-12-20"], equals: "5787-10-11" },
      ],
      next: "goal",
    },
    {
      id: "orbit",
      say: "orbit.say",
      sources: [{ work: "rambam", ref: "9:1–2" }],
      hide: ["noon-shadow"],
      show: ["tekufah-orbit"],
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 6e11, az: 0, el: 1.4, durationS: 6 },
      act: { kind: "press", action: "reveal", count: 4, button: "orbit.button" },
      next: "goal",
    },
    {
      id: "nearest",
      say: "nearest.say",
      hide: ["tekufah-orbit"],
      show: ["sun-distance"],
      act: {
        kind: "choose",
        options: [
          { id: "jan", label: "nearest.jan" },
          { id: "apr", label: "nearest.apr" },
          { id: "jul", label: "nearest.jul" },
          { id: "oct", label: "nearest.oct" },
        ],
        reveal: "nearest.reveal",
      },
      check: [
        { fn: "ephemeris.perihelion", args: [2027], equals: "2027-01-03" },
        { fn: "calendar.eveningOf", args: ["2027-01-02"], equals: "5787-10-24" },
      ],
      next: "goal",
    },
    {
      id: "tilt",
      say: "tilt.say",
      hide: ["sun-distance"],
      show: ["tilt-model"],
      // Back on the hilltop at noon: the model is about Jerusalem's noon Sun, and the tag reads Model.
      observer: { ctl: "stand", site: "jerusalem", look: { az: 180, alt: 45 }, fov: 80, durationS: 4 },
      act: { kind: "press", action: "reveal", count: 3, button: "tilt.button" },
      check: [
        { fn: "physics.tiltModel", args: [0], path: "dayWinter", near: 12, tol: 1e-9 },
        { fn: "physics.tiltModel", args: [0], path: "daySummer", near: 12, tol: 1e-9 },
        { fn: "physics.tilt", args: ["Earth"], near: 23.44, tol: 0.01 },
      ],
      next: "goal",
    },
    {
      id: "mars",
      say: "mars.say",
      hide: ["tilt-model"],
      show: ["tilt-compare"],
      // Afternoon at 22° N on Mars (the Sun 89° up at 75° W at 00:00 UT that day), facing the ground and the sky.
      time: { civil: "2027-06-21", rate: 0, playing: false },
      observer: { ctl: "stand", body: "Mars", site: { lat: 22, lon: -40 }, look: { az: 250, alt: 12 }, fov: 70, durationS: 6 },
      check: [
        { id: "J3-tilt-earth-mars", fn: "physics.tilt", args: ["Mars"], near: 25.19, tol: 0.01 },
        { id: "J3-tilt-earth-mars", fn: "physics.tilt", args: ["Earth"], near: 23.44, tol: 0.01 },
        { id: "J3-year-Mars", fn: "physics.yearInEarthYears", args: ["Mars"], near: 1.88, tol: 0.01 },
      ],
      next: "tap",
    },
    {
      id: "rulers",
      say: "rulers.say",
      sources: [
        { work: "rambam", ref: "9:1" },
        { work: "rambam", ref: "10:1" },
      ],
      hide: ["tilt-compare"],
      show: ["three-rulers"],
      time: { civil: MIDWINTER, offsetMin: 579, rate: 0, playing: false },
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 6e11, az: 0, el: 1.4, durationS: 6 },
      check: [
        { fn: "calendar.yearSign", args: ["shmuel"], equals: "365-6-0-0" },
        { fn: "calendar.yearSign", args: ["ada"], equals: "365-5-997-48" },
        { fn: "ephemeris.tropicalYear", args: [2026], near: 365 + (5 + 48.75 / 60) / 24, tol: 0.0002 },
        { fn: "ephemeris.yearMinutesOver", args: ["shmuel", 2026], near: 11.25, tol: 0.05 },
        { fn: "ephemeris.yearMinutesOver", args: ["ada", 2026], near: 6.667, tol: 0.05 },
      ],
      next: "tap",
    },
    {
      id: "tekufot",
      say: "tekufot.say",
      sources: [{ work: "rambam", ref: "9:1–8" }],
      hide: ["three-rulers"],
      show: ["tekufah-steps"],
      act: { kind: "press", action: "reveal", count: 3, button: "tekufot.button" },
      check: [
        { fn: "calendar.tekufahStep", equals: "91-7-540" },
        { fn: "calendar.tekufah", args: [4930, 2], equals: "5-6-0" },
        { fn: "calendar.tekufah", args: [4930, 3], equals: "5-13-540" },
        { fn: "calendar.tekufah", args: [4931, 0], equals: "5-21-0" },
        { fn: "calendar.tekufah", args: [4931, 1], equals: "6-4-540" },
      ],
      next: "goal",
    },
    {
      id: "spring",
      say: "spring.say",
      sources: [{ work: "devarim", ref: "16:1" }],
      hide: ["tekufah-steps"],
      next: "tap",
    },
  ],
} satisfies LessonInput;
