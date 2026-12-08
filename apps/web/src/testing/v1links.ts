/**
 * Version 1 links and what the old rig made of them (ARCHITECTURE 6.5, 12.3 rule 7).
 * Used only by tests: `url.v1-golden.test.ts` records and checks `url.v1-golden.json`, and the
 * parity suite compares the Observer with it. Nothing in the app imports this file.
 */
import { PerspectiveCamera } from "three";
import { hebrewToEday } from "@khu/calendar";
import { civilFromJd } from "@khu/time";
import { scale, type Position } from "@khu/frames";
import { DEFAULT_VIEW, parseView, type View } from "../url.ts";
import { cameraOffset, clampDistance } from "../world/camera.ts";
import { DEFAULT_DISTANCE, cameraPosition, minDistance, world } from "../world/world.ts";
import { toThree } from "../render/toThree.ts";
import { hebrewFromCivil } from "../modes/calculator/model.ts";
import { pinTarget } from "../modes/calculator/pin.ts";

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

const aim = new PerspectiveCamera();

/** What the old rig shows for a link: main.tsx, then the Calculator's pin, then Sky.tsx's first frame. */
export function oldRigAnswer(link: string): V1Answer {
  const view = parseView(link, { ...DEFAULT_VIEW, jd: DEFAULT_JD, lang: "en" });
  // main.tsx
  let jd = view.jd;
  const hasDist = new URLSearchParams(link).has("dist");
  const rig = {
    focus: view.focus,
    distanceMeters: clampDistance(hasDist ? view.distanceMeters : DEFAULT_DISTANCE[view.focus], minDistance(view.focus)),
    azimuth: -1.2,
    elevation: 0.35,
  };
  // CalculatorPanel: today's Hebrew date if the link has none, then the pin.
  if (view.mode === "calculator") {
    const h = view.hdate ?? hebrewFromCivil(civilFromJd(jd));
    const p = pinTarget(hebrewToEday(h.y, h.m, h.d));
    if (p.kind === "pinned") jd = p.jd;
  }
  // Sky.tsx, first frame.
  const saved = world.rig;
  world.rig = { ...rig, flight: null };
  try {
    const position = cameraPosition(jd, 0);
    aim.position.set(0, 0, 0);
    aim.up.set(0, 1, 0);
    aim.lookAt(toThree(scale(cameraOffset(world.rig), -1)).normalize());
    const q = aim.quaternion;
    // JSON has no undefined and no −0; keep the answer to what JSON can hold exactly.
    const { hdate, ...rest } = view;
    const quaternion: V1Answer["quaternion"] = [q.x, q.y, q.z, q.w];
    if ([position.x, position.y, position.z, ...quaternion].some((v) => Object.is(v, -0))) throw new Error(`−0 in the answer for ${link}`);
    return { link, view: hdate ? { ...rest, hdate } : rest, jd, rig, position: { ...position }, quaternion };
  } finally {
    world.rig = saved;
  }
}
