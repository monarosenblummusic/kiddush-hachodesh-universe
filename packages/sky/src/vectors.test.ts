/**
 * Golden vectors: docs/reference/sky-vectors.json, the groups U2 hands over (ARCHITECTURE 12.5, U2 item 1):
 * constants, bodies, planets, light_time, eclipses, moons, cycles. The other groups (stars, motion, colour,
 * precession) are U3's.
 * Never change an expected value to make a test pass (CLAUDE.md). Stop and flag it in docs/STATUS.md.
 */
import { describe, expect, it } from "vitest";
import vectors from "../../../docs/reference/sky-vectors.json";
import {
  AU_KM,
  C_AU_DAY,
  K_PM,
  LIGHT_S_PER_AU,
  PC_LY,
  V_SUN_1AU,
  bodyMagnitude,
  discOverlap,
  eclipseFrom,
  lambertPhase,
  lightTimeDays,
  lightTimeSeconds,
  lunarEclipse,
  moonMagnitude,
  moonPositionKm,
  planetMagnitude,
  shadowAxisMiss,
  shadowCones,
  synodicPeriod,
  EARTH_EQ_RADIUS_KM,
  MOON_RADIUS_KM,
  SUN_RADIUS_KM,
  type MoonName,
  type PlanetName,
  type Vec3,
} from "./index.ts";

type Vector = { id: string; fn: string; input: Record<string, unknown>; expected: unknown; tolerance: number };
const groups = vectors as unknown as Record<string, Vector[]>;
const U2_GROUPS = ["constants", "bodies", "planets", "light_time", "eclipses", "moons", "cycles"] as const;

const byId = new Map<string, Vector>();
for (const g of U2_GROUPS) for (const v of groups[g] ?? []) byId.set(v.id, v);

function near(actual: number, expected: number, tol: number, what: string) {
  expect(Math.abs(actual - expected), `${what}: ${actual} vs ${expected}`).toBeLessThanOrEqual(tol + 1e-12);
}

function planetCase(i: Record<string, unknown>) {
  return planetMagnitude(i.planet as PlanetName, {
    rAu: i.r_au as number,
    dAu: i.d_au as number,
    alphaDeg: i.alpha_deg as number,
    ...(i.year !== undefined ? { year: i.year as number } : {}),
    ...(i.sub_obs_lat_deg !== undefined ? { subObserverLatDeg: i.sub_obs_lat_deg as number } : {}),
    ...(i.sub_sun_lat_deg !== undefined ? { subSunLatDeg: i.sub_sun_lat_deg as number } : {}),
  });
}

function moonCase(i: Record<string, unknown>) {
  return moonMagnitude(i.r_sun_moon_au as number, i.d_obs_moon_km as number, i.alpha_deg as number);
}

describe("sky-vectors.json: the U2 groups are all here", () => {
  it("has the counts of SPEC-SKY section 14", () => {
    const counts = Object.fromEntries(U2_GROUPS.map((g) => [g, groups[g]?.length ?? 0]));
    expect(counts).toEqual({ constants: 5, bodies: 7, planets: 25, light_time: 5, eclipses: 12, moons: 12, cycles: 2 });
  });
});

describe("constants (CON-01 … 05)", () => {
  const values: Record<string, number> = { C_AU_DAY, LIGHT_S_PER_AU, PC_LY, K_PM, V_SUN_1AU };
  for (const v of groups.constants ?? []) {
    it(`${v.id} ${v.fn}`, () => near(values[v.fn] as number, v.expected as number, v.tolerance, v.id));
  }
});

describe("bodies (BODY-01 … 07)", () => {
  for (const v of groups.bodies ?? []) {
    it(`${v.id} ${v.fn}`, () => {
      const i = v.input;
      if (v.fn === "body_magnitude") {
        const got = bodyMagnitude(i.geometric_albedo as number, i.radius_km as number, i.r_au as number, i.d_au as number, i.alpha_deg as number);
        near(got, v.expected as number, v.tolerance, v.id);
      } else if (v.fn === "lambert_phase") {
        near(lambertPhase(i.alpha_deg as number), v.expected as number, v.tolerance, v.id);
      } else if (v.fn === "planet_magnitude") {
        const got = planetCase(i);
        const e = v.expected as { V: number; extrapolated: boolean };
        near(got.v, e.V, v.tolerance, v.id);
        expect(got.extrapolated).toBe(e.extrapolated);
      } else if (v.fn === "moon_magnitude") {
        const got = moonCase(i);
        const e = v.expected as { V: number; extrapolated: boolean };
        near(got.v, e.V, v.tolerance, v.id);
        expect(got.extrapolated).toBe(e.extrapolated);
      } else if (v.id === "BODY-05") {
        const [a, b] = (i.see as string[]).map((id) => byId.get(id)!);
        const earth = planetCase(a!.input).v;
        const moon = moonCase(b!.input).v;
        near(10 ** (-0.4 * (earth - moon)), v.expected as number, v.tolerance, v.id);
      } else {
        throw new Error(`no case for ${v.id}`);
      }
    });
  }
});

