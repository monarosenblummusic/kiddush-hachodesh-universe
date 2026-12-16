/**
 * Audit U1-AUDIT S1: orbit lines have no body of their own, so the band planes must also cover the depths
 * they span. ARCHITECTURE 12.5 for U1: "everything that worked still works".
 */
import { describe, expect, it } from "vitest";
import { MAX_PASSES, MAX_RANGE, coverSpan, depthBands, depthRange, earthMoonWeight, enlargement, sunEnlargement, type DepthBand } from "./camera.ts";
import { ORBIT_REACH_AU, orbitSpan, solarDepthItems, solarPlacements } from "./solar.ts";
import { DEFAULT_DISTANCE, cameraDistanceTo, observerWorld } from "./world.ts";
import { observerPose, orbitAt } from "./observer.ts";

/** Bands nearest first, touching or overlapping, from `from` to `to`: no depth in between is left out. */
function expectCovered(bands: readonly DepthBand[], from: number, to: number) {
  const asc = [...bands].reverse();
  expect(asc[0]!.near).toBeLessThanOrEqual(from);
  for (let k = 1; k < asc.length; k++) expect(asc[k]!.near, `gap before band ${k}`).toBeLessThanOrEqual(asc[k - 1]!.far);
  expect(asc[asc.length - 1]!.far).toBeGreaterThanOrEqual(to);
}

describe("coverSpan (ARCHITECTURE 4.3; audit S1)", () => {
  const band = (near: number, far: number, items: number[] = [0]): DepthBand => ({ near, far, items });

  it("with no span the bands are unchanged", () => {
    const bands = [band(10, 100)];
    expect(coverSpan(bands, null)).toEqual(bands);
  });

  it("fills the gap between two bands with passes of at most 100,000 : 1 that draw no body", () => {
    const bands = [band(1e9, 1e10, [1]), band(1, 100, [0])];
    const out = coverSpan(bands, { lo: 1, hi: 1e10 });
    expectCovered(out, 1, 1e10);
    for (const b of out) if (b.items.length === 0) expect(b.far / b.near).toBeLessThanOrEqual(MAX_RANGE * (1 + 1e-12));
    expect(out.filter((b) => b.items.length > 0).map((b) => b.items)).toEqual([[1], [0]]);
    for (let k = 1; k < out.length; k++) expect(out[k]!.far).toBeLessThanOrEqual(out[k - 1]!.near);
  });

  it("reaches past the farthest body to the end of the span", () => {
    const out = coverSpan([band(1, 100)], { lo: 1, hi: 1e9 });
    expectCovered(out, 1, 1e9);
    // Within 100,000 : 1 the farthest band itself is stretched; beyond, a pass is added.
    expect(coverSpan([band(1, 100)], { lo: 1, hi: 5e4 })).toEqual([band(1, 5e4)]);
  });

  it("never goes nearer than the nearest band (that would cut a body's near side)", () => {
    const out = coverSpan([band(100, 1000)], { lo: 1, hi: 1000 });
    expect(out[out.length - 1]!.near).toBe(100);
  });

  it("keeps within the pass budget by stretching a band instead of cutting", () => {
    const bands = [band(1e12, 1e13, [2]), band(1e6, 1e7, [1]), band(1, 10, [0])];
    const out = coverSpan(bands, { lo: 1, hi: 1e20 }, 3);
    expect(out.length).toBeLessThanOrEqual(3);
    expectCovered(out, 1, 1e20);
    expect(out.flatMap((b) => b.items).sort()).toEqual([0, 1, 2]);
  });
});

describe("S1: the Solar layer's orbit lines are not cut (audit U1-AUDIT)", () => {
  const jd = 2461383.5;

  function solarBandsAt(focus: "Mars", distanceMeters: number) {
    const o = orbitAt(focus, { distanceMeters, azimuth: -1.2, elevation: 0.35 });
    const pose = observerPose(o, observerWorld, jd, 0);
    const planetFactor = enlargement(distanceMeters, false);
    const weight = earthMoonWeight(cameraDistanceTo("Earth", pose.position, jd));
    const placed = solarPlacements(pose.position, jd, { planetFactor, sunFactor: sunEnlargement(planetFactor), earthMoonWeight: weight });
    const { items } = solarDepthItems(placed, pose.forward);
    const span = orbitSpan(pose.position, jd, pose.forward);
    const v1 = depthRange(solarDepthItems(placed).items);
    return { bodies: depthBands(items), bands: coverSpan(depthBands(items), span), span: span!, v1 };
  }

  it("the orbit lines reach 30 AU from the Sun (Neptune's aphelion)", () => {
    expect(ORBIT_REACH_AU).toBeGreaterThan(30.3);
    expect(ORBIT_REACH_AU).toBeLessThan(31);
  });

  it("default Mars view: the bands reach at least as far as version 1's one pass did", () => {
    const at = solarBandsAt("Mars", DEFAULT_DISTANCE.Mars);
    const asc = [...at.bands].reverse();
    expectCovered(at.bands, asc[0]!.near, at.span.hi);
    expect(asc[asc.length - 1]!.far).toBeGreaterThanOrEqual(at.v1.far);
    // Without the cover, the farthest body band ended short of version 1 (the audit's 10.88 against 18.4 AU).
    expect(at.bodies[0]!.far).toBeLessThan(at.v1.far);
  });

  it("800 km above Mars: no depth between the bands is left undrawn", () => {
    const at = solarBandsAt("Mars", 3.3895e6 + 8e5);
    expect(at.bodies.length).toBeGreaterThan(1);
    const asc = [...at.bands].reverse();
    expectCovered(at.bands, asc[0]!.near, at.span.hi);
    expect(at.bands.length).toBeLessThanOrEqual(MAX_PASSES);
  });
});

describe("U5 audit B1: the small bodies' own pass and Fly to", () => {
  it("the pass reaches past every asteroid in the file and every comet orbit line, and starts nearer than any Fly to stops", async () => {
    const { SMALL_BODY_NEAR_AU, SMALL_BODY_FAR_AU } = await import("./solar.ts");
    const { SMALL_BODY_STOP_M } = await import("./menu.ts");
    const { ORBIT_REACH_AU: COMET_REACH } = await import("./comets.ts");
    const { readFileSync } = await import("node:fs");
    const { decodeSmallBodies } = await import("@khu/ephemeris");
    const AU_M = 1.495978707e11;
    const buf = readFileSync(new URL("../../public/data/smallbodies/asteroids.bin", import.meta.url));
    const F = decodeSmallBodies(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
    let far = 0;
    for (let k = 0; k < F.count; k++) far = Math.max(far, F.a[k]! * (1 + F.e[k]!));
    expect(far).toBeGreaterThan(90);
    // From an eye at the far edge of anything drawn, the far side of the farthest orbit is still inside.
    expect(SMALL_BODY_FAR_AU).toBeGreaterThan(2 * Math.max(far, COMET_REACH) + 1e4);
    expect(SMALL_BODY_NEAR_AU * AU_M).toBeLessThan(SMALL_BODY_STOP_M / 1e4);
    expect(SMALL_BODY_FAR_AU / ORBIT_REACH_AU).toBeGreaterThan(100);
  });

  it("Fly to stops where the widest named small body (Eris, 2,326 km) spans under a thousandth of a radian", async () => {
    const { SMALL_BODY_STOP_M } = await import("./menu.ts");
    expect(2_326e3 / SMALL_BODY_STOP_M).toBeLessThan(1e-3);
    expect(SMALL_BODY_STOP_M).toBeLessThan(1e10);
  });
});
