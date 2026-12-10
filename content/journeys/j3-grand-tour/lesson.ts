/** Journey 3: Grand tour of the planets (JOURNEYS 6, Journey 3). */
import type { LessonInput } from "@khu/lessons";

const TISHREI = { y: 5787, m: 7, d: 1 };
const SUN = (world: string, width: number, fullMoons?: number) => [
  { id: `J3-sun-${world}`, fn: "sky.sunFrom", args: [world], path: "width", near: width, tol: 0.02 },
  ...(fullMoons !== undefined ? [{ id: `J3-sun-${world}`, fn: "sky.sunFrom", args: [world], path: "fullMoons", near: fullMoons, tol: 5 }] : []),
];
const YEAR = (world: string, near: number) => ({ id: `J3-year-${world}`, fn: "physics.yearInEarthYears", args: [world], near, tol: 0.01 });
/** Stand on a world where the thing the beat names is up, and face it (U2-AUDIT B3). */
const STAND = (body: string, lon: number, face: string) => ({ ctl: "stand", body, site: { lat: 10, lon }, look: { body: face }, durationS: 6 }) as const;

export const lesson = {
  id: "j3-grand-tour",
  number: 3,
  kind: "journey",
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "widths",
      say: "widths.say",
      time: { hebrew: TISHREI, at: "molad", rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 265, alt: 4 }, durationS: 3 },
      check: [
        { id: "J2-sun-diam", fn: "ephemeris.atMolad", args: [5787, 0], path: "sunDiam", near: 0.531, tol: 0.005 },
        { id: "J2-moon-diam", fn: "ephemeris.atMolad", args: [5787, 0], path: "moonDiam", near: 0.525, tol: 0.005 },
      ],
      next: "tap",
    },
    {
      id: "mercury",
      say: "mercury.say",
      observer: STAND("Mercury", -105, "Sun"), // morning: the Sun 24° up in the east
      act: { kind: "choose", options: [{ id: "day", label: "mercury.day" }, { id: "year", label: "mercury.year" }], reveal: "mercury.reveal" },
      check: [...SUN("Mercury", 82.6), { fn: "physics.dayAndYear", args: ["Mercury"], path: "dayDays", near: 176, tol: 0.5 }, { fn: "physics.dayAndYear", args: ["Mercury"], path: "yearDays", near: 88, tol: 0.5 }],
      next: "goal",
    },
    {
      id: "mars",
      say: "mars.say",
      time: { civil: "2026-09-12", rate: 0, playing: false },
      observer: STAND("Mars", -150, "Earth"), // evening twilight: the Earth 18° up in the west
      check: [
        ...SUN("Mars", 20.98),
        { id: "J3-mars-earth-moon-sep", fn: "ephemeris.earthFromMars", args: ["2026-09-12"], path: "sepArcmin", near: 4.6, tol: 0.2 },
        { id: "J3-mars-lighttime", fn: "ephemeris.earthFromMars", args: ["2026-09-12"], path: "lightMin", near: 14.9, tol: 0.1 },
        { id: "J3-earth-from-mars", fn: "sky.planetMagnitude", args: ["Earth", 1.015228719, 0.839719504, 95.898219, 2005.541667], near: -2.549, tol: 0.01 },
        YEAR("Mars", 1.88),
      ],
      next: "tap",
    },
    {
      id: "phobos",
      say: "phobos.say",
      // The clock is held so Phobos is where you land facing it (U2-REAUDIT R2); Play runs it at 1.2 hours a second.
      time: { rate: 0.05, playing: false },
      observer: STAND("Mars", -45, "Phobos"), // night: Phobos 24° up in the west, where it rose
      check: [
        { id: "J3-phobos-period", fn: "sky.moonRise", args: ["Phobos"], path: "periodH", near: 7.65, tol: 0.01 },
        { id: "J3-phobos-rise", fn: "sky.moonRise", args: ["Phobos"], path: "riseH", near: 11.11, tol: 0.02 },
        { id: "J3-deimos-rise", fn: "sky.moonRise", args: ["Deimos"], path: "riseH", near: 131.4, tol: 0.2 },
        { fn: "physics.monthsPerYear", args: ["Mars", "Phobos"], near: 2153, tol: 1 },
      ],
      next: "tap",
    },
    {
      id: "jupiter",
      say: "jupiter.say",
      // The counter ticks: four laps of Io, two of Europa, one of Ganymede (U2-AUDIT O1).
      show: ["lap-counter"],
      time: { rate: 1, playing: true },
      observer: { ctl: "orbit", focus: "Jupiter", distanceMeters: 2.5e9, az: 0, el: 1.45, durationS: 6 },
      check: [
        ...SUN("Jupiter", 6.14),
        { id: "J3-io-europa", fn: "sky.jupiterResonance", path: "europaIo", near: 2.0073, tol: 0.0005 },
        { id: "J3-io-europa", fn: "sky.jupiterResonance", path: "ganymedeEuropa", near: 2.0147, tol: 0.0005 },
        { id: "J3-laplace", fn: "sky.jupiterResonance", path: "residual", near: 0, tol: 0.002 },
        // One lap of Ganymede holds four of Io and two of Europa (the counter's numbers).
        { fn: "sky.jupiterLaps", args: [7.2], path: "io", equals: 4 },
        { fn: "sky.jupiterLaps", args: [7.2], path: "europa", equals: 2 },
        { fn: "sky.jupiterLaps", args: [7.2], path: "ganymede", equals: 1 },
        YEAR("Jupiter", 11.86),
      ],
      next: "tap",
    },
    {
      id: "saturn",
      say: "saturn.say",
      hide: ["lap-counter"],
      time: { rate: 0, playing: false },
      observer: { ctl: "orbit", focus: "Saturn", distanceMeters: 6e8, az: 2.2, el: -0.4, durationS: 6 },
      check: [...SUN("Saturn", 3.34), YEAR("Saturn", 29.45), { fn: "physics.monthsPerYear", args: ["Saturn", "Titan"], near: 672.98, tol: 0.05 }],
      next: "tap",
    },
    {
      id: "uranus",
      say: "uranus.say",
      observer: { ctl: "orbit", focus: "Uranus", distanceMeters: 2.5e8, az: 1, el: 0.3, durationS: 6 },
      check: [
        { id: "J3-tilt-uranus", fn: "physics.tilt", args: ["Uranus"], near: 97.77, tol: 0.01 },
        { id: "J3-tilt-earth-mars", fn: "physics.tilt", args: ["Earth"], near: 23.44, tol: 0.01 },
        { id: "J3-tilt-earth-mars", fn: "physics.tilt", args: ["Mars"], near: 25.19, tol: 0.01 },
        YEAR("Uranus", 84.01),
      ],
      next: "tap",
    },
    {
      id: "neptune",
      say: "neptune.say",
      observer: { ctl: "orbit", focus: "Neptune", distanceMeters: 2.5e8, az: 1, el: 0.3, durationS: 6 },
      act: { kind: "choose", options: [{ id: "faint", label: "neptune.faint" }, { id: "star", label: "neptune.star" }, { id: "moons", label: "neptune.moons" }], reveal: "neptune.reveal" },
      // Then on to Pluto, inside this beat (P4b-A2): stand where Charon hangs high and never moves.
      afterChoice: { observer: STAND("Pluto", 30, "Charon"), say: "neptune.pluto" },
      check: [
        ...SUN("Neptune", 1.06, 447),
        YEAR("Neptune", 164.79),
        { id: "CA-Pluto-lock", fn: "physics.plutoCharon", path: "spinD", near: 6.3872, tol: 0.0005 },
        { id: "CA-Pluto-lock", fn: "physics.plutoCharon", path: "monthD", near: 6.3872, tol: 0.0005 },
        ...SUN("Pluto", 0.81),
      ],
      next: "goal",
    },
    {
      id: "home",
      say: "home.say",
      sources: [{ work: "bereshit", ref: "1:14–16" }],
      time: { hebrew: TISHREI, at: "molad", rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 265, alt: 4 }, durationS: 6 },
      next: "tap",
    },
  ],
} satisfies LessonInput;
