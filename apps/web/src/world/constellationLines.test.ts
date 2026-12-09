/** U3 item 5: constellation lines drawn between the stars as they are seen from the eye, at the stars' date. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import journeys from "../../../../docs/reference/journeys-numbers.json";
import { constellationSegments, parseConstellations } from "./constellationLines.ts";

const DATA = join(import.meta.dirname, "..", "..", "public", "data");
const C = parseConstellations(JSON.parse(readFileSync(join(DATA, "constellations.json"), "utf8")));
const proper = JSON.parse(readFileSync(join(DATA, "names", "proper.json"), "utf8")) as [number, string, string][];
const idOf = (name: string) => String(proper.find((p) => p[1] === name)![0]);
const J2000 = 2451545;
const deg = (a: number[], b: number[]) => (Math.acos(Math.max(-1, Math.min(1, a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!))) * 180) / Math.PI;
const dirOf = (k: number, obs: [number, number, number], jd: number) => {
  const s = constellationSegments(C, obs, jd, [k, k]);
  return [s[0]!, s[1]!, s[2]!];
};

describe("constellation lines", () => {
  it("J5-dipper-time (MOT-04): Dubhe to Alkaid is 25.709° from the Sun now and 27.177° in 100,000 years", () => {
    const n = (journeys as unknown as { numbers: { id: string; value: number[]; tolerance: number }[] }).numbers;
    const want = n.find((x) => x.id === "J5-dipper-time")!;
    const d = C.ids.indexOf(idOf("Dubhe"));
    const a = C.ids.indexOf(idOf("Alkaid"));
    expect(deg(dirOf(d, [0, 0, 0], J2000), dirOf(a, [0, 0, 0], J2000))).toBeCloseTo(want.value[0]!, 2);
    expect(Math.abs(deg(dirOf(d, [0, 0, 0], J2000), dirOf(a, [0, 0, 0], J2000)) - want.value[0]!)).toBeLessThan(want.tolerance);
    const later = J2000 + 100_000 * 365.25;
    expect(Math.abs(deg(dirOf(d, [0, 0, 0], later), dirOf(a, [0, 0, 0], later)) - want.value[1]!)).toBeLessThan(want.tolerance);
  });
  it("every line of every constellation becomes segments: unit vectors, two per segment", () => {
    const s = constellationSegments(C, [0, 0, 0], J2000);
    const segs = Object.values(C.lines).flat().reduce((n, l) => n + l.length - 1, 0);
    expect(s.length).toBe(segs * 6);
    for (let i = 0; i < s.length; i += 3) expect(Math.hypot(s[i]!, s[i + 1]!, s[i + 2]!)).toBeCloseTo(1, 6);
  });
  it("seen from elsewhere the figure changes; a star with no distance stays put", () => {
    const b = C.ids.indexOf(idOf("Betelgeuse"));
    const r = C.ids.indexOf(idOf("Rigel"));
    const home = deg(dirOf(b, [0, 0, 0], J2000), dirOf(r, [0, 0, 0], J2000));
    const away = deg(dirOf(b, [0, 0, 50], J2000), dirOf(r, [0, 0, 50], J2000));
    expect(Math.abs(home - away)).toBeGreaterThan(1);
    const nd = C.far.findIndex((f) => f);
    expect(nd).toBeGreaterThanOrEqual(0);
    expect(dirOf(nd, [0, 0, 50], J2000)).toEqual(dirOf(nd, [0, 0, 0], J2000 + 1e7));
  });
});
