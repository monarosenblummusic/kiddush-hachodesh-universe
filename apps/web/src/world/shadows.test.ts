/**
 * Shadows (ARCHITECTURE 5.7): the shader's CPU twin against the catalogue's eclipses (SPEC-SKY group `eclipses`),
 * and the choice of occulters from the real ephemeris.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { add, dot, length, normalize, scale, sub, vec3, type Vec3 } from "@khu/frames";
import { EARTH_SHADOW_RADIUS_KM, MOON_RADIUS_KM, SUN_RADIUS_KM } from "@khu/sky";
import { MAX_OCCULTERS, occultersFor, shadowCandidates, sunVisible } from "./shadows.ts";
import { positionsAt } from "./world.ts";

type V = { id: string; input: Record<string, number[] | number>; expected: Record<string, number | string> };
const vectors = JSON.parse(readFileSync(new URL("../../../../docs/reference/sky-vectors.json", import.meta.url), "utf8")) as { eclipses: V[] };
const ecl = (id: string) => vectors.eclipses.find((v) => v.id === id)!;
const v3 = (a: number[]): Vec3 => vec3(a[0]!, a[1]!, a[2]!);
const EARTH = [{ centre: vec3(0, 0, 0), radiusKm: EARTH_SHADOW_RADIUS_KM }];

/** The Moon's centre and its limb points nearest to and farthest from the shadow's axis. */
function moonPoints(v: V) {
  const sun = v3(v.input.sun_km as number[]);
  const moon = v3(v.input.moon_km as number[]);
  const axis = normalize(scale(sun, -1));
  const perp = normalize(sub(moon, scale(axis, dot(moon, axis))));
  return { sun, centre: moon, near: sub(moon, scale(perp, MOON_RADIUS_KM)), far: add(moon, scale(perp, MOON_RADIUS_KM)) };
}
const seen = (sun: Vec3, p: Vec3) => sunVisible(p, sun, SUN_RADIUS_KM, EARTH);

describe("shadows: the shader's formula on the CPU (ARCHITECTURE 5.7)", () => {
  it("total lunar eclipses (ECL-01, 02, 05): the whole Moon sees none of the Sun", () => {
    for (const id of ["ECL-01", "ECL-02", "ECL-05"]) {
      const m = moonPoints(ecl(id));
      for (const p of [m.centre, m.near, m.far]) expect(seen(m.sun, p)).toBe(0);
    }
  });
  it("the partial eclipse of 2023-10-28 (ECL-03): the near limb in the umbra, the rest in the penumbra", () => {
    const m = moonPoints(ecl("ECL-03"));
    expect(seen(m.sun, m.near)).toBe(0);
    expect(seen(m.sun, m.centre)).toBeGreaterThan(0);
    expect(seen(m.sun, m.far)).toBeGreaterThan(seen(m.sun, m.centre));
    expect(seen(m.sun, m.far)).toBeLessThan(1);
  });
  it("the penumbral eclipse of 2024-03-25 (ECL-04): dimmed near the axis, full sunlight on the far limb", () => {
    const m = moonPoints(ecl("ECL-04"));
    expect(seen(m.sun, m.near)).toBeGreaterThan(0);
    expect(seen(m.sun, m.near)).toBeLessThan(0.5);
    expect(seen(m.sun, m.far)).toBe(1);
  });
  it("solar eclipses from the catalogue's point of greatest eclipse (ECL-06 … 09): 1 − obscuration", () => {
    for (const id of ["ECL-06", "ECL-07", "ECL-08", "ECL-09"]) {
      const v = ecl(id);
      const got = sunVisible(vec3(0, 0, 0), v3(v.input.sun_from_site_km as number[]), SUN_RADIUS_KM, [{ centre: v3(v.input.moon_from_site_km as number[]), radiusKm: MOON_RADIUS_KM }]);
      expect(got).toBeCloseTo(1 - (v.expected.obscuration as number), 4);
    }
  });
  it("an occulter behind the point, or past the Sun, hides nothing", () => {
    expect(sunVisible(vec3(0, 0, 0), vec3(1e8, 0, 0), SUN_RADIUS_KM, [{ centre: vec3(-4e5, 0, 0), radiusKm: 1737 }])).toBe(1);
    expect(sunVisible(vec3(0, 0, 0), vec3(1e8, 0, 0), SUN_RADIUS_KM, [{ centre: vec3(2e8, 0, 0), radiusKm: 1e6 }])).toBe(1);
  });
});

describe("shadows: which bodies may hide the Sun (sky.shadowAt)", () => {
  const at = (jd: number) => (id: Parameters<Parameters<typeof occultersFor>[2]>[0]) => positionsAt(jd).bodies.get(id);
  it("14 March 2025 at greatest eclipse: the Earth shadows the Moon; five days later, nothing does", () => {
    const jd = 2460748.79162;
    expect(occultersFor("Moon", jd, at(jd))!.occulters.map((o) => o.id)).toEqual(["Earth"]);
    expect(occultersFor("Moon", jd + 5, at(jd + 5))!.occulters).toEqual([]);
  });
  it("8 April 2024 at greatest eclipse: the Moon shadows the Earth", () => {
    const jd = 2460409.26;
    const o = occultersFor("Earth", jd, at(jd))!;
    expect(o.occulters.map((x) => x.id)).toEqual(["Moon"]);
    expect(length(o.sun)).toBeGreaterThan(1.4e8);
  });
  it("candidates: a planet and its moons, moons of one planet, never more than four used", () => {
    expect(shadowCandidates("Earth")).toEqual(["Moon"]);
    expect(shadowCandidates("Io")).toEqual(expect.arrayContaining(["Jupiter", "Europa", "Ganymede", "Callisto"]));
    expect(shadowCandidates("Jupiter")).toEqual(expect.arrayContaining(["Io", "Europa"]));
    expect(MAX_OCCULTERS).toBe(4);
  });
});
