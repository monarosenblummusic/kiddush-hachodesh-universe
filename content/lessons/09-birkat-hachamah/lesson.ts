/** Lesson 9: Birkat HaChamah (STORYBOARDS 3, Lesson 9), with bridge beat 5a (STORYBOARDS 7.3, U2). */
import type { LessonInput } from "@khu/lessons";

export const lesson = {
  id: "09-birkat-hachamah",
  number: 9,
  titleKey: "title",
  minutes: 8,
  steps: [
    {
      id: "fourth",
      // A still, chosen view (PHASE4-AUDIT R2): the hilltop at sunset on 7 April 2037, as the night of Wednesday begins.
      time: { civil: "2037-04-07", at: "sunset", rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 280, alt: 5 }, fov: 60, durationS: 3 },
      say: "fourth.say",
      sources: [{ work: "berachot", ref: "59b" }],
      check: [{ fn: "calendar.tekufah", args: [1, 2], equals: "4-0-0" }],
      next: "tap",
    },
    {
      id: "wheel",
      say: "wheel.say",
      sources: [{ work: "rambam", ref: "9:3" }],
      show: ["week-wheel"],
      act: { kind: "press", action: "reveal", count: 2, button: "wheel.button" },
      check: [
        { fn: "calendar.shmuelWeekShift", equals: "1-6" },
        { fn: "calendar.shmuelCycleDays", args: [4], equals: 5 },
        { fn: "calendar.shmuelCycleDays", args: [28], equals: 35 },
      ],
      next: "goal",
    },
    {
      id: "gemara",
      say: "gemara.say",
      sources: [{ work: "berachot", ref: "59b" }],
      check: [
        { fn: "calendar.birkatYears", args: [5730, 5800], equals: "5741,5769,5797" },
        { id: "S7", fn: "calendar.tekufah", args: [5769, 2], equals: "4-0-0" },
        { id: "S8", fn: "calendar.tekufah", args: [5797, 2], equals: "4-0-0" },
      ],
      next: "tap",
    },
    {
      id: "mornings",
      say: "mornings.say",
      hide: ["week-wheel"],
      show: ["birkat-timeline"],
      observer: { ctl: "stand", site: "jerusalem", look: { az: 85, alt: 8 }, fov: 70, durationS: 4 },
      act: { kind: "press", action: "birkat-morning", count: 3, button: "mornings.button" },
      check: [
        { id: "S7", fn: "calendar.birkatMorning", args: [5769], equals: "2009-04-08" },
        { id: "S8", fn: "calendar.birkatMorning", args: [5797], equals: "2037-04-08" },
        { fn: "calendar.birkatMorning", args: [5741], equals: "1981-04-08" },
        { fn: "calendar.eveningOf", args: ["2009-04-08"], equals: "5769-1-15" },
      ],
      next: "goal",
    },
    {
      id: "gap",
      say: "gap.say",
      sources: [{ work: "rambam", ref: "9:3–5" }],
      hide: ["birkat-timeline"],
      show: ["shmuel-gap"],
      time: { civil: "2037-03-20", rate: 0, playing: false },
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 6e11, az: 0, el: 1.4, durationS: 6 },
      check: [
        { fn: "ephemeris.marchEquinox", args: [2037], equals: "2037-03-20" },
        { fn: "calendar.tekufahCivil", args: [5797, 2], equals: "2037-04-07" },
        { fn: "ephemeris.shmuelAfterEquinox", args: [2037], near: 18.4, tol: 0.05 },
        { fn: "ephemeris.shmuelGapPer128", args: [2037], near: 1, tol: 0.05 },
      ],
      next: "tap",
    },
    {
      id: "days",
      say: "days.say",
      hide: ["shmuel-gap"],
      show: ["day-designer"],
      act: { kind: "press", action: "reveal", count: 4, button: "days.button" },
      check: [
        { id: "CA-Earth-days-cycles", fn: "physics.worldDayCycles", args: ["Earth"], path: "cycles", equals: "365/1,1461/4,10592/29,12053/33,46751/128,199057/545" },
      ],
      next: "goal",
    },
    {
      id: "rain",
      say: "rain.say",
      sources: [{ work: "taanit", ref: "10a" }],
      hide: ["day-designer"],
      show: ["tal-umatar"],
      check: [
        { id: "T1", fn: "calendar.talUmatar", args: [5787], equals: "2026-12-04" },
        { id: "T2", fn: "calendar.talUmatar", args: [5788], equals: "2027-12-05" },
        { id: "T3", fn: "calendar.talUmatar", args: [5789], equals: "2028-12-04" },
        { fn: "calendar.talUmatar", args: [5861], equals: "2100-12-05" },
        { fn: "calendar.talUmatar", args: [5864], equals: "2103-12-06" },
      ],
      next: "tap",
    },
    {
      id: "slow",
      say: "slow.say",
      hide: ["tal-umatar"],
      next: "tap",
    },
  ],
} satisfies LessonInput;
