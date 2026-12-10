/** Lesson 10: The long view (STORYBOARDS 3, Lesson 10), with bridge beat 2a as a panel (P4-A1) and beat 6 on the ladder (U4). */
import type { LessonInput } from "@khu/lessons";

const TISHREI_5787 = { y: 5787, m: 7, d: 1 };
const POLARIS = "Polaris";
const THUBAN = "Thuban";
const VEGA = "Vega";

export const lesson = {
  id: "10-long-view",
  number: 10,
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "rulers",
      // A still, chosen view (PHASE4-AUDIT R2): the hilltop at sunset on the March equinox of 2027, the clock stopped.
      time: { civil: "2027-03-20", at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 270, alt: 8 }, fov: 60, durationS: 3 },
      say: "rulers.say",
      sources: [
        { work: "rambam", ref: "9:1" },
        { work: "rambam", ref: "10:1" },
      ],
      show: ["four-rulers"],
      check: [
        { fn: "ephemeris.yearMinutesOver", args: ["shmuel", 2026], near: 11.25, tol: 0.05 },
        { fn: "ephemeris.yearMinutesOver", args: ["ada", 2026], near: 6.67, tol: 0.05 },
        { fn: "ephemeris.yearMinutesOver", args: ["civil", 2026], near: 0.45, tol: 0.05 },
        { fn: "ephemeris.yearsPerDay", args: ["ada", 2026], near: 216, tol: 1 },
      ],
      next: "tap",
    },
    {
      id: "pesach",
      say: "pesach.say",
      hide: ["four-rulers"],
      show: ["pesach-drift"],
      act: { kind: "press", action: "reveal", count: 2, button: "pesach.button" },
      check: [
        { fn: "calendar.pesachRange", args: [5761, 5860], path: "first", equals: "03-26" },
        { fn: "calendar.pesachRange", args: [5761, 5860], path: "last", equals: "04-25" },
        { fn: "calendar.pesachRange", args: [6761, 6860], path: "first", equals: "03-31" },
        { fn: "calendar.pesachRange", args: [6761, 6860], path: "last", equals: "04-30" },
        { fn: "calendar.pesachRange", args: [8761, 8860], path: "first", equals: "04-09" },
        { fn: "calendar.pesachRange", args: [8761, 8860], path: "last", equals: "05-08" },
      ],
      next: "goal",
    },
    {
      id: "pole",
      say: "pole.say",
      hide: ["pesach-drift"],
      show: ["pole-circle"],
      act: { kind: "press", action: "reveal", count: 3, button: "pole.button" },
      check: [
        { id: "PRE-11", fn: "sky.poleNearest", args: [POLARIS, 1900, 2300, 1], path: "year", near: 2102, tol: 1 },
        { id: "PRE-11", fn: "sky.poleNearest", args: [POLARIS, 1900, 2300, 1], path: "polarDistance", near: 0.4603, tol: 0.0001 },
        { id: "PRE-12", fn: "sky.poleNearest", args: [THUBAN, -3500, -2000, 1], path: "year", near: -2796, tol: 1 },
        { id: "PRE-12", fn: "sky.poleNearest", args: [THUBAN, -3500, -2000, 1], path: "polarDistance", near: 0.0977, tol: 0.0001 },
        // The words round it to "around the year 13,600" (PHASE4-AUDIT R3): a Model of a 26,000-year turn.
        { id: "PRE-13", fn: "sky.poleNearest", args: [VEGA, 12000, 16000, 2], path: "year", near: 13594, tol: 2 },
        { id: "PRE-13", fn: "sky.poleNearest", args: [VEGA, 12000, 16000, 2], path: "declination", near: 84.324, tol: 0.001 },
      ],
      next: "goal",
    },
    {
      id: "molad",
      say: "molad.say",
      sources: [{ work: "rambam", ref: "6:3" }],
      hide: ["pole-circle"],
      show: ["molad-drift", "molad-marker"],
      time: { hebrew: TISHREI_5787, at: "molad", rate: 0, playing: false },
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 1.4e9, az: 0.6, el: 1.35, durationS: 4 },
      check: [
        { fn: "ephemeris.moladMonthOverSkySeconds", near: 0.46, tol: 0.02 },
        { fn: "ephemeris.newMoonMinusMolad", args: [4938, 4947], path: "mean", near: -0.7, tol: 0.05 },
        { fn: "ephemeris.newMoonMinusMolad", args: [5780, 5789], path: "mean", near: -2.1, tol: 0.05 },
      ],
      next: "tap",
    },
    {
      id: "proof",
      say: "proof.say",
      // SPEC-RAMBAM section 0: chapter 17 is cited by chapter only (PHASE3-AUDIT S7).
      sources: [{ work: "rambam", ref: "17" }],
      hide: ["molad-drift", "molad-marker"],
      next: "tap",
    },
    {
      id: "statement",
      say: "statement.say",
      sources: [{ work: "rambam", ref: "5:2–3" }],
      next: "tap",
    },
    {
      id: "pullback",
      say: "pullback.say",
      // The calendar ribbon wound round the Earth's orbit (STORYBOARDS 10 beat 6; owner's choice, 10 Dec 2026).
      show: ["scale-ladder", "orbit-ribbon", "orbit-ribbon-key"],
      check: [
        { fn: "calendar.orbitRibbon", path: "months", equals: 235 },
        { fn: "calendar.orbitRibbon", path: "leapYears", equals: 7 },
        { fn: "calendar.orbitRibbon", path: "nisanEarliestDays", near: -7.81, tol: 0.05 },
        { fn: "calendar.orbitRibbon", path: "nisanLatestDays", near: 19.46, tol: 0.05 },
      ],
      time: { civil: "2027-04-21", at: "sunset", offsetMin: 90, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 0, alt: 30 }, fov: 80, durationS: 4 },
      next: "tap",
    },
  ],
} satisfies LessonInput;
