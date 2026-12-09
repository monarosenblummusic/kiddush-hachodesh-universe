/**
 * Golden vectors: docs/reference/sky-vectors.json, the groups U3 hands over (ARCHITECTURE 12.5, U3 item 1):
 * stars, motion, colour, precession. With vectors.test.ts (the U2 groups) every one of the 108 vectors is run.
 * Never change an expected value to make a test pass (CLAUDE.md). Stop and flag it in docs/STATUS.md.
 */
import { describe, expect, it } from "vitest";
import vectors from "../../../docs/reference/sky-vectors.json";
import {
  KMS_TO_PC_PER_YR,
  PC_LY,
  V_SUN_1AU,
  absoluteMagnitude,
  angleBetween,
  apparentMagnitude,
  bvToTemperature,
  closestApproach,
  declinationOfDateDeg,
  gaiaToJohnson,
  magnitudeToLux,
  obliquityOfDateDeg,
  precessionMatrixEcl,
  precessionMatrixEqu,
  starColour,
  starPosition,
  starState,
  starStateFromRow,
  starTimeShiftYears,
  sunMagnitude,
  temperatureToXy,
  equToEcl,
  matApply,
  vNorm,
  vDot,
  eclipticPoleEqu,
  equatorPoleEqu,
  type Vec3,
} from "./index.ts";
import { REF_STARS } from "./stars.fixture.ts";

type Vector = { id: string; fn: string; input: Record<string, unknown>; expected: unknown; tolerance: unknown };
const groups = vectors as unknown as Record<string, Vector[]>;
const U3_GROUPS = ["stars", "motion", "colour", "precession"] as const;
const byId = new Map<string, Vector>();
for (const g of U3_GROUPS) for (const v of groups[g] ?? []) byId.set(v.id, v);
const vec = (id: string): Vector => {
  const v = byId.get(id);
  if (!v) throw new Error(`no vector ${id}`);
  return v;
};

function near(actual: number, expected: number, tol: number, what: string) {
  expect(Math.abs(actual - expected), `${what}: ${actual} vs ${expected}`).toBeLessThanOrEqual(tol + 1e-12);
}
const deg = (r: number) => (r * 180) / Math.PI;

describe("sky-vectors.json: every group is run", () => {
  it("has the counts of SPEC-SKY section 14", () => {
    const counts = Object.fromEntries(U3_GROUPS.map((g) => [g, groups[g]?.length ?? 0]));
    expect(counts).toEqual({ stars: 7, motion: 5, colour: 15, precession: 13 });
  });
  it("108 vectors in all, and U2 plus U3 groups cover every group in the file", () => {
    const all = Object.keys(groups).filter((k) => k !== "meta");
    const u2 = ["constants", "bodies", "planets", "light_time", "eclipses", "moons", "cycles"];
    expect([...u2, ...U3_GROUPS].sort()).toEqual(all.sort());
    expect(all.reduce((n, g) => n + (groups[g]?.length ?? 0), 0)).toBe(108);
  });
});

describe("stars (STAR-01 … 07)", () => {
  for (const v of groups.stars ?? []) {
    it(`${v.id} ${v.fn}`, () => {
      const i = v.input;
      let got: number;
      if (v.fn === "apparent_magnitude") got = apparentMagnitude(i.abs_mag as number, i.star_pos_pc as Vec3, i.observer_pos_pc as Vec3);
      else if (v.fn === "sun_magnitude") got = sunMagnitude(i.distance_au as number);
      else got = absoluteMagnitude(i.app_mag as number, i.distance_pc as number);
      near(got, v.expected as number, v.tolerance as number, v.id);
    });
  }
});

describe("motion (MOT-01 … 05)", () => {
  it("MOT-01 Barnard's Star: position, velocity and speed", () => {
    const v = vec("MOT-01");
    const i = v.input as Record<string, number>;
    const e = v.expected as { r0_pc: number[]; v_pc_per_yr: number[]; speed_km_s: number };
    const s = starState(i.ra_deg!, i.dec_deg!, 1000 / i.dist_pc!, i.pmra!, i.pmdec!, i.rv!);
    for (let k = 0; k < 3; k++) near(s.r0[k]!, e.r0_pc[k]!, v.tolerance as number, `r0[${k}]`);
    for (let k = 0; k < 3; k++) near(s.v[k]!, e.v_pc_per_yr[k]!, 1e-12, `v[${k}]`);
    near(vNorm(s.v) / KMS_TO_PC_PER_YR, e.speed_km_s, 0.005, "speed");
  });
  it("MOT-02 Barnard's Star: closest approach", () => {
    const v = vec("MOT-02");
    const i = v.input as { r0_pc: Vec3; v_pc_per_yr: Vec3; epoch: number };
    const e = v.expected as { year: number; distance_ly: number };
    const ca = closestApproach(i.r0_pc, i.v_pc_per_yr);
    near(i.epoch + ca.years, e.year, v.tolerance as number, "year");
    near(ca.distancePc * PC_LY, e.distance_ly, 0.0005, "distance");
  });
  it("MOT-03 Arcturus moves 1.267° in 2,000 years", () => {
    const v = vec("MOT-03");
    const s = starStateFromRow(REF_STARS.Arcturus!);
    const p = starPosition(s.r0, s.v, 2000, 4000);
    near(deg(angleBetween(s.r0, p)), v.expected as number, v.tolerance as number, v.id);
  });
  it("MOT-04 the Big Dipper's handle and bowl drift apart", () => {
    const v = vec("MOT-04");
    const e = v.expected as { now: number; later: number };
    const d = starStateFromRow(REF_STARS.Dubhe!);
    const k = starStateFromRow(REF_STARS.Alkaid!);
    const sep = (y: number) => deg(angleBetween(starPosition(d.r0, d.v, 2000, y), starPosition(k.r0, k.v, 2000, y)));
    near(sep(2000), e.now, v.tolerance as number, "now");
    near(sep(102000), e.later, v.tolerance as number, "later");
  });
  it("MOT-05 light-time rule for stars", () => {
    const v = vec("MOT-05");
    const i = v.input as { star_pos_pc: Vec3; observer_pos_pc: Vec3 };
    near(starTimeShiftYears(i.star_pos_pc, i.observer_pos_pc), v.expected as number, v.tolerance as number, v.id);
  });
});

