/**
 * SPEC-SKY 17 (added in U4): the Galaxy's frame and the Sun's lap. Vectors in docs/reference/sky-galaxy-vectors.json.
 * Never change an expected value to make a test pass (CLAUDE.md).
 */
import { describe, expect, it } from "vitest";
import doc from "../../../docs/reference/sky-galaxy-vectors.json";
import {
  icrsToGalacticMatrix,
  galacticFromRadec,
  radecFromGalactic,
  galacticAxesEcl,
  galacticPlaneTiltDeg,
  galacticCrossingsEcl,
  sunGalacticSpeedKmS,
  lapYears,
  sunPathInYears,
  GAL_R0_PC,
  GAL_OMEGA_SUN,
  GAL_OMEGA_0,
  PC_LY,
  angleBetween,
  equToEcl,
  radecToUnit,
} from "./index.ts";

type Vector = { id: string; fn: string; input: Record<string, number>; expected: unknown; tolerance: number };
const vectors = (doc as unknown as { galaxy: Vector[] }).galaxy;
const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol + 1e-12);
const lonlat = (v: readonly [number, number, number]) => {
  const n = Math.hypot(v[0], v[1], v[2]);
  return { lon: ((Math.atan2(v[1], v[0]) * 180) / Math.PI + 360) % 360, lat: (Math.asin(v[2] / n) * 180) / Math.PI };
};

describe("Galaxy vectors (GAL-01 … 13)", () => {
  it("has 13 vectors", () => expect(vectors.length).toBe(13));
  const by = Object.fromEntries(vectors.map((v) => [v.id, v]));
  it("GAL-01 the ICRS to galactic matrix", () => {
    const m = icrsToGalacticMatrix().flat();
    (by["GAL-01"]!.expected as number[]).forEach((e, i) => near(m[i]!, e, by["GAL-01"]!.tolerance));
  });
  it("GAL-02 the pole has latitude 90", () => {
    const v = by["GAL-02"]!;
    near(galacticFromRadec(v.input.ra_deg!, v.input.dec_deg!).b, (v.expected as { b: number }).b, v.tolerance);
  });
  it("GAL-03 l = 0, b = 0 in the ICRS", () => {
    const v = by["GAL-03"]!;
    const e = v.expected as { ra: number; dec: number };
    const r = radecFromGalactic(v.input.l_deg!, v.input.b_deg!);
    near(r.ra, e.ra, v.tolerance);
    near(r.dec, e.dec, v.tolerance);
  });
  it("GAL-04 Sgr A*", () => {
    const v = by["GAL-04"]!;
    const e = v.expected as { l: number; b: number };
    const g = galacticFromRadec(v.input.ra_deg!, v.input.dec_deg!);
    near(g.l, e.l, v.tolerance);
    near(g.b, e.b, v.tolerance);
  });
  it("GAL-05 the north galactic pole in the J2000 ecliptic", () => {
    const v = by["GAL-05"]!;
    const e = v.expected as { lon: number; lat: number };
    const p = lonlat(galacticAxesEcl().z);
    near(p.lon, e.lon, v.tolerance);
    near(p.lat, e.lat, v.tolerance);
  });
  it("GAL-06 the zero of longitude in the J2000 ecliptic", () => {
    const v = by["GAL-06"]!;
    const e = v.expected as { lon: number; lat: number };
    const p = lonlat(galacticAxesEcl().x);
    near(p.lon, e.lon, v.tolerance);
    near(p.lat, e.lat, v.tolerance);
  });
  it("GAL-07 the plane's tilt to the ecliptic", () => near(galacticPlaneTiltDeg(), by["GAL-07"]!.expected as number, by["GAL-07"]!.tolerance));
  it("GAL-08 the crossings", () => {
    const [a, b] = galacticCrossingsEcl();
    const e = by["GAL-08"]!.expected as number[];
    near(a, e[0]!, by["GAL-08"]!.tolerance);
    near(b, e[1]!, by["GAL-08"]!.tolerance);
  });
  it("GAL-09 the Sun's speed", () => {
    const v = by["GAL-09"]!;
    near(sunGalacticSpeedKmS(v.input.r0_pc!, v.input.omega!), v.expected as number, v.tolerance);
    near(sunGalacticSpeedKmS(), v.expected as number, v.tolerance);
  });
  it("GAL-10 and GAL-11 the laps", () => {
    for (const id of ["GAL-10", "GAL-11"]) {
      const v = by[id]!;
      near(lapYears(v.input.omega!), v.expected as number, v.tolerance + 0.5);
    }
    expect(by["GAL-10"]!.input.omega).toBe(GAL_OMEGA_SUN);
    expect(by["GAL-11"]!.input.omega).toBe(GAL_OMEGA_0);
  });
  it("GAL-12 the Sun's path in 200,000 years", () => {
    const v = by["GAL-12"]!;
    const e = v.expected as { arc_pc: number; angle_deg: number };
    const p = sunPathInYears(v.input.years!);
    near(p.arcPc, e.arc_pc, v.tolerance);
    near(p.angleDeg, e.angle_deg, v.tolerance);
  });
  it("GAL-13 the centre in light-years", () => near(GAL_R0_PC * PC_LY, by["GAL-13"]!.expected as number, by["GAL-13"]!.tolerance));
});

describe("the galactic frame's own properties", () => {
  it("the matrix is a rotation: its rows are unit and at right angles, and its determinant is +1", () => {
    const m = icrsToGalacticMatrix();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const d = m[i]![0]! * m[j]![0]! + m[i]![1]! * m[j]![1]! + m[i]![2]! * m[j]![2]!;
      near(d, i === j ? 1 : 0, 1e-14);
    }
    const [a, b, c] = m;
    const det = a![0]! * (b![1]! * c![2]! - b![2]! * c![1]!) - a![1]! * (b![0]! * c![2]! - b![2]! * c![0]!) + a![2]! * (b![0]! * c![1]! - b![1]! * c![0]!);
    near(det, 1, 1e-14);
  });
  it("there and back again: galactic to ICRS to galactic", () => {
    for (const [l, b] of [[10, 20], [123.4, -56.7], [359.9, 0.1], [200, 89]] as const) {
      const r = radecFromGalactic(l, b);
      const g = galacticFromRadec(r.ra, r.dec);
      near(g.l, l, 1e-9);
      near(g.b, b, 1e-9);
    }
  });
  it("the ecliptic axes agree with turning the ICRS axes the same way", () => {
    const ax = galacticAxesEcl();
    const p = equToEcl(radecToUnit(192.85948, 27.12825));
    expect(angleBetween(ax.z, p)).toBeLessThan(1e-12);
    expect(Math.abs(ax.x[0] * ax.z[0] + ax.x[1] * ax.z[1] + ax.x[2] * ax.z[2])).toBeLessThan(1e-14);
  });
  it("the deep-time dial turns the Sun through about one thousandth of its lap", () => {
    const share = 400000 / lapYears(GAL_OMEGA_SUN);
    expect(share).toBeGreaterThan(0.0015);
    expect(share).toBeLessThan(0.0025);
  });
});
