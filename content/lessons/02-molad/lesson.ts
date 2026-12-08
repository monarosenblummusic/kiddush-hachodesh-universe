/** Lesson 2: The molad (STORYBOARDS 3, Lesson 2). */
import type { LessonInput } from "@khu/lessons";

const TISHREI_5787 = { y: 5787, m: 7, d: 1 };
const EARTH_MOON = { ctl: "orbit", focus: "Earth", distanceMeters: 1.4e9, az: 0.6, el: 1.35, durationS: 4 } as const;

export const lesson = {
  id: "02-molad",
  number: 2,
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "hour",
      say: "hour.say",
      sources: [{ work: "rambam", ref: "6:2" }],
      time: { hebrew: TISHREI_5787, at: "molad", rate: 0, playing: false },
      observer: EARTH_MOON,
      show: ["chalakim-clock"],
      check: [
        { fn: "calendar.hour", equals: 1080 },
        { fn: "calendar.chelekSeconds", near: 3.3333, tol: 0.0001 },
        { fn: "calendar.divisors", equals: "2,3,4,5,6,8,9,10" },
      ],
      next: "tap",
    },
    {
      id: "add",
      say: "add.say",
      sources: [{ work: "rambam", ref: "6:7–8" }],
      act: {
        kind: "choose",
        options: [
          { id: "a", label: "add.a" },
          { id: "b", label: "add.b" },
          { id: "c", label: "add.c" },
        ],
        reveal: "add.reveal",
      },
      check: [
        { fn: "calendar.moladSign", args: [5787, 0], equals: "7-2-1063" },
        { fn: "calendar.molad", args: [5787, 0], equals: 54776713303 },
        { fn: "calendar.moladSign", args: [5787, 1], equals: "1-15-776" },
        { fn: "calendar.monthSignWeeksDropped", equals: "1-12-793" },
      ],
      next: "goal",
    },
    {
      id: "baharad",
      say: "baharad.say",
      sources: [{ work: "rambam", ref: "6:8" }],
      check: [
        { fn: "calendar.monthsBefore", args: [5787], equals: 71563 },
        { fn: "calendar.moladSign", args: [1, 0], equals: "2-5-204" },
      ],
      next: "tap",
    },
    {
      id: "drift",
      say: "drift.say",
      hide: ["chalakim-clock"],
      show: ["molad-marker"],
      time: { hebrew: TISHREI_5787, at: "molad", rate: 2, playing: true },
      observer: EARTH_MOON,
      next: "tap",
    },
    {
      id: "oval",
      say: "oval.say",
      hide: ["molad-marker"],
      show: ["orbit-oval"],
      time: { rate: 0, playing: false },
      next: "tap",
    },
    {
      id: "gaps",
      say: "gaps.say",
      hide: ["orbit-oval"],
      show: ["gap-chart"],
      check: [
        { fn: "ephemeris.newMoonMinusMolad", args: [5780, 5789], path: "min", near: -15.5, tol: 0.05 },
        { fn: "ephemeris.newMoonMinusMolad", args: [5780, 5789], path: "max", near: 12.1, tol: 0.05 },
      ],
      next: "tap",
    },
    {
      id: "two",
      say: "two.say",
      sources: [
        { work: "rambam", ref: "6–10" },
        { work: "rambam", ref: "11–17" },
      ],
      hide: ["gap-chart"],
      show: ["two-reckonings"],
      next: "tap",
    },
  ],
} satisfies LessonInput;
