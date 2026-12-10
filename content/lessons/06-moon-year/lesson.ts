/** Lesson 6: The year of the Moon (STORYBOARDS 3, Lesson 6). Twelve new Moons from Tishrei 5787, then the ribbon. */
import type { LessonInput } from "@khu/lessons";

const TISHREI_5787 = { y: 5787, m: 7, d: 1 };

export const lesson = {
  id: "06-moon-year",
  number: 6,
  titleKey: "title",
  minutes: 6,
  steps: [
    {
      id: "twelve",
      say: "twelve.say",
      sources: [{ work: "rambam", ref: "6:4" }],
      time: { hebrew: TISHREI_5787, at: "newMoon", rate: 0, playing: false },
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 4e11, az: 0, el: 1.45, durationS: 5 },
      show: ["twelve-moons"],
      act: { kind: "press", action: "next-new-moon", count: 12, button: "twelve.button" },
      check: [
        { fn: "calendar.twelveMonths", equals: "354-8-876" },
        { fn: "calendar.shmuelOverTwelve", equals: "10-21-204" },
      ],
      next: "goal",
    },
    {
      id: "ribbon",
      say: "ribbon.say",
      hide: ["twelve-moons"],
      show: ["calendar-ribbon"],
      act: { kind: "press", action: "reveal", count: 12, button: "ribbon.button" },
      next: "goal",
    },
    {
      id: "lap",
      say: "lap.say",
      act: {
        kind: "choose",
        options: [
          { id: "y11", label: "lap.y11" },
          { id: "y19", label: "lap.y19" },
          { id: "y33", label: "lap.y33" },
          { id: "y100", label: "lap.y100" },
        ],
        reveal: "lap.reveal",
      },
      check: [{ fn: "ephemeris.seasonLapYears", args: [2026], near: 33.6, tol: 0.05 }],
      next: "goal",
    },
    {
      id: "verse",
      say: "verse.say",
      sources: [
        { work: "devarim", ref: "16:1" },
        { work: "rambam", ref: "4:1" },
      ],
      hide: ["calendar-ribbon"],
      next: "tap",
    },
    {
      id: "thirteenth",
      say: "thirteenth.say",
      show: ["leap-game"],
      next: "tap",
    },
    {
      id: "seven",
      say: "seven.say",
      check: [
        { fn: "calendar.leapYearsOfCycle", equals: "3,6,8,11,14,17,19" },
        { fn: "calendar.cycleMonths", equals: 235 },
      ],
      next: "tap",
    },
  ],
} satisfies LessonInput;
