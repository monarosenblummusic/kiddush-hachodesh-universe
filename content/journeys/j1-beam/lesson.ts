/** Journey 1: Ride a beam of light (JOURNEYS 6, Journey 1). The planets stand where they stood on 4 October 2021. */
import type { LessonInput } from "@khu/lessons";

const DAY = "2021-10-04";
const HILL = { ctl: "stand", site: "jerusalem", look: { az: 262, alt: 2 }, durationS: 3 } as const;
const LT = (body: string, near: number) => ({ id: `J1-${body}`, fn: "ephemeris.lightMinutesFromSun", args: [body, DAY], near, tol: 0.02 });

export const lesson = {
  id: "j1-beam",
  number: 1,
  kind: "journey",
  titleKey: "title",
  minutes: 5,
  steps: [
    {
      id: "sunset",
      say: "sunset.say",
      time: { civil: DAY, at: "sunset", rate: 0, playing: false },
      observer: HILL,
      act: { kind: "choose", options: [{ id: "yes", label: "sunset.yes" }, { id: "no", label: "sunset.no" }], reveal: "sunset.reveal" },
      check: [{ id: "J1-AU", fn: "sky.lightTimeSeconds", args: [1], near: 499.005, tol: 0.001 }, LT("Earth", 8.32)],
      next: "goal",
    },
    {
      id: "ride",
      say: "ride.say",
      // The beam leaves the Sun 8.32 minutes before sunset, so that it lands on the hilltop at sunset; the clock runs
      // through beats 2 to 4 at the pace chosen in the stopwatch (flag P4b-A1, U2-AUDIT O1).
      time: { civil: DAY, at: "sunset", offsetMin: -8.32, rate: 1 / 86400, playing: true },
      show: ["light-ride", "light-beam", "beam-stopwatch"],
      // From above the Sun's road, so the beam is seen from the side as it goes (Phase 4b).
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 3.2e11, az: 0.3, el: 1.5, durationS: 5 },
      next: "tap",
    },
    {
      id: "inner",
      say: "inner.say",
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 3.5e11, az: 0.3, el: 1.2, durationS: 4 },
      check: [LT("Mercury", 3.07), LT("Venus", 6.06)],
      next: "tap",
    },
    {
      id: "arrive",
      say: "arrive.say",
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 6e8, az: 0.3, el: 0.3, durationS: 4 },
      check: [
        { id: "J1-Moon", fn: "ephemeris.moonLightSeconds", args: [DAY], near: 1.2616, tol: 0.0005 },
        { id: "J1-EarthWidth", fn: "sky.lightMillisecondsAcross", args: [12756.274], near: 42.6, tol: 0.1 },
        { id: "J1-AU", fn: "sky.lightTimeSeconds", args: [1], near: 499.005, tol: 0.001 },
      ],
      next: "tap",
    },
    {
      id: "race",
      hide: ["light-ride", "light-beam", "beam-stopwatch"],
      time: { rate: 1 / 24, playing: false },
      say: "race.say",
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 7e12, az: 0.3, el: 1.3, durationS: 5 },
      act: { kind: "choose", options: [{ id: "min", label: "race.min" }, { id: "hours", label: "race.hours" }, { id: "days", label: "race.days" }], reveal: "race.reveal" },
      check: [LT("Mars", 13.58), LT("Jupiter", 41.69), LT("Saturn", 82.65), LT("Uranus", 164.13), LT("Neptune", 248.86)],
      next: "goal",
    },
    {
      id: "echo",
      say: "echo.say",
      observer: { ...HILL, look: { az: 100, alt: 20 } },
      check: [{ id: "J1-Moon", fn: "ephemeris.moonLightSeconds", args: [DAY], near: 1.2616, tol: 0.0005 }],
      next: "tap",
    },
    {
      id: "voyager",
      say: "voyager.say",
      time: { civil: "2026-12-08", rate: 0, playing: false },
      observer: { ctl: "orbit", focus: "Voyager1", distanceMeters: 5e12, az: 0.5, el: 0.4, durationS: 6 },
      check: [
        { id: "J1-Voyager", fn: "sky.lightTimeHours", args: [173.376539577151], near: 24.0321, tol: 0.001 },
        // The app's own Voyager 1 table at the stated date gives what the words say (U2-AUDIT S6).
        { fn: "ephemeris.lightHoursToEarth", args: ["Voyager1", "2026-12-08"], near: 24.03, tol: 0.005 },
        { id: "J1-lightday", fn: "sky.lightDayAu", near: 173.14, tol: 0.01 },
        // The nearest star, from the catalogue the sky draws (U3; HYG 71456, Alpha Centauri A).
        { id: "J1-AlphaCen", fn: "catalog.distance", args: ["71456"], path: "ly", near: 4.32, tol: 0.01 },
      ],
      next: "tap",
    },
    { id: "home", say: "home.say", time: { civil: DAY, at: "sunset", offsetMin: 20, rate: 0, playing: false }, observer: HILL, next: "tap" },
  ],
} satisfies LessonInput;
