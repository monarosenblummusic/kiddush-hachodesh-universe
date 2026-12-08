/**
 * ARCHITECTURE 4.3 depth bands, 12.2 "Depth bands (new)" and 12.4 M2.
 * Every item of a layer lies inside exactly one band; bands do not overlap; a band keeps
 * far ÷ near ≤ 100,000 unless one cluster alone spans more; no far plane ever cuts an item.
 */
import { describe, expect, it } from "vitest";
import { BODY_RADIUS_KM, KM_PER_AU } from "@khu/ephemeris";
import { MAX_PASSES, MAX_RANGE, depthBands, depthRange, earthMoonWeight, enlargement, sunEnlargement, type DepthBand, type DepthItem } from "./camera.ts";
import { solarDepthItems, solarPlacements } from "./solar.ts";
import { cameraDistanceTo, observerWorld } from "./world.ts";
import { observerPose, orbitAt } from "./observer.ts";

const lo = (i: DepthItem) => i.distance - i.radius;
const hi = (i: DepthItem) => i.distance + i.radius;

/** An item lies inside a band when no plane of the band cuts it (an item around the eye: its far side is in range). */
function inside(item: DepthItem, b: DepthBand): boolean {
  const nearOk = lo(item) > 0 ? lo(item) >= b.near : hi(item) >= b.near;
  return nearOk && hi(item) <= b.far;
}

