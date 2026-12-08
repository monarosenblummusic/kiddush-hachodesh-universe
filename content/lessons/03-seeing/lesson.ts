/** Lesson 3: Seeing the crescent (STORYBOARDS 3, Lesson 3). */
import type { LessonInput } from "@khu/lessons";

const SPRING = "2028-04-25"; // begins 30 Nisan 5788
const AUTUMN = "2027-10-30"; // begins 30 Tishrei 5788
const B1 = [4938, 2, 2] as const; // the Rambam's own example: the evening that begins 2 Iyar 4938 (SPEC-RAMBAM, vector B1)
const STAND = (look: { az: number; alt: number } | { body: string }, fov = 45) =>
  ({ ctl: "stand", site: "jerusalem", look, fov, durationS: 4 }) as const;
const b1 = (path: string, equals: string | number) => ({ fn: "calendar.visibility", args: [...B1], path, equals });

export const lesson = {
  id: "03-seeing",
  number: 3,
  titleKey: "title",
  minutes: 8,
  steps: [
    {
      id: "guess",
      say: "guess.say",
      time: { civil: SPRING, at: "sunset", rate: 0, playing: false },
      observer: STAND({ az: 291, alt: 16 }), // the Moon (az 291) centred and below the panel, whichever side it is on (PHASE3-AUDIT O4, N1)
      show: ["two-evenings"],
      act: {
        kind: "choose",
        options: [
          { id: "spring", label: "guess.spring" },
          { id: "autumn", label: "guess.autumn" },
        ],
        reveal: "guess.reveal",
      },
      check: [
        { fn: "ephemeris.crescent", args: [SPRING], path: "ageH", near: 20.5, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [SPRING], path: "deltaLonDeg", near: 10.0, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [AUTUMN], path: "ageH", near: 25.2, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [AUTUMN], path: "deltaLonDeg", near: 13.3, tol: 0.05 },
      ],
      next: "goal",
    },
    {
      id: "spring",
      say: "spring.say",
      observer: STAND({ body: "Moon" }),
      check: [
        { fn: "ephemeris.crescent", args: [SPRING], path: "moonAltDeg", near: 9.2, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [SPRING], path: "lagMin", near: 52, tol: 0.5 },
        { fn: "calendar.visibility", args: [5788, 1, 30], path: "verdict", equals: "VISIBLE" },
      ],
      next: "tap",
    },
    {
      id: "autumn",
      say: "autumn.say",
      time: { civil: AUTUMN, at: "sunset", rate: 0, playing: false },
      observer: STAND({ body: "Moon" }),
      check: [
        { fn: "ephemeris.crescent", args: [AUTUMN], path: "moonAltDeg", near: 2.8, tol: 0.05 },
        { fn: "ephemeris.crescent", args: [AUTUMN], path: "lagMin", near: 19, tol: 0.5 },
        { fn: "calendar.eveningOf", args: [AUTUMN], equals: "5788-7-30" },
        { fn: "calendar.visibility", args: [5788, 7, 30], path: "arc", equals: "6°22′00″" },
        { fn: "calendar.visibility", args: [5788, 7, 30], path: "verdict", equals: "NOT_VISIBLE" },
        { fn: "calendar.verdictOf", args: [SPRING], equals: "VISIBLE" },
        { fn: "calendar.verdictOf", args: [AUTUMN], equals: "NOT_VISIBLE" },
      ],
      next: "tap",
    },
    {
      id: "steep",
      say: "steep.say",
      hide: ["two-evenings"],
      show: ["ecliptic", "season-altitude"],
      time: { civil: "2028-03-20", at: "sunset", rate: 0, playing: false },
      observer: STAND({ az: 270, alt: 25 }, 90),
      check: [
        { fn: "ephemeris.moonAltitude", args: ["spring", 12, 0, 2028], path: "min", near: 8, tol: 0.5 },
        { fn: "ephemeris.moonAltitude", args: ["spring", 12, 0, 2028], path: "max", near: 10, tol: 0.5 },
      ],
      next: "tap",
    },
    {
      id: "shallow",
      say: "shallow.say",
      time: { civil: "2027-09-22", at: "sunset", rate: 0, playing: false },
      observer: STAND({ az: 255, alt: 25 }, 90),
      check: [
        { fn: "ephemeris.moonAltitude", args: ["autumn", 12, 0, 2028], path: "min", near: 5, tol: 0.5 },
        { fn: "ephemeris.moonAltitude", args: ["autumn", 12, 0, 2028], path: "max", near: 8, tol: 0.5 },
      ],
      next: "tap",
    },
    {
      id: "latitude",
      say: "latitude.say",
      sources: [{ work: "rambam", ref: "16:1" }],
      show: ["moon-latitude"],
      check: [
        { fn: "ephemeris.moonAltitude", args: ["autumn", 12, 0, 2028], path: "mean", near: 6, tol: 0.5 },
        { fn: "ephemeris.moonAltitude", args: ["autumn", 12, 5, 2028], path: "mean", near: 10, tol: 0.5 },
        { fn: "ephemeris.moonAltitude", args: ["autumn", 12, -5, 2028], path: "mean", max: 3 },
      ],
      next: "tap",
    },
    {
      id: "stations",
      say: "stations.say",
      sources: [{ work: "rambam", ref: "12–17" }],
      hide: ["season-altitude", "moon-latitude"],
      show: ["ecliptic", "stations", "rambam-stations"],
      time: { hebrew: { y: B1[0], m: B1[1], d: B1[2] }, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: STAND({ az: 285, alt: 10 }),
      act: { kind: "press", action: "next-station", count: 9, button: "stations.button" },
      check: [
        { fn: "calendar.eveningOf", args: ["1178-04-20"], equals: "4938-2-2" },
        b1("meanSun", "35°38′33″"),
        b1("trueSun", "37°09′"),
        b1("meanMoon", "53°36′39″"),
        b1("dblElong", "35°56′12″"),
        b1("correctCourseDeg", 108),
        b1("trueMoon", "48°36′"),
        b1("node", "177°30′"),
        b1("lat1", "−3°53′00″"),
        b1("long1", "11°27′00″"),
        b1("long2", "10°27′00″"),
        b1("lat2", "−4°03′00″"),
        b1("circuit", "1°01′00″"),
        b1("long3", "11°28′00″"),
        b1("adj4", "2°18′00″"),
        b1("long4", "13°46′00″"),
        b1("geo", "−2°35′00″"),
        b1("arc", "11°11′00″"),
        b1("stage", "LIMITS"),
        b1("verdict", "VISIBLE"),
      ],
      next: "goal",
    },
    {
      id: "rules",
      say: "rules.say",
      sources: [{ work: "rambam", ref: "17" }],
      hide: ["stations", "rambam-stations", "ecliptic"],
      show: ["quick-rules"],
      act: {
        kind: "choose",
        options: [
          { id: "narrow", label: "rules.narrow" },
          { id: "wide", label: "rules.wide" },
        ],
        reveal: "rules.reveal",
      },
      check: [
        { fn: "calendar.quickWindow", args: ["north"], path: "notSeenUpTo", max: 9 },
        { fn: "calendar.quickWindow", args: ["north"], path: "seenFrom", min: 15 },
        { fn: "calendar.quickWindow", args: ["south"], path: "notSeenUpTo", max: 10 },
        { fn: "calendar.quickWindow", args: ["south"], path: "seenFrom", min: 24 },
      ],
      next: "goal",
    },
    {
      id: "compare",
      say: "compare.say",
      sources: [{ work: "rambam", ref: "11" }],
      hide: ["quick-rules"],
      show: ["rambam-compare"],
      time: { civil: SPRING, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: STAND({ body: "Moon" }),
      check: [
        { fn: "ephemeris.rambamGap", args: [5788], path: "sunMean", near: 0.56, tol: 0.01 },
        { fn: "ephemeris.rambamGap", args: [5788], path: "moonWithin1", min: 0.5 },
        { fn: "ephemeris.rambamGap", args: [5788], path: "moonMax", max: 1.5 },
      ],
      next: "tap",
    },
    {
      id: "people",
      say: "people.say",
      hide: ["rambam-compare"],
      act: { kind: "press", action: "open-calculator", count: 1, button: "people.button" },
      next: "tap",
    },
  ],
} satisfies LessonInput;
