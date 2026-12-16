/**
 * Journey 8: Rocks and ice (docs/U5-PLAN.md section 4). The asteroids are the file the app draws
 * (apps/web/public/data/smallbodies, from the JPL Small-Body Database); the comets are the comet table
 * (packages/ephemeris comets.data.ts). Every number is computed again by docs/reference/journeys_numbers.py journey_8.
 */
import type { LessonInput } from "@khu/lessons";

/** Midnight in Jerusalem on the night of 12 to 13 August 2026 (21:00 UT), the night of the Perseids. */
const PERSEIDS = { civil: "2026-08-12", offsetMin: 1260, rate: 0, playing: false, deepYears: 0 } as const;
const NIGHT_JD = 2461265.375;
/** The days the Earth's closest pass to Swift–Tuttle's orbit is looked for. */
const PASS: [number, number] = [2461263.5, 2461266.5];
const HILL = (az: number, alt: number, durationS = 4) => ({ ctl: "stand", site: "jerusalem", look: { az, alt }, durationS }) as const;
const ABOVE_SUN = (distanceMeters: number, durationS = 8) => ({ ctl: "orbit", focus: "Sun", distanceMeters, az: -1.2, el: 1.45, durationS }) as const;
const RADIANT = (path: string, near: number) => ({ id: "J8-radiant", fn: "ephemeris.radiant", args: ["SwiftTuttle", ...PASS, NIGHT_JD], path, near, tol: 1 });
const HALLEY = (path: string, near: number, tol: number) => ({ id: "J8-halley", fn: "ephemeris.comet", args: ["Halley"], path, near, tol });

export const lesson = {
  id: "j8-rocks-ice",
  number: 8,
  kind: "journey",
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "hill",
      say: "hill.say",
      time: PERSEIDS,
      // Toward the point the streaks come from, low in the north-east.
      observer: HILL(36, 24),
      act: { kind: "choose", options: [{ id: "star", label: "hill.star" }, { id: "rock", label: "hill.rock" }, { id: "dust", label: "hill.dust" }], reveal: "hill.reveal" },
      check: [RADIANT("az", 36), RADIANT("alt", 24)],
      next: "goal",
    },
    {
      id: "belt",
      say: "belt.say",
      show: ["asteroids"],
      observer: ABOVE_SUN(9e11),
      act: { kind: "choose", options: [{ id: "km", label: "belt.km" }, { id: "thousands", label: "belt.thousands" }, { id: "millions", label: "belt.millions" }], reveal: "belt.reveal" },
      check: [
        { id: "J8-spacing", fn: "catalog.asteroidSpacing", args: [], path: "numbered", equals: 870924 },
        { id: "J8-spacing", fn: "catalog.asteroidSpacing", args: [], path: "km", equals: 2700000 },
        { id: "J8-spacing", fn: "catalog.asteroidSpacing", args: [], path: "moons", equals: 7 },
        { id: "J8-mass", fn: "catalog.beltMassPct", args: [], near: 3, tol: 0.5 },
      ],
      next: "goal",
    },
    {
      id: "gaps",
      say: "gaps.say",
      show: ["asteroids", "belt-panel"],
      observer: ABOVE_SUN(9e11, 2),
      check: [
        { id: "J8-gaps", fn: "physics.resonanceAu", args: [3, 1], near: 2.5, tol: 0.01 },
        { id: "J8-gap-31", fn: "catalog.gapPct", args: [3, 1], near: 2, tol: 1 },
        { id: "J8-gaps", fn: "physics.resonanceAu", args: [5, 2], near: 2.83, tol: 0.01 },
        { id: "J8-gaps", fn: "physics.resonanceAu", args: [7, 3], near: 2.96, tol: 0.01 },
        { id: "J8-gaps", fn: "physics.resonanceAu", args: [2, 1], near: 3.28, tol: 0.01 },
      ],
      next: "tap",
    },
    {
      id: "trojans",
      say: "trojans.say",
      hide: ["belt-panel"],
      show: ["asteroids"],
      // From high above the Sun, Jupiter turned to the foot of the screen, so it and both swarms lie clear of the
      // lesson panel on a desktop and a phone (U5 audit B3).
      observer: { ctl: "orbit", focus: "Sun", distanceMeters: 4.4e12, az: 2.22, el: 1.5, durationS: 8 },
      check: [
        { id: "J8-lagrange", fn: "physics.lagrangeAngle", args: [], near: 60, tol: 0.01 },
        { id: "J8-trojans", fn: "catalog.trojans", args: [NIGHT_JD], path: "ahead", equals: 2976 },
        { id: "J8-trojans", fn: "catalog.trojans", args: [NIGHT_JD], path: "behind", equals: 2024 },
        { id: "J8-trojans", fn: "catalog.trojans", args: [NIGHT_JD], path: "medAhead", near: 62, tol: 1 },
      ],
      next: "tap",
    },
    {
      id: "far",
      say: "far.say",
      // Halley at its farthest; the clock runs a year a second, so it falls in toward the Sun.
      time: { civil: "1948-02-10", rate: 365.25, playing: true },
      hide: ["asteroids"],
      show: ["comets"],
      observer: ABOVE_SUN(9e12, 6),
      check: [{ id: "J8-halley", fn: "ephemeris.comet", args: ["Halley"], path: "farthestMonth", equals: "1948-02" }, HALLEY("aphelion", 35.3, 0.1)],
      next: "tap",
    },
    {
      id: "near",
      say: "near.say",
      // Close to the Sun, the clock at a day a second: the tails grow and swing round.
      time: { civil: "1986-01-01", rate: 1, playing: true },
      show: ["comets"],
      observer: { ctl: "orbit", focus: "Halley", distanceMeters: 6e10, el: 1.2, durationS: 6 },
      check: [
        { id: "J8-halley", fn: "ephemeris.comet", args: ["Halley"], path: "closestMonth", equals: "1986-02" },
        HALLEY("q", 0.57, 0.01),
        HALLEY("years", 76, 1),
      ],
      next: "tap",
    },
    {
      id: "stream",
      say: "stream.say",
      // The morning of 12 August 2026 (UT), when the Earth is in the stream.
      time: { civil: "2026-08-12", offsetMin: 600, rate: 0, playing: false },
      show: ["comets", "meteor-stream"],
      observer: { ctl: "orbit", focus: "Earth", distanceMeters: 4e10, el: 1.0, durationS: 8 },
      check: [
        { id: "J8-swift", fn: "ephemeris.comet", args: ["SwiftTuttle"], path: "closestMonth", equals: "1992-12" },
        { id: "J8-swift", fn: "ephemeris.comet", args: ["SwiftTuttle"], path: "years", near: 133, tol: 1 },
        { id: "J8-crossing", fn: "ephemeris.streamCrossing", args: ["SwiftTuttle", ...PASS], path: "date", equals: "2026-08-12" },
        { id: "J8-crossing", fn: "ephemeris.streamCrossing", args: ["SwiftTuttle", ...PASS], path: "moonDistances", near: 0.17, tol: 0.02 },
        RADIANT("speed", 59),
      ],
      next: "tap",
    },
    {
      id: "home",
      say: "home.say",
      time: PERSEIDS,
      hide: ["comets", "meteor-stream"],
      observer: HILL(36, 24, 8),
      sources: [{ work: "berachot", ref: "58b" }],
      next: "tap",
    },
  ],
} satisfies LessonInput;