function checkBands(items: readonly DepthItem[], bands: readonly DepthBand[]): void {
  // Every item is listed in exactly one band, and lies inside it.
  const seen = new Map<number, number>();
  bands.forEach((b, k) => b.items.forEach((i) => seen.set(i, (seen.get(i) ?? 0) + 1) && expect(inside(items[i]!, b), `item ${i} in band ${k}`).toBe(true)));
  for (let i = 0; i < items.length; i++) expect(seen.get(i), `item ${i}`).toBe(hi(items[i]!) > 0 ? 1 : undefined);
  // Drawn farthest first; the bands do not overlap.
  for (let k = 1; k < bands.length; k++) expect(bands[k]!.far).toBeLessThanOrEqual(bands[k - 1]!.near);
  for (const b of bands) {
    expect(b.near).toBeGreaterThan(0);
    expect(b.far).toBeGreaterThan(b.near);
  }
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe("depthBands (ARCHITECTURE 4.3)", () => {
  it("one band, equal to depthRange, when everything fits in 100,000 : 1", () => {
    const items = [
      { distance: 1e8, radius: 6.4e6 },
      { distance: 4e8, radius: 1.7e6 },
    ];
    const bands = depthBands(items);
    expect(bands).toHaveLength(1);
    expect({ near: bands[0]!.near, far: bands[0]!.far }).toEqual(depthRange(items));
    expect([...bands[0]!.items].sort()).toEqual([0, 1]);
  });

  it("with nothing to draw there is still one pass, with depthRange's empty range", () => {
    expect(depthBands([])).toEqual([{ ...depthRange([]), items: [] }]);
  });

  it("splits a layer that spans more than 100,000 : 1, and draws the far band first", () => {
    const items = [
      { distance: 1e3, radius: 10 },
      { distance: 1e12, radius: 1e6 },
    ];
    const bands = depthBands(items);
    expect(bands).toHaveLength(2);
    expect(bands[0]!.items).toEqual([1]);
    expect(bands[1]!.items).toEqual([0]);
    checkBands(items, bands);
    for (const b of bands) expect(b.far / b.near).toBeLessThanOrEqual(MAX_RANGE);
  });

  it("a planet and a moon in front of it are one cluster, so one band", () => {
    const items = [
      { distance: 1e7, radius: 6.4e6 },
      { distance: 9e6, radius: 1e3 },
    ];
    const bands = depthBands(items);
    expect(bands).toHaveLength(1);
    checkBands(items, bands);
  });

  it("a cluster that alone spans more than 100,000 : 1 gets one band that covers its farthest item", () => {
    const items = [
      { distance: 1e6, radius: 1e6 - 1 }, // from 1 m to 2,000 km
      { distance: 1.5e6, radius: 1e6 },
    ];
    const bands = depthBands(items);
    expect(bands).toHaveLength(1);
    expect(bands[0]!.far).toBeGreaterThanOrEqual(2.5e6);
    checkBands(items, bands);
  });

  it("an item around the eye keeps its far side in range", () => {
    const items = [
      { distance: 0, radius: 7e8 },
      { distance: 1.5e11, radius: 7e6 },
    ];
    const bands = depthBands(items);
    checkBands(items, bands);
  });

  it("an item wholly behind the eye is in no band; the rest are banded as usual", () => {
    const items = [
      { distance: -5e8, radius: 7e6 },
      { distance: 1e3, radius: 10 },
      { distance: 1e12, radius: 1e6 },
    ];
    const bands = depthBands(items);
    expect(bands.flatMap((b) => b.items).sort()).toEqual([1, 2]);
    checkBands([items[1]!, items[2]!], depthBands([items[1]!, items[2]!]));
  });

  it("never more than the pass budget; merged bands still cover every item", () => {
    const items = Array.from({ length: 20 }, (_, k) => ({ distance: 10 ** (k + 1), radius: 1 }));
    for (const max of [1, 2, 3, MAX_PASSES]) {
      const bands = depthBands(items, max);
      expect(bands.length).toBeLessThanOrEqual(max);
      checkBands(items, bands);
    }
  });

  it("random layers: every item in exactly one band, no overlap, 100,000 : 1 unless one cluster spans more", () => {
    const r = rng(42);
    for (let n = 0; n < 500; n++) {
      const count = 1 + Math.floor(r() * 12);
      const items = Array.from({ length: count }, () => {
        const distance = 10 ** (r() * 14);
        return { distance, radius: distance * 10 ** (-1 - r() * 8) };
      });
      const bands = depthBands(items);
      checkBands(items, bands);
      expect(bands.length).toBeLessThanOrEqual(MAX_PASSES);
      for (const b of bands) {
        if (b.far / b.near <= MAX_RANGE * (1 + 1e-12)) continue;
        // Wider than 100,000 : 1 only for one cluster, or after merging to keep the budget.
        const sorted = b.items.map((i) => items[i]!).sort((a, c) => lo(a) - lo(c));
        const oneCluster = sorted.every((it, k) => k === 0 || lo(it) <= Math.max(...sorted.slice(0, k).map(hi)));
        expect(oneCluster || bands.length === MAX_PASSES).toBe(true);
      }
    }
  });
});

describe("M2: no body is cut off by a far plane (ARCHITECTURE 12.4)", () => {
  const DATES = [2451545.0, 2461383.5, 2461650.25];
  const ANGLES = [
    { azimuth: -1.2, elevation: 0.35 },
    { azimuth: 0, elevation: 0 },
    { azimuth: 2.5, elevation: -1.1 },
  ];

  function layerAt(focus: "Mars" | "Mercury" | "Sun", distanceMeters: number, jd: number, angle: (typeof ANGLES)[number]) {
    const o = orbitAt(focus, { distanceMeters, ...angle });
    const camera = observerPose(o, observerWorld, jd, 0).position;
    const planetFactor = enlargement(distanceMeters, false);
    const weight = earthMoonWeight(cameraDistanceTo("Earth", camera, jd));
    const placed = solarPlacements(camera, jd, { planetFactor, sunFactor: sunEnlargement(planetFactor), earthMoonWeight: weight });
    // Depth along the line of sight: near and far are planes, not spheres.
    const { items, ids } = solarDepthItems(placed, observerPose(o, observerWorld, jd, 0).forward);
    // Version 1 measured from the eye, not along the line of sight.
    const v1Range = depthRange(solarDepthItems(placed).items);
    return { items, ids, bands: depthBands(items), v1Range };
  }

  /** Each named body that is in front of the eye lies inside a band. */
  function expectInsideBands(at: ReturnType<typeof layerAt>, bodies: readonly string[]) {
    checkBands(at.items, at.bands);
    for (const b of bodies) {
      const i = at.ids.indexOf(b as never);
      expect(i, b).toBeGreaterThanOrEqual(0);
      if (hi(at.items[i]!) <= 0) continue;
      const band = at.bands.find((x) => x.items.includes(i))!;
      expect(inside(at.items[i]!, band), b).toBe(true);
    }
  }

  const MARS_800 = BODY_RADIUS_KM.Mars * 1000 + 800e3;
  const MERCURY_800 = BODY_RADIUS_KM.Mercury * 1000 + 800e3;
  const MERCURY_FROM_SUN = 0.387 * KM_PER_AU * 1000;

  for (const jd of DATES)
    for (const angle of ANGLES) {
      it(`800 km above Mars: the Sun, Saturn, Uranus and Neptune each lie inside a band (jd ${jd}, az ${angle.azimuth})`, () => {
        const at = layerAt("Mars", MARS_800, jd, angle);
        expectInsideBands(at, ["Sun", "Saturn", "Uranus", "Neptune"]);
        // More than 100,000 : 1, so more than one band.
        expect(at.bands.length).toBeGreaterThan(1);
      });

      it(`800 km above Mercury: the outer planets each lie inside a band (jd ${jd}, az ${angle.azimuth})`, () => {
        expectInsideBands(layerAt("Mercury", MERCURY_800, jd, angle), ["Sun", "Jupiter", "Saturn", "Uranus", "Neptune"]);
      });

      it(`at Mercury's distance from the Sun: the outer planets each lie inside a band (jd ${jd}, az ${angle.azimuth})`, () => {
        expectInsideBands(layerAt("Sun", MERCURY_FROM_SUN, jd, angle), ["Jupiter", "Saturn", "Uranus", "Neptune"]);
      });
    }

  it("the picture test's view: 1.8 million km above Mars, the Sun 42° off the line of sight is inside a band", () => {
    const at = layerAt("Mars", BODY_RADIUS_KM.Mars * 1000 + 1.8e6, 2461469.5, { azimuth: -2.82, elevation: 0.04 });
    const sun = at.items[at.ids.indexOf("Sun")]!;
    expect(lo(sun)).toBeGreaterThan(0); // wholly in front
    expectInsideBands(at, ["Sun"]);
    expect(at.v1Range.far).toBeLessThan(lo(sun)); // version 1's far plane cut the whole disc off
  });
});
