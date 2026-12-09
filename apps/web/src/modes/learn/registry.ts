/**
 * The names a lesson script may use, registered once (ARCHITECTURE 6.3, 7.6). Each list is plain data, so the
 * lesson tests can validate scripts without drawing anything. The drawings and the code behind each name are
 * in src/overlays/ and src/modes/learn/; tests check that every name here has one.
 */

/** Drawn in the sky, camera-relative, over everything else. */
export const SKY_OVERLAYS = ["thread", "ecliptic", "moon-latitude", "star-flag", "sun-flag", "molad-marker", "rambam-stations"] as const;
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
] as const;
export const OVERLAY_IDS = [...SKY_OVERLAYS, ...PANEL_OVERLAYS] as const;
export type OverlayId = (typeof OVERLAY_IDS)[number];

/** Moments a "stop the clock" act aims at. */
export const GOAL_IDS = ["sidereal-return", "new-moon"] as const;
export type GoalId = (typeof GOAL_IDS)[number];

/** What a "press" act's button does. */
export const ACTION_IDS = ["next-evening", "next-week", "plant-flags", "next-station", "open-calculator"] as const;
export type ActionId = (typeof ACTION_IDS)[number];