describe("planets (PLA-01 … 25)", () => {
  for (const v of groups.planets ?? []) {
    it(`${v.id} ${(v.input.planet as string) ?? ""}`, () => {
      const got = planetCase(v.input);
      const e = v.expected as { V: number; extrapolated: boolean };
      near(got.v, e.V, v.tolerance, v.id);
      expect(got.extrapolated, `${v.id} extrapolated`).toBe(e.extrapolated);
    });
  }
});

describe("light_time (LT-01 … 05)", () => {
  for (const v of groups.light_time ?? []) {
    it(`${v.id} ${v.fn}`, () => {
      const i = v.input;
      if (v.fn === "light_time_days") {
        // As the reference builds it: the body moves in a straight line over the light-time.
        const p = i.body_pos_au as number[];
        const vel = i.body_vel_au_per_day as number[];
        const jd = 2459491.5;
        const at = (t: number): Vec3 => [p[0]! + vel[0]! * (t - jd), p[1]! + vel[1]! * (t - jd), p[2]! + vel[2]! * (t - jd)];
        const { tauDays } = lightTimeDays(at, i.observer_pos_au as unknown as Vec3, jd);
        near(tauDays * 1440, v.expected as number, v.tolerance, v.id);
      } else {
        const s = lightTimeSeconds(i.distance_au as number);
        // LT-04 is in hours, LT-05 in seconds (see "what").
        const value = v.id === "LT-04" ? s / 3600 : s;
        near(value, v.expected as number, v.tolerance, v.id);
      }
    });
  }
});

describe("eclipses (ECL-01 … 12)", () => {
  for (const v of groups.eclipses ?? []) {
    it(`${v.id} ${v.fn}`, () => {
      const i = v.input;
      const e = v.expected as Record<string, number | string>;
      if (v.fn === "lunar_eclipse") {
        const got = lunarEclipse(i.sun_km as unknown as Vec3, i.moon_km as unknown as Vec3);
        near(got.umbral, e.umbral_magnitude as number, v.tolerance, `${v.id} umbral`);
        near(got.penumbral, e.penumbral_magnitude as number, v.tolerance, `${v.id} penumbral`);
        near(got.gamma, e.gamma as number, v.tolerance, `${v.id} gamma`);
        expect(got.kind).toBe(e.kind);
      } else if (v.fn === "shadow_axis_miss, eclipse_from") {
        const gamma = shadowAxisMiss(i.sun_km as unknown as Vec3, i.moon_km as unknown as Vec3, [0, 0, 0]) / EARTH_EQ_RADIUS_KM;
        near(gamma, e.gamma as number, v.tolerance, `${v.id} gamma`);
        const seen = eclipseFrom([0, 0, 0], i.sun_from_site_km as unknown as Vec3, SUN_RADIUS_KM, i.moon_from_site_km as unknown as Vec3, MOON_RADIUS_KM);
        expect(seen.kind).toBe(e.kind);
        near(seen.magnitude, e.magnitude as number, v.tolerance, `${v.id} magnitude`);
        near(seen.obscuration, e.obscuration as number, v.tolerance, `${v.id} obscuration`);
      } else if (v.fn === "disc_overlap") {
        const got = discOverlap(i.theta_src as number, i.theta_occ as number, i.sep as number);
        expect(got.kind).toBe(e.kind);
        near(got.magnitude, e.magnitude as number, v.tolerance, `${v.id} magnitude`);
        near(got.obscuration, e.obscuration as number, v.tolerance, `${v.id} obscuration`);
      } else if (v.fn === "shadow_cones") {
        const got = shadowCones(i.r_source as number, i.r_occulter as number, i.distance as number);
        near(got.umbraLengthKm ?? NaN, e.umbra_length_km as number, v.tolerance, `${v.id} length`);
        // The half-angles are printed to 5 decimals; the vector's tolerance of 1 is for the length in km.
        if (e.umbra_half_angle_deg !== undefined) near(got.umbraHalfAngleDeg, e.umbra_half_angle_deg as number, 1e-5, `${v.id} umbra angle`);
        if (e.penumbra_half_angle_deg !== undefined) near(got.penumbraHalfAngleDeg, e.penumbra_half_angle_deg as number, 1e-5, `${v.id} penumbra angle`);
      } else {
        throw new Error(`no case for ${v.id}`);
      }
    });
  }
});

describe("moons (MOON-01 … 12)", () => {
  for (const v of groups.moons ?? []) {
    it(`${v.id} ${v.input.moon as string}`, () => {
      const got = moonPositionKm(v.input.moon as MoonName, v.input.jd_tdb as number);
      const e = v.expected as number[];
      for (let k = 0; k < 3; k++) near(got[k]!, e[k]!, v.tolerance, `${v.id}[${k}]`);
    });
  }
});

describe("cycles (CYC-01 … 02)", () => {
  it("CYC-01 synodic period", () => {
    const v = byId.get("CYC-01")!;
    near(synodicPeriod(v.input.p_inner as number, v.input.p_outer as number), v.expected as number, v.tolerance, v.id);
  });
  it("CYC-02 is the calendar lab's: packages/physics checks it (ARCHITECTURE 7.5: sky does not import physics)", () => {
    expect(byId.get("CYC-02")!.fn).toBe("convergents");
  });
});

describe("SPEC-SKY 2: constants that have no vector of their own", () => {
  it("AU is the IAU 2012 value", () => expect(AU_KM).toBe(149597870.7));
});
