/**
 * Journey 4: The Sun as a star (JOURNEYS 6, Journey 4). Noon on 1 Tishrei 5787; the stars from the catalogue the
 * sky draws (HYG v4.1), named by HYG id: 71456 Alpha Centauri A, 32263 Sirius, 27919 Betelgeuse.
 */
import type { LessonInput } from "@khu/lessons";

const DAY = "2026-09-12";
/** Noon in Jerusalem that day, 09:35 UT. */
const NOON = { civil: DAY, offsetMin: 575, rate: 0, playing: false } as const;
const HILL = { ctl: "stand", site: "jerusalem", look: { body: "Sun" }, durationS: 3 } as const;
const ACEN = "71456";
const SIRIUS = "32263";
const BETELGEUSE = "27919";
/** Out from the Sun toward a star, facing the Sun (or another star). */
const OUT = (toward: string, far: { ly?: number; au?: number }, look = "Sun") => ({ ctl: "space", toward, ...far, look: { star: look }, durationS: 6 }) as const;
const SUN_AT = (au: number, near: number) => ({ id: `J4-sun-${au}`, fn: "sky.sunMagnitude", args: [au], near, tol: 0.01 });
const ACEN_LY = { id: "J4-acen-ly", fn: "catalog.distance", args: [ACEN], path: "ly", near: 4.32, tol: 0.01 };

export const lesson = {
  id: "j4-sun-as-star",
  number: 4,
  kind: "journey",
  titleKey: "title",
  minutes: 6,
  steps: [
    {
      id: "noon",
      say: "noon.say",
      time: NOON,
      observer: HILL,
      act: { kind: "choose", options: [{ id: "neptune", label: "noon.neptune" }, { id: "thousand", label: "noon.thousand" }, { id: "years", label: "noon.years" }], reveal: "noon.reveal" },
      check: [SUN_AT(1, -26.74)],
      next: "goal",
    },
    {
      id: "out",
      say: "out.say",
      observer: OUT(ACEN, { au: 10000 }),
      check: [SUN_AT(30.07, -19.35), SUN_AT(100, -16.74), SUN_AT(1000, -11.74), SUN_AT(10000, -6.74)],
      next: "tap",
    },
    {
      id: "sirius",
      say: "sirius.say",
      observer: OUT(ACEN, { ly: 1.82 }),
      // A find step: no names on the sky until the hint (Fable's U3 audit, S1), as the Prologue does for the Moon.
      labels: "hidden",
      act: { kind: "tap", target: "Sun", hint: "sirius.hint", alt: "sirius.alt" },
      check: [
        { id: "J4-as-sirius", fn: "sky.sunDistanceForMagnitude", args: [-1.44], path: "ly", near: 1.82, tol: 0.01 },
        { id: "J4-as-sirius", fn: "sky.sunDistanceForMagnitude", args: [-1.44], path: "pc", near: 0.557, tol: 0.01 },
      ],
      next: "goal",
    },
    {
      id: "acen",
      say: "acen.say",
      // 4.316 light-years: a few hundred AU short of the star (4.3202), on the Sun's side, looking home. The HUD's
      // distance rounds to the 4.32 the words say (Fable's U3 audit, S4).
      observer: OUT(ACEN, { ly: 4.316 }),
      labels: "hidden",
      act: { kind: "tap", target: "Sun", hint: "acen.hint", alt: "acen.alt" },
      check: [
        ACEN_LY,
        { id: "J4-sun-from-acen", fn: "catalog.magnitudeFrom", args: ["Sun", ACEN], near: 0.441, tol: 0.005 },
        { id: "J4-sun-in", fn: "catalog.constellationFrom", args: ["Sun", ACEN], path: "name", equals: "Cassiopeia" },
        { id: "J4-sun-in", fn: "catalog.constellationFrom", args: ["Sun", ACEN], path: "raH", equals: 2.66 },
        { id: "J4-sun-in", fn: "catalog.constellationFrom", args: ["Sun", ACEN], path: "decDeg", equals: 60.8 },
      ],
      next: "goal",
    },
    {
      id: "turn",
      say: "turn.say",
      observer: OUT(ACEN, { ly: 4.316 }, SIRIUS),
      act: { kind: "tap", target: `star:hyg:${SIRIUS}`, hint: "turn.hint", alt: "turn.alt" },
      check: [
        { id: "J4-sirius-from-acen", fn: "catalog.magnitudeFrom", args: [SIRIUS, ACEN], near: -1.22, tol: 0.005 },
        { id: "J4-sirius-in", fn: "catalog.constellationFrom", args: [SIRIUS, ACEN], path: "name", equals: "Orion" },
        { id: "J4-sirius-shift", fn: "catalog.shiftFrom", args: [SIRIUS, ACEN], near: 27.0, tol: 0.1 },
        { id: "J4-sirius-betelgeuse", fn: "catalog.gapFrom", args: [SIRIUS, BETELGEUSE, ACEN], near: 1.4, tol: 0.1 },
        { id: "J4-sirius-betelgeuse", fn: "catalog.gapFrom", args: [SIRIUS, BETELGEUSE, "Sun"], near: 27.1, tol: 0.1 },
        { id: "J5-side-4.32", fn: "catalog.figureChange", args: ["orion", 4.32], near: 0.5, tol: 0.1 },
      ],
      next: "goal",
    },
    {
      id: "time",
      say: "time.say",
      observer: OUT(ACEN, { ly: 4.316 }),
      check: [
        ACEN_LY,
        // The day in Jerusalem whose light arrives here at 00:00 UT on 12 September 2026; the words name the month (JOURNEYS 6, note on beat 6).
        { id: "J4-seen-date", fn: "catalog.seenDate", args: [ACEN, 2461295.5], path: "hebrew", equals: "5782-2-17" },
      ],
      next: "tap",
    },
    {
      id: "sirius2",
      say: "sirius2.say",
      observer: OUT(SIRIUS, { ly: 8.59 }),
      check: [
        { fn: "catalog.distance", args: [SIRIUS], path: "ly", near: 8.6, tol: 0.05 },
        { id: "J4-sun-from-sirius", fn: "catalog.magnitudeFrom", args: ["Sun", SIRIUS], near: 1.936, tol: 0.005 },
        { id: "J4-sun-in-from-sirius", fn: "catalog.constellationFrom", args: ["Sun", SIRIUS], path: "name", equals: "Hercules" },
      ],
      next: "tap",
    },
    {
      id: "fade",
      say: "fade.say",
      observer: OUT(SIRIUS, { ly: 70.4 }),
      check: [
        { id: "J4-limit", fn: "sky.sunDistanceForMagnitude", args: [6.5], path: "ly", near: 70.4, tol: 0.1 },
        { id: "J4-limit", fn: "sky.sunDistanceForMagnitude", args: [6.5], path: "pc", near: 21.6, tol: 0.1 },
      ],
      next: "tap",
    },
    { id: "home", say: "home.say", time: NOON, observer: HILL, next: "tap" },
  ],
} satisfies LessonInput;
