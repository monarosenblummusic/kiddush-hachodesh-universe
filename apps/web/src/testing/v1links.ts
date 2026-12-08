/**
 * Version 1 links and the shape of what the old rig made of them (ARCHITECTURE 6.5, 12.3 rule 7).
 * The old rig's answers were recorded once in `url.v1-golden.json` (commit 7c1411d) and the rig is gone; the
 * Observer is tested against that file for good (`url.v2.test.ts`). Nothing in the app imports this file.
 */
import type { Position } from "@khu/frames";
import type { View } from "../url.ts";

/** The clock a link opens on when it has no `jd` (fixed, so the golden file does not depend on today). */
export const DEFAULT_JD = 2461000.5;
const J = "jd=2461383.5";
const BODIES = ["Sun", "Mercury", "Venus", "Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"] as const;

/** The table of ARCHITECTURE 6.5: each body, with and without `dist`, both modes, both languages, with and without `hd`, and malformed links. */
export const V1_LINKS: readonly string[] = [
  ...BODIES.flatMap((b) =>
    (["explore", "calculator"] as const).flatMap((mode) =>
      (["en", "he"] as const).flatMap((lang) => [`?${J}&mode=${mode}&focus=${b}&lang=${lang}`, `?${J}&mode=${mode}&focus=${b}&dist=2.5e7&lang=${lang}`]),
    ),
  ),
  ...BODIES.map((b) => `?${J}&mode=calculator&focus=${b}&lang=en&hd=4938-2-2`),
  `?${J}&mode=calculator&lang=he&hd=5787-8-1`,
  `?${J}&mode=calculator&lang=en&hd=1-7-1`,
  `?${J}&mode=calculator&lang=en&hd=9999-1-1`,
  `?${J}&mode=calculator&focus=Moon&dist=5e7&lang=en&hd=5786-13-1`,
  `?${J}&mode=calculator&lang=en&hd=x`,
  "?jd=banana&focus=Pluto&dist=-4&lang=fr&mode=explore",
  "?focus=Jupiter",
  "",
  "?mode=calculator",
  `?${J}&focus=Earth&dist=1e9&lang=en`,
  `?${J}&focus=Earth&dist=10&lang=en`,
  `?${J}&focus=Sun&dist=1e14&lang=en`,
  `?${J}&focus=Neptune&dist=1e15&lang=en`,
  `?${J}&focus=Moon&dist=1.5e7`,
  "?jd=2151432.6&focus=Moon&lang=en",
  "?jd=99999999&focus=Mars",
];

export type V1Answer = {
  link: string;
  view: View;
  /** The clock after the link is opened (the Calculator pins it). */
  jd: number;
  rig: { focus: string; distanceMeters: number; azimuth: number; elevation: number };
  position: Position;
  /** The three.js camera quaternion, x y z w. */
  quaternion: [number, number, number, number];
};

