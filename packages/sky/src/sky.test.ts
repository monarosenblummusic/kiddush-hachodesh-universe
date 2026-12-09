/**
 * packages/sky beyond the vectors: the moon table of SPEC-SKY 10.4 and the rules of 10.5 and 11.
 */
import { describe, expect, it } from "vitest";
import journeys from "../../../docs/reference/journeys-numbers.json";
import { MOONS, MOON_ACCURACY, moonPeriodDays, moonTag, lightTimeDays, synodicPeriod, phaseAngleDeg, sunMagnitude, magnitudeToLux, type MoonName, type Vec3 } from "./index.ts";

type Num = { id: string; value: unknown; tolerance: unknown };
const numbers = new Map((journeys as unknown as { numbers: Num[] }).numbers.map((n) => [n.id, n]));

/** SPEC-SKY 10.4: semi-major axis (km) and worst angle (°), as the table prints them. */
const TABLE_10_4: Record<string, [number, number]> = {
  Moon: [382721, 2.7], Phobos: [9379, 2.29], Deimos: [23459, 3.38], Io: [422031, 0.08], Europa: [671267, 0.74],
  Ganymede: [1070619, 0.35], Callisto: [1882927, 0.11], Amalthea: [181994, 0.79], Himalia: [11404533, 12.85],
  Mimas: [186020, 83.32], Enceladus: [238412, 0.56], Tethys: [294976, 4.25], Dione: [377651, 0.29],
  Rhea: [527231, 0.59], Titan: [1221944, 0.07], Hyperion: [1483157, 23.06], Iapetus: [3562018, 0.45],
  Phoebe: [12938101, 3.21], Miranda: [129873, 6.73], Ariel: [190945, 0.49], Umbriel: [266004, 0.18],
  Titania: [436291, 0.34], Oberon: [583528, 0.33], Triton: [354766, 2.17], Proteus: [117674, 0.16],
  Nereid: [5514541, 8.57], Charon: [19596, 0.02],
};

describe("the moon table (SPEC-SKY 10.4)", () => {
  it("has the 27 moons of the table, each with its planet", () => {
    expect(Object.keys(MOONS).sort()).toEqual(Object.keys(TABLE_10_4).sort());
    expect(MOONS.Phobos.planet).toBe("Mars");
    expect(MOONS.Charon.planet).toBe("Pluto");
    expect(MOONS.Moon.planet).toBe("Earth");
  });
  it("semi-major axes agree with the table to 1 km", () => {
    for (const [name, [a]] of Object.entries(TABLE_10_4)) expect(Math.abs(MOONS[name as MoonName].aKm - a), name).toBeLessThanOrEqual(1);
  });
  it("worst angles are the table's, and the five poor moons are flagged (10.5)", () => {
    for (const [name, [, worst]] of Object.entries(TABLE_10_4)) {
      const acc = MOON_ACCURACY[name as MoonName];
      expect(acc.worstAngleDeg, name).toBe(worst);
      expect(acc.from).toBe(1970);
      expect(acc.to).toBe(2050);
    }
    const poor = Object.keys(TABLE_10_4).filter((n) => MOON_ACCURACY[n as MoonName].alongOrbitApproximate).sort();
    expect(poor).toEqual(["Himalia", "Hyperion", "Mimas", "Miranda", "Nereid"]);
  });
  it("tags: Model inside 1970–2050, Illustration outside (ARCHITECTURE 6.6)", () => {
    const jd2030 = 2462502.5;
    const jd1900 = 2415020.5;
    expect(moonTag("Titan", jd2030)).toEqual({ tag: "model", alongOrbitApproximate: false });
    expect(moonTag("Mimas", jd2030)).toEqual({ tag: "model", alongOrbitApproximate: true });
    expect(moonTag("Titan", jd1900).tag).toBe("illustration");
  });
  it("[CA-Titan-days] and [CA-Pluto-lock]: periods of the mean longitude", () => {
    const titan = numbers.get("CA-Titan-days")!;
    expect(Math.abs(moonPeriodDays("Titan") - (titan.value as number))).toBeLessThanOrEqual(titan.tolerance as number);
    const lock = numbers.get("CA-Pluto-lock")!;
    expect(Math.abs(moonPeriodDays("Charon") - (lock.value as number[])[1]!)).toBeLessThanOrEqual(lock.tolerance as number);
  });
  it("[CA-retrograde]: Titania, Triton and Charon are tilted past 90°", () => {
    const n = numbers.get("CA-retrograde")!;
    const got = (["Titania", "Triton", "Charon"] as const).map((m) => MOONS[m].iDeg);
    (n.value as number[]).forEach((v, k) => expect(Math.abs(got[k]! - v)).toBeLessThanOrEqual(n.tolerance as number));
    expect(MOONS.Titan.iDeg).toBeLessThan(90);
  });
});

describe("synodic period (SPEC-SKY 11)", () => {
  it("retrograde: the rates add, so the month is shorter than the trip round the planet", () => {
    const p = moonPeriodDays("Triton");
    const m = synodicPeriod(p, 60189.018, true);
    expect(m).toBeLessThan(p);
    expect(Math.abs(m - 5.8762)).toBeLessThan(1e-4); // [CA-Neptune-Triton] month
  });
});

describe("light-time (SPEC-SKY 6)", () => {
  it("a body at rest 1 AU away: 499.005 s, and the seen place is the place", () => {
    const at = (): Vec3 => [1, 0, 0];
    const r = lightTimeDays(at, [0, 0, 0], 2451545);
    expect(r.tauDays * 86400).toBeCloseTo(499.004783836, 6);
    expect(r.seen).toEqual([1, 0, 0]);
  });
  it("retards the body, not the observer", () => {
    const at = (jd: number): Vec3 => [1 + (jd - 2451545) * 0.01, 0, 0];
    const r = lightTimeDays(at, [0, 0, 0], 2451545);
    expect(r.seen[0]).toBeLessThan(1);
  });
});

describe("the Sun and phase", () => {
  it("phase angle is 0 seen from the Sun's side, 180 from behind, 90 at quadrature", () => {
    expect(phaseAngleDeg([1, 0, 0], [0, 0, 0], [0.5, 0, 0])).toBeCloseTo(0, 9);
    expect(phaseAngleDeg([1, 0, 0], [0, 0, 0], [2, 0, 0])).toBeCloseTo(180, 9);
    expect(phaseAngleDeg([1, 0, 0], [0, 0, 0], [1, 1, 0])).toBeCloseTo(90, 9);
  });
  it("at 100 AU the Sun is magnitude −16.74 (ARCHITECTURE 5.5)", () => expect(sunMagnitude(100)).toBeCloseTo(-16.742, 3));
  it("the Sun at 1 AU gives 126,382 lux (decision S3)", () => expect(magnitudeToLux(sunMagnitude(1))).toBeCloseTo(126382, -1));
});
