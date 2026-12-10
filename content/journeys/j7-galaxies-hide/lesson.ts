/**
 * Journey 7: Where the galaxies hide (JOURNEYS 6, Journey 7). The galaxies are the catalogue the sky draws
 * (2MRS and Cosmicflows-4, apps/web/public/data/galaxies); the places out past the Galaxy are named
 * (apps/web world/farPlaces.ts). The empty stripe is left empty and labelled (ARCHITECTURE 12.5).
 */
import type { LessonInput } from "@khu/lessons";

/** 22:00 in Jerusalem on 15 July 2026, the night after the new Moon. */
const SUMMER = { civil: "2026-07-15", offsetMin: 1140, rate: 0, playing: false, deepYears: 0 } as const;
const HILL = (az: number, alt: number, durationS = 4) => ({ ctl: "stand", site: "jerusalem", look: { az, alt }, durationS }) as const;
const FAR = (place: "outside" | "wedges" | "stripe", durationS = 10, fov?: number) => ({ ctl: "far", place, durationS, ...(fov ? { fov } : {}) }) as const;
const BAND = (path: string, near: number, tol: number) => ({ id: "J7-band", fn: "catalog.galaxiesInBand", args: [10], path, near, tol });

export const lesson = {
  id: "j7-galaxies-hide",
  number: 7,
  kind: "journey",
  titleKey: "title",
  minutes: 6,
  steps: [
    {
      id: "hill",
      say: "hill.say",
      time: SUMMER,
      show: ["milky-way", "galactic-equator", "ecliptic"],
      // Toward the south-east, where the two lines cross near Sagittarius.
      observer: HILL(150, 25),
      check: [
        { id: "J7-plane-tilt", fn: "sky.galacticTilt", args: [], near: 60.19, tol: 0.02 },
        { id: "J7-crossings", fn: "sky.galacticCrossings", args: [], path: "first", near: 90.02, tol: 0.02 },
        { id: "J7-crossings", fn: "sky.galacticCrossings", args: [], path: "second", near: 270.02, tol: 0.02 },
      ],
      next: "tap",
    },
    {
      id: "out",
      say: "out.say",
      // Out past the Galaxy, its glow switched off: only the galaxies, drawn as the subject (U4 audit B2). A wide
      // view, so that sky shows on both sides of the stripe.
      hide: ["milky-way", "galactic-equator", "ecliptic"],
      show: ["milky-way-off", "galaxies"],
      observer: FAR("outside", 10, 60),
      act: { kind: "choose", options: [{ id: "none", label: "out.none" }, { id: "way", label: "out.way" }, { id: "looked", label: "out.looked" }], reveal: "out.reveal" },
      check: [{ id: "J7-band", fn: "catalog.galaxiesInBand", args: [10], path: "inside", equals: 2927 }, BAND("sharePct", 3.3, 0.1), BAND("skyPct", 17.4, 0.1)],
      next: "goal",
    },
    {
      id: "us",
      say: "us.say",
      // Home, with the glow back on: it lies on the stripe. The galaxies keep their own look, in a wide view.
      hide: ["milky-way-off"],
      show: ["milky-way", "galaxies"],
      observer: { ...HILL(150, 40, 8), fov: 70 },
      next: "tap",
    },
    {
      id: "wedges",
      say: "wedges.say",
      hide: ["milky-way"],
      show: ["milky-way-off"],
      observer: FAR("wedges", 10),
      next: "tap",
    },
    {
      id: "pole",
      say: "pole.say",
      hide: ["milky-way-off"],
      show: ["milky-way"],
      // Toward the Galaxy's north pole, low in the west on this night.
      observer: { ...HILL(282, 37, 8), fov: 20 },
      check: [
        { id: "J7-pole-in", fn: "ephemeris.galacticConstellation", args: [0, 90], equals: "Coma Berenices" },
        { id: "J7-field-pole", fn: "catalog.galaxiesInField", args: [0, 90, 5], equals: 717 },
      ],
      next: "tap",
    },
    {
      id: "plane",
      say: "plane.say",
      // Toward the Milky Way's mid-line at galactic longitude 90°, in the north-east.
      observer: { ...HILL(51, 40, 4), fov: 20 },
      check: [
        { id: "J7-field-plane-in", fn: "ephemeris.galacticConstellation", args: [90, 0], equals: "Cygnus" },
        { id: "J7-field-plane", fn: "catalog.galaxiesInField", args: [90, 0, 5], equals: 1 },
      ],
      next: "tap",
    },
    {
      id: "stripe",
      say: "stripe.say",
      hide: ["milky-way"],
      show: ["milky-way-off"],
      observer: FAR("stripe", 10),
      next: "tap",
    },
    {
      id: "home",
      say: "home.say",
      time: { ...SUMMER, at: "sunset", offsetMin: 40 },
      hide: ["milky-way-off", "galaxies"],
      show: ["ecliptic", "moon-latitude", "galactic-equator"],
      observer: HILL(270, 15, 8),
      next: "tap",
    },
  ],
} satisfies LessonInput;
