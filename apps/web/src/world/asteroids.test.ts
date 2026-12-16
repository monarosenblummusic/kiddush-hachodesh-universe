/** U5 (docs/U5-PLAN.md section 1): what the app draws of the asteroids, and how it tags them. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLANET_FACTS, decodeSmallBodies } from "@khu/ephemeris";
import { ASTEROIDS_PER_TIER, BELT_MASS_KG, CERES_MASS_KG, EPOCH_WINDOW_YEARS, beltState, fileEpoch, nearestTo, BeltPlaces } from "./asteroids.ts";
import { vec3 } from "@khu/frames";

const buf = readFileSync(new URL("../../public/data/smallbodies/asteroids.bin", import.meta.url));
const F = decodeSmallBodies(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
const EPOCH = 2461200.5;

describe("the asteroids as drawn (U5)", () => {
  it("draws 5,000, 20,000 or 50,000 by tier (U5-A1)", () => {
    expect(ASTEROIDS_PER_TIER).toEqual({ low: 5_000, mid: 20_000, high: 50_000 });
  });

  it("knows the elements' epoch, 2026 July", () => {
    expect(fileEpoch(F)).toBe(EPOCH);
  });

  it("within 50 years of the epoch: every class, Real data (approximate); beyond: an Illustration without the Trojans and Hildas", () => {
    expect(EPOCH_WINDOW_YEARS).toBe(50);
    expect(beltState(F, EPOCH + 49 * 365.25)).toEqual({ tag: "approximate", classes: ["belt", "trojan", "kuiper", "hilda"] });
    expect(beltState(F, EPOCH - 51 * 365.25)).toEqual({ tag: "illustration", classes: ["belt", "kuiper"] });
  });

  it("finds the nearest drawn asteroid: from the Sun's place, none is nearer than 1 AU", () => {
    const places = new BeltPlaces(F);
    const n = 5000;
    const near = nearestTo(places.at(EPOCH, n), F, n, ["belt"], vec3(0, 0, 0))!;
    expect(near.distanceAu).toBeGreaterThan(1.5);
    expect(near.distanceAu).toBeLessThan(2.2);
  });

  it("says what the belt weighs: about 3% of the Moon, Ceres about two fifths of it", () => {
    expect(BELT_MASS_KG / PLANET_FACTS.Moon.massKg).toBeCloseTo(0.0325, 3);
    expect(CERES_MASS_KG / BELT_MASS_KG).toBeCloseTo(0.39, 2);
  });
});

describe("U5 audit S8: the live places", () => {
  it("without a Worker, gives the places at once, for the date asked, the same as worked out directly", async () => {
    const { BeltPlacesLive } = await import("./asteroids.ts");
    const live = new BeltPlacesLive(F);
    const direct = new BeltPlaces(F).at(EPOCH + 100, 5000);
    const got = live.at(EPOCH + 100, 5000);
    expect(got.jd).toBe(EPOCH + 100);
    for (let k = 0; k < 15000; k += 997) expect(got.helio[k]).toBe(direct[k]);
    expect(live.peek()!.n).toBe(5000);
    expect(live.at(EPOCH + 200, 5000).jd).toBe(EPOCH + 200);
  });
});
