/** Journey 2: The molad seen from the Moon (JOURNEYS 6, Journey 2; the set piece of JOURNEYS 5.7). Tishrei 5787. */
import type { LessonInput } from "@khu/lessons";

const TISHREI = { y: 5787, m: 7, d: 1 };
const HILL_WEST = { ctl: "stand", site: "jerusalem", look: { az: 265, alt: 4 }, durationS: 3 } as const;
/** The middle of the Moon's near side, looking up at the Earth. */
const ON_MOON = { ctl: "stand", body: "Moon", site: { lat: 0, lon: 0 }, look: { body: "Earth" }, durationS: 6 } as const;
const AT = (id: string, path: string, near: number, tol: number) => ({ id, fn: "ephemeris.atMolad", args: [5787, 0], path, near, tol });
const EVE = (d: number) => `J2-eve-5787-7-${d}`;
const RAMBAM = (y: number, m: number, d: number, verdict: string) => ({ id: `J2-rambam-${y}-${m}-${d}`, fn: "calendar.visibilityText", args: [y, m, d], path: "verdict", equals: verdict });

export const lesson = {
  id: "j2-molad-moon",
  number: 2,
  kind: "journey",
  titleKey: "title",
  minutes: 7,
  steps: [
    {
      id: "rosh",
      say: "rosh.say",
      sources: [{ work: "rambam", ref: "17" }],
      time: { hebrew: TISHREI, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: HILL_WEST,
      check: [
        { id: EVE(1), fn: "ephemeris.evening", args: [5787, 7, 1], path: "elong", near: 7.09, tol: 0.02 },
        { id: EVE(1), fn: "ephemeris.evening", args: [5787, 7, 1], path: "moonLit", near: 0.38, tol: 0.02 },
        RAMBAM(5787, 7, 1, "NOT_VISIBLE"),
      ],
      next: "tap",
    },
    {
      id: "turn",
      say: "turn.say",
      sources: [{ work: "rambam", ref: "6:1" }],
      time: { hebrew: TISHREI, at: "molad", rate: 0, playing: false },
      observer: ON_MOON,
      act: { kind: "choose", options: [{ id: "thin", label: "turn.thin" }, { id: "half", label: "turn.half" }, { id: "full", label: "turn.full" }], reveal: "turn.reveal" },
      check: [
        { id: "J2-molad-jd", fn: "time.moladJd", args: [5787, 0], near: 2461295.2765, tol: 0.0001 },
        { id: "J2-molad-civil", fn: "time.moladCivil", args: [5787, 0], equals: "2026-09-11 18:38 UT" },
      ],
      next: "goal",
    },
    {
      id: "whole",
      say: "whole.say",
      // Beside the Earth in the sky, the Moon as the hilltop sees it; a day back and on (U2-AUDIT O1).
      show: ["two-pictures"],
      check: [
        AT("J2-earth-lit", "earthLit", 99.47, 0.02),
        AT("J2-moon-lit", "moonLit", 0.53, 0.02),
        AT("J2-sum", "sum", 100.0, 0.05),
        AT("J2-earth-diam", "earthDiam", 1.927, 0.005),
        AT("J2-elong", "elong", 8.36, 0.02),
        { id: "J2-width-ratio", fn: "sky.earthOverMoon", path: "width", near: 3.67, tol: 0.01 },
      ],
      next: "tap",
    },
    {
      id: "light",
      say: "light.say",
      hide: ["two-pictures"],
      show: ["light-meter"],
      check: [
        AT("J2-earth-lux", "earthLux", 15.31, 0.05),
        AT("J2-earth-mag", "earthMag", -16.95, 0.02),
        { id: "J2-moon-lux", fn: "sky.magnitudeToLux", args: [-12.717], near: 0.31, tol: 0.005 },
        { id: "J2-ratio", fn: "sky.fullEarthOverFullMoon", near: 48.8, tol: 0.1 },
      ],
      next: "tap",
    },
    {
      id: "month",
      say: "month.say",
      hide: ["light-meter"],
      sources: [{ work: "rambam", ref: "6:3" }],
      time: { rate: 1, playing: true },
      check: [
        { id: "J2-libration-lon", fn: "ephemeris.librationRange", args: [5787, 0, 366], path: "lonMin", near: -7.93, tol: 0.05 },
        { id: "J2-libration-lon", fn: "ephemeris.librationRange", args: [5787, 0, 366], path: "lonMax", near: 7.68, tol: 0.05 },
        { id: "J2-libration-lat", fn: "ephemeris.librationRange", args: [5787, 0, 366], path: "latMin", near: -6.81, tol: 0.05 },
        { id: "J2-libration-lat", fn: "ephemeris.librationRange", args: [5787, 0, 366], path: "latMax", near: 6.87, tol: 0.05 },
      ],
      next: "tap",
    },
    {
      id: "early",
      say: "early.say",
      time: { civil: "2026-09-10", at: "newMoon", rate: 0, playing: false },
      observer: ON_MOON,
      check: [
        { id: "J2-true-new", fn: "ephemeris.trueNewMoon", args: [5787, 0], path: "civil", equals: "2026-09-11 03:27 UT" },
        { id: "J2-molad-minus-new", fn: "ephemeris.trueNewMoon", args: [5787, 0], path: "moladMinusNewH", near: 15.18, tol: 0.02 },
        { id: "J2-new-earth-lit", fn: "ephemeris.trueNewMoon", args: [5787, 0], path: "earthLit", near: 99.98, tol: 0.02 },
      ],
      next: "tap",
    },
    {
      id: "eclipses",
      say: "eclipses.say",
      // The Earth's and the Moon's shadow cones (U2-AUDIT O1).
      show: ["shadow-cones"],
      time: { jd: 2460748.7908, rate: 0, playing: false },
      observer: ON_MOON,
      check: [
        { id: "J2-le-covered", fn: "ephemeris.lunarEclipseFromMoon", args: [2460748.79162], path: "covered", equals: true },
        { id: "J2-le-earth-radius", fn: "ephemeris.lunarEclipseFromMoon", args: [2460748.79162], path: "earthR", near: 0.91, tol: 0.003 },
        { id: "J2-le-sun-radius", fn: "ephemeris.lunarEclipseFromMoon", args: [2460748.79162], path: "sunR", near: 0.267, tol: 0.003 },
        { id: "J2-se-umbra-width", fn: "ephemeris.solarEclipseSpot", args: [2460409.262836], path: "width", near: 193, tol: 30 },
        { id: "J2-se-spot-angle", fn: "ephemeris.solarEclipseSpot", args: [2460409.262836], path: "spotArcmin", near: 1.9, tol: 0.5 },
      ],
      next: "tap",
    },
    {
      id: "seen",
      say: "seen.say",
      hide: ["shadow-cones"],
      sources: [{ work: "rambam", ref: "17" }],
      time: { hebrew: { y: 5787, m: 7, d: 2 }, at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: HILL_WEST,
      check: [
        { id: EVE(2), fn: "ephemeris.evening", args: [5787, 7, 2], path: "elong", near: 19.43, tol: 0.02 },
        { id: EVE(2), fn: "ephemeris.evening", args: [5787, 7, 2], path: "moonLit", near: 2.86, tol: 0.02 },
        RAMBAM(5787, 7, 2, "VISIBLE"),
        { id: "J2-example-moon-lit", fn: "ephemeris.evening", args: [4938, 2, 2], path: "moonLit", near: 1.09, tol: 0.02 },
        { id: "J2-example-earth-lit", fn: "ephemeris.evening", args: [4938, 2, 2], path: "earthLit", near: 98.91, tol: 0.02 },
        RAMBAM(4938, 2, 2, "VISIBLE"),
      ],
      next: "tap",
    },
  ],
} satisfies LessonInput;
