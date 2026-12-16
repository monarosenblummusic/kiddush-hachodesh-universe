/**
 * The names a lesson script may use, registered once (ARCHITECTURE 6.3, 7.6). Each list is plain data, so the
 * lesson tests can validate scripts without drawing anything. The drawings and the code behind each name are
 * in src/overlays/ and src/modes/learn/; tests check that every name here has one.
 */

/** Drawn in the sky, camera-relative, over everything else. */
export const SKY_OVERLAYS = [
  "thread",
  "ecliptic",
  "moon-latitude",
  "star-flag",
  "sun-flag",
  "molad-marker",
  "rambam-stations",
  // U3, Journey 5 (Fable's U3 audit, B2): drawn by the Stars layer, through the stars' own turn and refraction.
  "figures",
  "figure-orion",
  "figure-dipper",
  "ghost-orion",
  "ghost-dipper",
  "marks-orion",
  "marks-dipper",
  // U4, Journeys 6 and 7: drawn by the Galaxy layer (render/layers/GalaxyLayer.ts GalaxyCtx.marks) and the
  // Cosmic layer (the galaxies), from where the eye is.
  "milky-way",
  "milky-way-off",
  "galaxies",
  "galactic-equator",
  "galactic-centre",
  "eye-bubble",
  // Phase 4b: drawn by the Overlay layer with the instruments (render/Sky.tsx instrumentsAt).
  "light-beam",
  "shadow-cones",
  // Lesson 10 beat 6: the calendar ribbon round the Earth's orbit (Phase 4b).
  "orbit-ribbon",
  // U6, Play the calendar and Journey 9 (world/playScenes.ts).
  "jerusalem-line",
  "sun-star-flag",
  "earth-axis",
  "season-marks",
] as const;
/** The overlays above that the Galaxy and Cosmic layers draw (U4). */
export const GALAXY_OVERLAYS = ["milky-way", "milky-way-off", "galaxies", "galactic-equator", "galactic-centre", "eye-bubble"] as const;
/** The overlays above that the Stars layer draws (render/layers/StarsLayer.ts StarsCtx.figures and lines). */
export const STAR_OVERLAYS = ["figures", "figure-orion", "figure-dipper", "ghost-orion", "ghost-dipper", "marks-orion", "marks-dipper"] as const;
/** Panels beside the sky. */
export const PANEL_OVERLAYS = [
  "chalakim-clock",
  "daily-motion",
  "orbit-oval",
  "gap-chart",
  "two-reckonings",
  "two-evenings",
  "season-altitude",
  "stations",
  "quick-rules",
  "rambam-compare",
  "light-ride",
  // Phase 4b: Journey 1's stopwatch, Journey 2's two pictures and light meter, Journey 3's lap counter.
  "beam-stopwatch",
  "two-pictures",
  "light-meter",
  "lap-counter",
  "orbit-ribbon-key",
  // Phase 4, Lesson 4 (overlays/lessonPanels.tsx)
  "witness-map",
  "court",
  "mekudash",
  "beacons",
  "messengers",
  // Lesson 5
  "noon-shadow",
  "tekufah-orbit",
  "sun-distance",
  "tilt-model",
  "tilt-compare",
  "three-rulers",
  "tekufah-steps",
  // Lesson 6
  "twelve-moons",
  "calendar-ribbon",
  "leap-game",
  "leap-jar",
  "cycle-tally",
  "cycle-leftovers",
  "calendar-designer",
  "three-signs",
  "three-ribbons",
  "rh-machine",
  "gate-removed",
  "year-lengths",
  "keviyot-wall",
  "week-wheel",
  "birkat-timeline",
  "shmuel-gap",
  "day-designer",
  "tal-umatar",
  // Lesson 10
  "four-rulers",
  "pesach-drift",
  "pole-circle",
  "molad-drift",
] as const;
/** Parts of the app a lesson may bring out (U4: Lesson 10 beat 6 lets the learner climb the scale ladder). */
export const UI_OVERLAYS = [
  "scale-ladder",
  // U5, Journey 8: the small worlds, drawn by the Solar layer (render/layers/SolarLayer.ts updateBelt, updateComets),
  // and their panels (ui/BeltPanel.tsx, ui/CometPanel.tsx).
  "asteroids",
  "comets",
  "meteor-stream",
  "belt-panel",
  "comet-panel",
] as const;
/** The overlays above that U5 adds (Journey 8). */
export const SMALL_WORLD_OVERLAYS = ["asteroids", "comets", "meteor-stream", "belt-panel", "comet-panel"] as const;
export const OVERLAY_IDS = [...SKY_OVERLAYS, ...PANEL_OVERLAYS, ...UI_OVERLAYS] as const;
export type OverlayId = (typeof OVERLAY_IDS)[number];

/** Moments a "stop the clock" act aims at. */
export const GOAL_IDS = ["sidereal-return", "new-moon", "sun-at-centre"] as const;
export type GoalId = (typeof GOAL_IDS)[number];

/** What a "press" act's button does. */
export const ACTION_IDS = ["next-evening", "next-week", "plant-flags", "next-station", "open-calculator", "reveal", "next-noon", "next-new-moon", "birkat-morning"] as const;
export type ActionId = (typeof ACTION_IDS)[number];
