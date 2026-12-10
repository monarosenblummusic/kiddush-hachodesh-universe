/** Lesson 7: The secret of the leap year (STORYBOARDS 3, Lesson 7), with bridge beats 5a and 5b (STORYBOARDS 7.3, U2). */
import type { LessonInput } from "@khu/lessons";

export const lesson = {
  id: "07-leap-year",
  number: 7,
  titleKey: "title",
  minutes: 8,
  steps: [
    {
      id: "jar",
      // A still, chosen view (PHASE4-AUDIT R2): the hilltop on the evening of 1 Nisan 5787, a leap year, the clock stopped.
      time: { hebrew: { y: 5787, m: 1, d: 1 }, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 270, alt: 8 }, fov: 60, durationS: 3 },
      say: "jar.say",
      sources: [{ work: "rambam", ref: "6:10–11" }],
      show: ["leap-jar"],
      act: { kind: "press", action: "reveal", count: 4, button: "jar.button" },
      next: "goal",
    },
    {
      id: "cycle",
      say: "cycle.say",
      sources: [{ work: "rambam", ref: "6:11" }],
      act: { kind: "press", action: "reveal", count: 1, button: "cycle.button" },
      check: [
        { fn: "calendar.jar", args: [1], equals: "3,6,8,11,14,17,19" },
        { fn: "calendar.leapYearsOfCycle", equals: "3,6,8,11,14,17,19" },
        { fn: "calendar.jarEnd", args: [1], equals: 1 },
        // STORYBOARDS: with an empty jar at the start the rule gives year 9 in place of 8.
        { fn: "calendar.jar", args: [0], equals: "3,6,9,11,14,17,19" },
      ],
      next: "goal",
    },
    {
      id: "tally",
      say: "tally.say",
      hide: ["leap-jar"],
      show: ["cycle-tally"],
      check: [{ fn: "calendar.cycleMonths", equals: 235 }],
      next: "tap",
    },
    {
      id: "leftovers",
      say: "leftovers.say",
      sources: [{ work: "rambam", ref: "10:1" }],
      hide: ["cycle-tally"],
      show: ["cycle-leftovers"],
      check: [
        { fn: "calendar.cycleLeftover", args: ["ada"], equals: "0-0-0-0" },
        { fn: "calendar.cycleLeftover", args: ["shmuel"], equals: "0-1-485-0" },
        { fn: "ephemeris.cycleMinusSkyHours", args: [2026], near: 2.1, tol: 0.05 },
      ],
      next: "tap",
    },
    {
      id: "designer",
      say: "designer.say",
      hide: ["cycle-leftovers"],
      show: ["calendar-designer"],
      act: { kind: "press", action: "reveal", count: 4, button: "designer.button" },
      check: [
        { fn: "physics.earthCycleYears", equals: "1,2,3,8,11,19,334" },
        { fn: "physics.earthCycleHours", args: [19], near: 2.08, tol: 0.01 },
        { fn: "physics.earthCycleHours", args: [334], max: 1 },
      ],
      next: "goal",
    },
    {
      id: "worlds",
      say: "worlds.say",
      act: { kind: "press", action: "reveal", count: 2, button: "worlds.button" },
      check: [
        { id: "CA-Mars-Deimos-cycles", fn: "physics.worldCycles", args: ["Mars", "Deimos"], equals: "543/1,3259/6,16838/31,36935/68,792473/1459,3206827/5904" },
        { id: "CA-Saturn-Titan-cycles", fn: "physics.worldCycles", args: ["Saturn", "Titan"], equals: "672/1,673/1,37687/56,38360/57,382927/569,1187141/1764" },
        { id: "CA-Earth-Moon-cycles", fn: "physics.worldCycles", args: ["Earth", "Moon"], equals: "12/1,25/2,37/3,99/8,136/11,235/19" },
      ],
      next: "goal",
    },
    {
      id: "moonworld",
      say: "moonworld.say",
      observer: { ctl: "stand", body: "Moon", site: { lat: 0, lon: 0 }, look: { body: "Earth" }, fov: 60, durationS: 6 },
      check: [
        { id: "CA-Moon", fn: "physics.worldDay", args: ["Moon"], path: "dayDays", near: 29.530589, tol: 1e-6 },
        { id: "CA-Moon", fn: "physics.worldDay", args: ["Moon"], path: "daysInYear", near: 12.3683, tol: 1e-4 },
        { id: "CA-Earth-Moon-cycles", fn: "physics.worldDayCycles", args: ["Moon"], path: "has235in19", equals: true },
      ],
      next: "tap",
    },
    {
      id: "signs",
      say: "signs.say",
      sources: [
        { work: "rambam", ref: "4:2–3" },
        { work: "sanhedrin", ref: "11b" },
      ],
      hide: ["calendar-designer"],
      show: ["three-signs"],
      observer: { ctl: "stand", site: "jerusalem", look: { az: 90, alt: 10 }, fov: 60, durationS: 6 },
      time: { civil: "2027-03-20", offsetMin: 600, rate: 0, playing: false },
      act: { kind: "press", action: "reveal", count: 3, button: "signs.button" },
      next: "goal",
    },
    {
      id: "ribbons",
      say: "ribbons.say",
      hide: ["three-signs"],
      show: ["three-ribbons"],
      check: [
        { fn: "calendar.pesachSpreadDays", args: [5787, 5886], max: 31 },
        { fn: "ephemeris.pesachAfterEquinox", args: [5787, 5886], path: "min", min: 0 },
        { fn: "ephemeris.pesachAfterEquinox", args: [5787, 5886], path: "max", max: 40 },
      ],
      next: "tap",
    },
    {
      id: "day",
      say: "day.say",
      hide: ["three-ribbons"],
      next: "tap",
    },
  ],
} satisfies LessonInput;
