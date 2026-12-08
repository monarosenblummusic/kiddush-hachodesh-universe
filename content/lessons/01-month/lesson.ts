/** Lesson 1: The month is the Moon (STORYBOARDS 3, Lesson 1). */
import type { LessonInput } from "@khu/lessons";

const FIRST_EVENING = "2028-04-25";
const NEW_MOON_FROM = "2028-05-20"; // the next true new Moon after this is 24 May 2028
const EARTH_MOON = { ctl: "orbit", focus: "Earth", distanceMeters: 1.0e9, az: 0.6, el: 1.35, durationS: 4 } as const;

export const lesson = {
  id: "01-month",
  number: 1,
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "evenings",
      say: "evenings.say",
      time: { civil: FIRST_EVENING, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 265, alt: 25 }, fov: 90, durationS: 4 },
      act: { kind: "press", action: "next-evening", count: 6, button: "evenings.button" },
      check: [
        { fn: "ephemeris.moonSteps", args: [FIRST_EVENING, 14], path: "min", near: 12.9, tol: 0.05 },
        { fn: "ephemeris.moonSteps", args: [FIRST_EVENING, 14], path: "max", near: 14.5, tol: 0.05 },
      ],
      next: "goal",
    },
    {
      id: "half",
      say: "half.say",
      observer: EARTH_MOON,
      act: { kind: "press", action: "next-week", count: 2, button: "half.button" },
      next: "goal",
    },
    {
      id: "flags",
      say: "flags.say",
      sources: [{ work: "rambam", ref: "6:1" }],
      time: { civil: NEW_MOON_FROM, at: "newMoon", rate: 0, playing: false },
      observer: EARTH_MOON,
      act: { kind: "press", action: "plant-flags", count: 1, button: "flags.button" },
      next: "goal",
    },
    {
      id: "sidereal",
      say: "sidereal.say",
      show: ["star-flag", "sun-flag"],
      time: { rate: 1, playing: true },
      act: { kind: "stop", goal: "sidereal-return", hint: "sidereal.hint", alt: "sidereal.alt" },
      check: [{ fn: "ephemeris.months", args: [2009, 19], path: "sidereal", near: 27.32, tol: 0.005 }],
      next: "goal",
    },
    {
      id: "synodic",
      say: "synodic.say",
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 1.2e11, az: 0.6, el: 1.45, durationS: 5 },
      time: { rate: 0.5, playing: true },
      act: { kind: "stop", goal: "new-moon", hint: "synodic.hint", alt: "synodic.alt" },
      check: [
        { fn: "ephemeris.sunArc", args: ["2028-05-24", 27.32], near: 26, tol: 0.5 },
        { fn: "ephemeris.months", args: [2009, 19], path: "gap", near: 2.2, tol: 0.05 },
        { fn: "ephemeris.months", args: [2009, 19], path: "synodic", near: 29.53, tol: 0.005 },
      ],
      next: "goal",
    },
    {
      id: "daily",
      say: "daily.say",
      sources: [
        { work: "rambam", ref: "12:1" },
        { work: "rambam", ref: "14:1" },
      ],
      observer: EARTH_MOON,
      time: { rate: 0, playing: false },
      show: ["daily-motion"],
      act: {
        kind: "choose",
        options: [
          { id: "a", label: "daily.a" },
          { id: "b", label: "daily.b" },
          { id: "c", label: "daily.c" },
        ],
        reveal: "daily.reveal",
      },
      check: [
        { fn: "calendar.dailyMotion", path: "moon", equals: "13°10′35″" },
        { fn: "calendar.dailyMotion", path: "sun", equals: "0°59′08″" },
        { fn: "calendar.dailyMotion", path: "gain", equals: "12°11′27″" },
        { fn: "calendar.dailyMotion", path: "monthDays", near: 29.53, tol: 0.005 },
      ],
      next: "goal",
    },
    {
      id: "chalakim",
      say: "chalakim.say",
      sources: [{ work: "rambam", ref: "6:3" }],
      hide: ["daily-motion", "star-flag", "sun-flag"],
      show: ["chalakim-clock"],
      check: [
        { fn: "calendar.monthSign", equals: "29-12-793" },
        { fn: "calendar.month", equals: 765433 },
        { fn: "calendar.hour", equals: 1080 },
      ],
      next: "tap",
    },
  ],
} satisfies LessonInput;
