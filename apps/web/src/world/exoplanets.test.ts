/** U3 item 6 (ARCHITECTURE 9): exoplanet orbits are drawn at their measured size; their tilt is the measured one when
 * known; the rest of their orientation, and where the planet is along it, is an Illustration. */
import { describe, expect, it } from "vitest";
import { AU_M, PC_M } from "@khu/frames";
import { ASSUMED_INCL_DEG, EXO_ORBIT_POINTS, exoOrbit, orbitsShownWithin } from "./exoplanets.ts";

const AU_PC = AU_M / PC_M;
const star: [number, number, number] = [0, 1.3, 0]; // 1.3 pc out along +y
const planet = { name: "x b", a: 0.05, period: 11.2, e: 0, incl: null, radius: 1, mass: 1, tranmid: null, year: 2016, method: "Radial Velocity" };

describe("an exoplanet's orbit", () => {
  it("is a ring of a AU round its star, with the planet on it", () => {
    const o = exoOrbit(planet, star, [0, 0, 0], 2451545)!;
    expect(o.points.length).toBe(EXO_ORBIT_POINTS * 3);
    for (let i = 0; i < o.points.length; i += 3) {
      const d = Math.hypot(o.points[i]! - star[0], o.points[i + 1]! - star[1], o.points[i + 2]! - star[2]);
      expect(d / AU_PC).toBeCloseTo(0.05, 9);
    }
    expect(Math.hypot(o.planet[0] - star[0], o.planet[1] - star[1], o.planet[2] - star[2]) / AU_PC).toBeCloseTo(0.05, 9);
    expect(o.assumedTilt).toBe(true);
  });
  it("a measured tilt of 90° is edge-on as seen from the Sun: the ring lies along the line of sight", () => {
    const o = exoOrbit({ ...planet, incl: 90 }, star, [0, 0, 0], 2451545)!;
    // Edge-on from the Sun: the orbit's normal is square to the line of sight, so the ring spans ±a along it.
    let maxAlong = 0;
    for (let i = 0; i < o.points.length; i += 3) maxAlong = Math.max(maxAlong, Math.abs(o.points[i + 1]! - star[1]));
    expect(maxAlong / AU_PC).toBeCloseTo(0.05, 3);
    expect(o.assumedTilt).toBe(false);
  });
  it("a tilt of 0° is face-on: no depth along the line of sight; with no tilt known, 60° is assumed", () => {
    const o = exoOrbit({ ...planet, incl: 0 }, star, [0, 0, 0], 2451545)!;
    for (let i = 0; i < o.points.length; i += 3) expect(Math.abs(o.points[i + 1]! - star[1]) / AU_PC).toBeLessThan(1e-9);
    expect(ASSUMED_INCL_DEG).toBe(60);
  });
  it("an eccentric orbit keeps its star at a focus: nearest a(1−e), farthest a(1+e)", () => {
    const o = exoOrbit({ ...planet, e: 0.5 }, star, [0, 0, 0], 2451545)!;
    const r: number[] = [];
    for (let i = 0; i < o.points.length; i += 3) r.push(Math.hypot(o.points[i]! - star[0], o.points[i + 1]! - star[1], o.points[i + 2]! - star[2]) / AU_PC);
    expect(Math.min(...r)).toBeCloseTo(0.025, 4);
    expect(Math.max(...r)).toBeCloseTo(0.075, 3);
  });
  it("the planet goes once round in its period", () => {
    const a = exoOrbit(planet, star, [0, 0, 0], 2451545)!.planet;
    const b = exoOrbit(planet, star, [0, 0, 0], 2451545 + 11.2)!.planet;
    const c = exoOrbit(planet, star, [0, 0, 0], 2451545 + 5.6)!.planet;
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / AU_PC).toBeLessThan(1e-9);
    expect(Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) / AU_PC).toBeCloseTo(0.1, 6);
  });
  it("without a size there is no orbit to draw; orbits show once the eye is within 100 orbit sizes", () => {
    expect(exoOrbit({ ...planet, a: null }, star, [0, 0, 0], 2451545)).toBeNull();
    expect(orbitsShownWithin([{ ...planet, a: 0.05 }, { ...planet, a: 2 }])).toBeCloseTo(200 * AU_PC, 12);
  });
});

describe("Fly to a star with planets", () => {
  it("stops far enough out to see the whole system: three times its largest orbit, if that is farther than 200 radii", async () => {
    const { starStopDistanceM } = await import("./menu.ts");
    const eps = { absMag: 6.19, bv: 0.88 };
    const bare = starStopDistanceM(eps, null);
    expect(starStopDistanceM(eps, [{ ...planet, a: 3.5 }])).toBeCloseTo(3 * 3.5 * AU_M, -3);
    expect(starStopDistanceM(eps, [{ ...planet, a: 0.0001 }])).toBe(bare);
    expect(starStopDistanceM(eps, [{ ...planet, a: null }])).toBe(bare);
  });
});

describe("the honesty tag of exoplanet orbits", () => {
  it("drawn orbits add an Illustration item; none when not drawn", async () => {
    const { honestyItems } = await import("./hud.ts");
    const base = { eye: { frame: "LOCAL", x: 1, y: 1, z: 1 }, look: { x: 1, y: 0, z: 0 }, up: null, fovDeg: 45, width: 1280, height: 800, jd: 2461395.4, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 }, standingOnEarth: false, anchorDistanceM: 0 };
    expect(honestyItems({ ...base, exoplanets: true }, "real")).toContainEqual({ id: "exoplanets", tag: "illustration", why: "exoplanets" });
    expect(honestyItems(base, "real").some((i) => i.id === "exoplanets")).toBe(false);
  });
});