describe("colour (COL-01 … 15)", () => {
  for (const v of groups.colour ?? []) {
    it(`${v.id} ${v.fn}`, () => {
      const i = v.input as Record<string, number>;
      const tol = v.tolerance as number;
      if (v.fn === "bv_to_temperature") near(bvToTemperature(i.bv!), v.expected as number, tol, v.id);
      else if (v.fn === "temperature_to_xy") {
        const [x, y] = temperatureToXy(i.t_kelvin!);
        const e = v.expected as { x: number; y: number };
        near(x, e.x, tol, "x");
        near(y, e.y, tol, "y");
      } else if (v.fn === "star_colour") {
        const c = starColour(i.bv!);
        (v.expected as number[]).forEach((e, k) => near(c[k]!, e, tol, `channel ${k}`));
      } else if (v.fn === "magnitude_to_lux" && v.id === "COL-14") {
        // Flag U3-A3: the input is V_SUN_1AU rounded to 4 decimals, the expected value was made from the unrounded
        // number (sky_ref.py build_vectors), so the rounded input gives 3.3 lux less. Run as generated: the Sun at 1 AU.
        near(V_SUN_1AU, i.v_mag!, 0.00005, "input is V at 1 AU, rounded");
        near(magnitudeToLux(V_SUN_1AU), v.expected as number, tol, v.id);
      } else if (v.fn === "magnitude_to_lux") near(magnitudeToLux(i.v_mag!), v.expected as number, tol, v.id);
      else {
        const j = gaiaToJohnson(i.g_mag!, i.bp_rp!);
        const e = v.expected as { V: number; B_V: number };
        near(j.v, e.V, tol, "V");
        near(j.bv, e.B_V, tol, "B-V");
      }
    });
  }
  it("a star with no colour index is drawn Sun-like (B−V 0.65)", () => {
    expect(starColour(null)).toEqual(starColour(0.65));
  });
});

describe("precession (PRE-01 … 13)", () => {
  for (const v of (groups.precession ?? []).filter((x) => x.fn === "precession_matrix_equ")) {
    it(`${v.id} matrix equals ERFA eraLtp`, () => {
      const m = precessionMatrixEqu((v.input as { jyear: number }).jyear);
      const e = v.expected as number[][];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) near(m[r]![c]!, e[r]![c]!, v.tolerance as number, `${v.id}[${r}][${c}]`);
    });
  }
  for (const v of (groups.precession ?? []).filter((x) => x.fn === "obliquity_of_date_deg")) {
    it(`${v.id} obliquity`, () => near(obliquityOfDateDeg((v.input as { jyear: number }).jyear), v.expected as number, v.tolerance as number, v.id));
  }
  function poleSearch(name: string, y0: number, y1: number, step: number) {
    const s = starStateFromRow(REF_STARS[name]!);
    let best: [number, number] | null = null;
    for (let y = y0; y <= y1; y += step) {
      const dec = declinationOfDateDeg(starPosition(s.r0, s.v, 2000, y), y);
      if (!best || dec > best[1]) best = [y, dec];
    }
    return best!;
  }
  it("PRE-11 Polaris nearest the pole", () => {
    const v = vec("PRE-11");
    const [y, dec] = poleSearch("Polaris", 1900, 2300, 1);
    const e = v.expected as { year: number; polar_distance_deg: number };
    const t = v.tolerance as { year: number; polar_distance_deg: number };
    near(y, e.year, t.year, "year");
    near(90 - dec, e.polar_distance_deg, t.polar_distance_deg, "distance");
  });
  it("PRE-12 Thuban nearest the pole", () => {
    const v = vec("PRE-12");
    const [y, dec] = poleSearch("Thuban", -3500, -2000, 1);
    const e = v.expected as { year: number; polar_distance_deg: number };
    const t = v.tolerance as { year: number; polar_distance_deg: number };
    near(y, e.year, t.year, "year");
    near(90 - dec, e.polar_distance_deg, t.polar_distance_deg, "distance");
  });
  it("PRE-13 Vega highest", () => {
    const v = vec("PRE-13");
    const [y, dec] = poleSearch("Vega", 12000, 16000, 2);
    const e = v.expected as { year: number; declination_deg: number };
    const t = v.tolerance as { year: number; declination_deg: number };
    near(y, e.year, t.year, "year");
    near(dec, e.declination_deg, t.declination_deg, "declination");
  });
  it("the ecliptic matrix is the equatorial one seen in ecliptic axes", () => {
    for (const y of [-10000, 0, 3000, 50000]) {
      const v: Vec3 = [0.3, -0.5, 0.81];
      const a = matApply(precessionMatrixEcl(y), equToEcl(v));
      const b = matApply(precessionMatrixEqu(y), v);
      // z of date is the height above the ecliptic of date and above the equator of date.
      near(a[2], vDot(eclipticPoleEqu(y), v), 1e-12, "ecliptic latitude");
      near(b[2], vDot(equatorPoleEqu(y), v), 1e-12, "declination");
      near(Math.hypot(...a), Math.hypot(...v), 1e-12, "length kept");
    }
  });
});
