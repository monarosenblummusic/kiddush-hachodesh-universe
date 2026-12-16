/**
 * U5 step 1: the planet card (docs/U5-PLAN.md section 3). The constants are NSSDC's; what is computed from them and from
 * the ephemeris must agree with NSSDC's own derived values.
 */
import { describe, expect, it } from "vitest";
import { PLANET_FACTS, SUN_LUMINOSITY_W, hasFacts } from "@khu/ephemeris";
import { headFacts, irradiance, motionNow, planetCard } from "./planetCard.ts";

const jd = 2461390.5; // 16 December 2026
const AU_M = 149_597_870_700;
const line = (id: Parameters<typeof planetCard>[0], key: string) => planetCard(id, jd).find((l) => l.key === key);

describe("the planet card's facts (NSSDC, read 16 December 2026)", () => {
  it("has a card for the Sun, the eight planets, the Moon and Pluto", () => {
    for (const id of ["Sun", "Mercury", "Venus", "Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]) expect(hasFacts(id)).toBe(true);
    expect(hasFacts("Ceres")).toBe(false);
  });

  it("each mass and diameter give the density NSSDC states, within 2%", () => {
    for (const [id, f] of Object.entries(PLANET_FACTS)) {
      if (id === "Sun") continue; // NSSDC's Sun density is from the mean radius; the card's diameter is twice it, so it also holds
      const r = (f.diameterKm * 1000) / 2;
      const flat = 1 - f.flattening / 3; // mean radius of a flattened ball, to first order
      const rho = f.massKg / ((4 / 3) * Math.PI * (r * flat) ** 3);
      expect(rho / f.densityKgM3, id).toBeGreaterThan(0.98);
      expect(rho / f.densityKgM3, id).toBeLessThan(1.02);
    }
  });

  it("counts 460 known moons of the planets and Pluto (JPL SSD, IAU-recognised)", () => {
    const n = ["Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].reduce((s, id) => s + (PLANET_FACTS[id as "Mars"].moons ?? 0), 0);
    expect(n).toBe(460);
  });
});

describe("energy, read as the energy flowing through a planet (U5-A3)", () => {
  it("sunlight at 1 AU is the solar constant, about 1361 W/m²", () => {
    expect(irradiance(AU_M)).toBeCloseTo(1361.2, 0);
  });

  it("at each planet's mean distance it matches NSSDC's solar irradiance within 1%", () => {
    const nssdc: Record<string, [number, number]> = {
      Mercury: [57.909e9, 9082.7], Venus: [108.21e9, 2601.3], Mars: [227.956e9, 586.2], Jupiter: [778.479e9, 50.26], Saturn: [1432.041e9, 14.82], Uranus: [2867.043e9, 3.69], Neptune: [4514.953e9, 1.508], Pluto: [5906.4e9, 0.873], // NSSDC works Pluto's irradiance from the overview's 5,906.4 million km
    };
    for (const [id, [a, s]] of Object.entries(nssdc)) expect(Math.abs(irradiance(a) / s - 1), id).toBeLessThan(0.01);
  });

  it("the Earth now (December) is near its closest, so gets more than 1361 W/m²", () => {
    const s = line("Earth", "sunlight")!;
    expect(s.value).toBeGreaterThan(1390);
    expect(s.value).toBeLessThan(1415);
    expect(s.tag).toBe("real");
  });

  it("the giants give off more than they absorb; the Earth's card has no such line", () => {
    for (const id of ["Jupiter", "Saturn", "Uranus", "Neptune"] as const) expect(line(id, "givesOff")!.value).toBeGreaterThan(1);
    expect(line("Earth", "givesOff")).toBeUndefined();
  });

  it("the Earth's motion round the Sun holds as much energy as the Sun gives off in about 80 days", () => {
    const days = line("Earth", "sunSeconds")!.value / 86400;
    expect(days).toBeGreaterThan(75);
    expect(days).toBeLessThan(85);
  });

  it("the Sun's card gives its power, 3.828 × 10²⁶ W", () => {
    expect(line("Sun", "power")!.value).toBe(SUN_LUMINOSITY_W);
    expect(line("Sun", "sunlight")).toBeUndefined();
  });
});

describe("motion now, from the ephemeris", () => {
  it("the Earth moves at about 30 km/s; the Moon round the Earth at about 1 km/s", () => {
    expect(motionNow("Earth", jd).speedMS / 1000).toBeGreaterThan(29.5);
    expect(motionNow("Earth", jd).speedMS / 1000).toBeLessThan(30.5);
    expect(motionNow("Moon", jd).speedMS / 1000).toBeGreaterThan(0.95);
    expect(motionNow("Moon", jd).speedMS / 1000).toBeLessThan(1.1);
  });

  it("Venus and Uranus turn backwards; the card says so", () => {
    expect(line("Venus", "rotation")!.note).toBe("backwards");
    expect(line("Uranus", "rotation")!.note).toBe("backwards");
    expect(line("Earth", "rotation")!.note).toBeUndefined();
  });

  it("the giants' temperature is at the one-bar level; the Moon's is a range", () => {
    expect(line("Jupiter", "temperature")!.note).toBe("oneBar");
    const m = line("Moon", "temperature")!;
    expect([m.value, m.value2, m.note]).toEqual([95, 390, "range"]);
  });
});

describe("the four facts at the head of the tap menu (U5-A5)", () => {
  it("diameter, mass, day, year, each as a multiple of the Earth's", () => {
    const h = headFacts("Jupiter")!;
    expect(h.map((l) => l.key)).toEqual(["diameter", "mass", "day", "year"]);
    expect(h[0]!.timesEarth).toBeCloseTo(11.21, 2);
    expect(h[1]!.timesEarth).toBeCloseTo(317.8, 0);
    expect(h[3]!.timesEarth).toBeCloseTo(11.86, 2);
    expect(headFacts("Earth")!.every((l) => l.timesEarth === 1)).toBe(true);
    expect(headFacts("Sun")).toBeNull();
    expect(headFacts("Ceres")).toBeNull();
  });
});
