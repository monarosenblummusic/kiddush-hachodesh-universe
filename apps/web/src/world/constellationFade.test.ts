/**
 * U4 audit B3: the stick figures in Explore are the figures seen from home. They fade out as the eye leaves home
 * (they have shrunk to nothing long before the Galaxy's edge), and a line to a star whose distance is not known
 * is drawn only from home, since from anywhere else no one knows where that star is.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PC_M } from "@khu/frames";
import { FAR_STAR_LINES_PC, FIGURE_FADE_PC, constellationSegments, figureFade, parseConstellations, seenSegments } from "./constellationLines.ts";
import { farPlace } from "./farPlaces.ts";

const DATA = join(import.meta.dirname, "..", "..", "public", "data");
const C = parseConstellations(JSON.parse(readFileSync(join(DATA, "constellations.json"), "utf8")));
const J2000 = 2451545;

function eyeOf(o: ReturnType<typeof farPlace>): [number, number, number] {
  if (o.anchor.kind !== "point" || o.controller.kind !== "orbit") throw new Error("an Orbit about a point");
  const p = o.anchor.position as unknown as { x: number; y: number; z: number };
  const d = o.controller.distanceMeters / PC_M;
  const a = o.controller.azimuth;
  const e = o.controller.elevation;
  return [p.x + d * Math.cos(e) * Math.cos(a), p.y + d * Math.cos(e) * Math.sin(a), p.z + d * Math.sin(e)];
}
/** Segments that draw something: both ends real directions, not a point. */
function drawn(s: Float32Array): number {
  let n = 0;
  for (let i = 0; i < s.length; i += 6) {
    const a = Math.hypot(s[i]!, s[i + 1]!, s[i + 2]!);
    const b = Math.hypot(s[i + 3]!, s[i + 4]!, s[i + 5]!);
    if (a > 0.5 && b > 0.5) n++;
  }
  return n;
}

describe("constellation lines away from home (U4 audit B3)", () => {
  it("full strength near home, gone well before the Galaxy's scale", () => {
    expect(FIGURE_FADE_PC).toEqual([200, 1000]);
    expect(figureFade(0)).toBe(1);
    expect(figureFade(50)).toBe(1);
    expect(figureFade(200)).toBe(1);
    expect(figureFade(600)).toBeCloseTo(0.5, 6);
    expect(figureFade(1000)).toBe(0);
    expect(figureFade(1e5)).toBe(0);
  });
  it("from above the Galaxy, with Explore's default settings, no figure line is drawn", () => {
    const eye = eyeOf(farPlace("above"));
    expect(figureFade(Math.hypot(...eye))).toBe(0);
    for (const p of ["centre", "outside", "wedges", "stripe"] as const) expect(figureFade(Math.hypot(...eyeOf(farPlace(p))))).toBe(0);
  });
  it("from home every line is drawn, the same as before", () => {
    const all = constellationSegments(C, [0, 0, 0], J2000);
    expect(Array.from(seenSegments(C, [0, 0, 0], J2000))).toEqual(Array.from(all));
    expect(drawn(seenSegments(C, [0, 0, 0], J2000))).toBe(all.length / 6);
  });
  it("away from home a line to a star of unknown distance is not drawn, and the rest are", () => {
    expect(FAR_STAR_LINES_PC).toBe(0.1);
    const away = seenSegments(C, [0, 0, 50], J2000);
    const total = constellationSegments(C, [0, 0, 50], J2000).length / 6;
    expect(away.length).toBe(total * 6);
    let touching = 0;
    for (const polys of Object.values(C.lines)) for (const l of polys) for (let j = 1; j < l.length; j++) if (C.far[l[j - 1]!] || C.far[l[j]!]) touching++;
    expect(touching).toBeGreaterThan(0);
    expect(drawn(away)).toBe(total - touching);
    // Still inside the Solar System's reach the eye is home.
    expect(drawn(seenSegments(C, [0, 0, 0.05], J2000))).toBe(total);
  });
});
