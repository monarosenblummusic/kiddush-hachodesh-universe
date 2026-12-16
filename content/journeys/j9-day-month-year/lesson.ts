/**
 * Journey 9: Day, month, year (docs/U5-PLAN.md section 5; U6). The three clocks of the calendar in motion, through
 * the scenes of Play the calendar (world/playScenes.ts): the turn against the stars and the Sun, the Moon's lap and
 * the new Moon, the solar year and its tilt, twelve months against the year, every planet's year. Every number is
 * computed again by docs/reference/journeys_numbers.py journey_9.
 */
import type { LessonInput } from "@khu/lessons";

/** Sunset in Jerusalem on 1 January 2027: the hilltop at the start and the end. */
const SUNSET = { civil: "2027-01-01", at: "sunset", rate: 0, playing: false } as const;
/** Noon in Jerusalem on 1 January 2027 (the Sun on the meridian; world/playScenes.ts nextNoon). */
const NOON_JD = 2461406.904481836;
const HILL = (durationS = 4) => ({ ctl: "stand", site: "jerusalem", look: { az: 244, alt: 4 }, durationS }) as const;
/** Above the Earth's north pole: 90° − 23.44° above the ecliptic, toward longitude 90° (scene 1; U6-AUDIT B1). */
const ABOVE_POLE = { ctl: "orbit", focus: "Earth", distanceMeters: 9e7, az: Math.PI / 2, el: ((90 - 23.4392911) * Math.PI) / 180, durationS: 6 } as const;
const TURN = (path: string, value: number, tol?: number) =>
  tol === undefined ? { id: "J9-turn", fn: "ephemeris.turn", args: [], path, equals: value } : { id: "J9-turn", fn: "ephemeris.turn", args: [], path, near: value, tol };
const CYCLE = (path: string, value: number) => ({ id: "J9-cycle", fn: "calendar.cycle", args: [2027], path, equals: value });

export const lesson = {
  id: "j9-day-month-year",
  number: 9,
  kind: "journey",
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "hill",
      say: "hill.say",
      time: SUNSET,
      observer: HILL(),
      act: { kind: "choose", options: [{ id: "once", label: "hill.once" }, { id: "more", label: "hill.more" }, { id: "less", label: "hill.less" }], reveal: "hill.reveal" },
      check: [TURN("h", 23), TURN("min", 56), TURN("gapMin", 3.93, 0.01)],
      next: "goal",
    },
    {
      id: "day",
      say: "day.say",
      time: { jd: NOON_JD, rate: 1 / 24, playing: true },
      show: ["jerusalem-line", "sun-flag", "sun-star-flag"],
      observer: ABOVE_POLE,
      check: [TURN("h", 23), TURN("min", 56), TURN("gapMin", 3.93, 0.01)],
      next: "tap",
    },
    {
      id: "month",
      say: "month.say",
      time: { civil: "2027-01-07", at: "newMoon", rate: 1, playing: true },
      hide: ["jerusalem-line", "sun-star-flag"],
      show: ["star-flag", "sun-flag"],
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 2.4e9, az: -1.2, el: 1.5, durationS: 6 },
      check: [
        { id: "J9-month", fn: "ephemeris.monthFrom", args: [2461412.5], path: "sidereal", near: 27.3, tol: 0.05 },
        { id: "J9-month", fn: "ephemeris.monthFrom", args: [2461412.5], path: "synodic", near: 29.8, tol: 0.05 },
        { id: "J9-month", fn: "ephemeris.monthFrom", args: [2461412.5], path: "mean", near: 29.53, tol: 0.01 },
      ],
      next: "tap",
    },
    {
      id: "molad",
      say: "molad.say",
      show: ["star-flag", "sun-flag", "molad-marker"],
      check: [
        { id: "J9-real-months", fn: "ephemeris.realMonths", args: [2027], path: "count", equals: 13 },
        { id: "J9-real-months", fn: "ephemeris.realMonths", args: [2027], path: "min", near: 29.29, tol: 0.01 },
        { id: "J9-real-months", fn: "ephemeris.realMonths", args: [2027], path: "max", near: 29.81, tol: 0.01 },
        { id: "J9-molad", fn: "calendar.moladMonth", args: [], path: "d", equals: 29 },
        { id: "J9-molad", fn: "calendar.moladMonth", args: [], path: "h", equals: 12 },
        { id: "J9-molad", fn: "calendar.moladMonth", args: [], path: "p", equals: 793 },
      ],
      next: "tap",
    },
    {
      id: "year",
      say: "year.say",
      time: { civil: "2027-01-01", rate: 7, playing: true },
      hide: ["star-flag", "sun-flag", "molad-marker"],
      show: ["earth-axis", "season-marks"],
      // From 22° above the ecliptic on the side of longitude 0°: the axis leans across the picture.
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 6.9e11, az: 0, el: 0.38, durationS: 8 },
      check: [
        { id: "J9-year", fn: "ephemeris.yearOf", args: [2027], path: "tropical", near: 365.24, tol: 0.01 },
        { id: "J9-year", fn: "ephemeris.yearOf", args: [2027], path: "perihelion", equals: "2027-01" },
      ],
      next: "tap",
    },
    {
      id: "cycle",
      say: "cycle.say",
      time: { civil: "2027-01-01", rate: 0, playing: false },
      hide: ["earth-axis", "season-marks"],
      show: ["cycle-tally"],
      check: [CYCLE("twelve", 354), CYCLE("year", 365), CYCLE("left", 11), CYCLE("years", 19), CYCLE("months", 235), CYCLE("added", 7), CYCLE("hours", 2)],
      next: "tap",
    },
    {
      id: "planets",
      say: "planets.say",
      time: { civil: "2027-01-01", rate: 29.530589, playing: true },
      hide: ["cycle-tally"],
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 8.7e12, az: -1.2, el: 1.5, durationS: 8 },
      check: [
        { id: "J9-planets", fn: "physics.lap", args: ["Mercury"], path: "days", equals: 88 },
        { id: "J9-planets", fn: "physics.lap", args: ["Neptune"], path: "years", equals: 165 },
      ],
      next: "tap",
    },
    {
      id: "home",
      say: "home.say",
      time: SUNSET,
      observer: HILL(8),
      next: "tap",
    },
  ],
} satisfies LessonInput;
