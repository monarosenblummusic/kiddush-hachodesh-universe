/**
 * Journey 5: Orion falls apart (JOURNEYS 6, Journey 5). The stars from the catalogue the sky draws (HYG v4.1), by
 * HYG id; "orion-side" steps at right angles to the direction of Orion's belt and to the pole (journeys_numbers.py).
 */
import type { LessonInput } from "@khu/lessons";

const ORION = { Betelgeuse: "27919", Rigel: "24378", Bellatrix: "25273", Saiph: "27298", Alnitak: "26662", Alnilam: "26246", Mintaka: "25865" };
const DIPPER = { Dubhe: "53905", Merak: "53754", Phecda: "57828", Megrez: "59592", Alioth: "62757", Mizar: "65173", Alkaid: "67088" };
/** 21:00 in Jerusalem on 15 January 2026: Orion high in the south. */
const WINTER = { civil: "2026-01-15", offsetMin: 1140, rate: 0, playing: false, deepYears: 0 } as const;
/** 22:00 in Jerusalem on 15 April 2026: the Big Dipper high in the north. */
const SPRING = { civil: "2026-04-15", offsetMin: 1140, rate: 0, playing: false } as const;
const SIDE = (ly: number, look: string, fov?: number) => ({ ctl: "space", toward: "orion-side", ly, look: { star: look }, ...(fov ? { fov } : {}), durationS: 6 }) as const;
const SIDE_CHANGE = (ly: number, near: number) => ({ id: `J5-side-${ly}`, fn: "catalog.figureChange", args: ["orion", ly], near, tol: 0.1 });
const LY = (group: string, name: string, id: string, near: number) => ({
  id: `J5-${group === "orion" ? "dist" : "dipper-dist"}-${name}`,
  fn: "catalog.distance",
  args: [id],
  path: "ly",
  near,
  tol: 1,
});

export const lesson = {
  id: "j5-orion",
  number: 5,
  kind: "journey",
  titleKey: "title",
  minutes: 6,
  steps: [
    {
      id: "hill",
      say: "hill.say",
      time: WINTER,
      // The seven stars joined into the figure (Fable's U3 audit, B2).
      show: ["figure-orion"],
      observer: { ctl: "stand", site: "jerusalem", look: { az: 180, alt: 50 }, durationS: 3 },
      act: { kind: "choose", options: [{ id: "near", label: "hill.near" }, { id: "twenty", label: "hill.twenty" }, { id: "hundreds", label: "hill.hundreds" }], reveal: "hill.reveal" },
      check: [
        { id: "J5-orion-height", fn: "catalog.gapFrom", args: [ORION.Betelgeuse, ORION.Rigel, "Sun"], near: 18.6, tol: 0.1 },
        { id: "J5-belt", fn: "catalog.gapFrom", args: [ORION.Alnitak, ORION.Mintaka, "Sun"], near: 2.74, tol: 0.02 },
      ],
      next: "goal",
    },
    // Out to the side: the figure as it stands from here, the home figure as a ghost, and a ring on each of the seven.
    { id: "side", say: "side.say", show: ["ghost-orion", "marks-orion"], observer: SIDE(20, ORION.Alnilam), check: [SIDE_CHANGE(4.32, 0.5), SIDE_CHANGE(20, 2.2)], next: "tap" },
    // At 500 light-years Saiph sits nearest the middle of the scattered seven.
    { id: "gone", say: "gone.say", observer: SIDE(500, ORION.Saiph, 70), check: [SIDE_CHANGE(100, 9.9), SIDE_CHANGE(500, 40.8)], next: "tap" },
    {
      id: "depth",
      say: "depth.say",
      // Far out to the side, where the figure's depth lies across the view; Rigel sits nearest its middle.
      observer: SIDE(1500, ORION.Rigel, 70),
      act: { kind: "tap", target: `star:hyg:${ORION.Alnilam}`, hint: "depth.hint", alt: "depth.alt" },
      check: [
        LY("orion", "Bellatrix", ORION.Bellatrix, 252),
        LY("orion", "Betelgeuse", ORION.Betelgeuse, 498),
        LY("orion", "Saiph", ORION.Saiph, 647),
        LY("orion", "Mintaka", ORION.Mintaka, 692),
        LY("orion", "Alnitak", ORION.Alnitak, 736),
        LY("orion", "Rigel", ORION.Rigel, 863),
        LY("orion", "Alnilam", ORION.Alnilam, 1977),
        { id: "J5-depth", fn: "catalog.depth", args: ["orion"], path: "ratio", near: 7.8, tol: 0.1 },
      ],
      next: "goal",
    },
    {
      id: "dipper",
      say: "dipper.say",
      hide: ["figure-orion", "ghost-orion", "marks-orion"],
      show: ["figure-dipper", "ghost-dipper", "marks-dipper"],
      observer: SIDE(100, DIPPER.Megrez),
      check: [
        { id: "J5-dipper-100", fn: "catalog.figureChange", args: ["dipper", 100], near: 11.2, tol: 0.1 },
        LY("dipper", "Merak", DIPPER.Merak, 80),
        LY("dipper", "Megrez", DIPPER.Megrez, 81),
        LY("dipper", "Alioth", DIPPER.Alioth, 83),
        LY("dipper", "Phecda", DIPPER.Phecda, 83),
        LY("dipper", "Mizar", DIPPER.Mizar, 86),
        LY("dipper", "Alkaid", DIPPER.Alkaid, 104),
        LY("dipper", "Dubhe", DIPPER.Dubhe, 123),
      ],
      next: "tap",
    },
    {
      id: "deep",
      say: "deep.say",
      time: { ...SPRING, deepYears: 100000 },
      // The Dipper as it will stand, over today's Dipper as a ghost.
      hide: ["marks-dipper"],
      // Facing the Dipper's middle, so an upright phone holds it too.
      observer: { ctl: "stand", site: "jerusalem", look: { az: 357, alt: 53 }, durationS: 6 },
      check: [
        { id: "J5-dipper-time", fn: "catalog.gapAt", args: [DIPPER.Dubhe, DIPPER.Alkaid, 0], near: 25.709, tol: 0.005 },
        { id: "J5-dipper-time", fn: "catalog.gapAt", args: [DIPPER.Dubhe, DIPPER.Alkaid, 100000], near: 27.177, tol: 0.005 },
      ],
      next: "tap",
    },
    {
      id: "mazalot",
      say: "mazalot.say",
      time: { ...SPRING, deepYears: 0 },
      // The mazalot: every figure, and the Sun's road through the twelve.
      hide: ["figure-dipper", "ghost-dipper"],
      show: ["ecliptic", "figures"],
      observer: { ctl: "stand", site: "jerusalem", look: { az: 240, alt: 35 }, durationS: 3 },
      next: "tap",
    },
  ],
} satisfies LessonInput;
