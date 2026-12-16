/**
 * Golden vectors: every value in docs/reference/rambam-model-vectors.json (SPEC-RAMBAM-MODEL section 11).
 * Floats within tolerances.vector_abs (1e-6); every integer of the calendar exactly (===).
 * Never change an expected value to make a test pass (CLAUDE.md). Stop and flag it in docs/STATUS.md.
 */
import { describe, expect, it } from "vitest";
import vectors from "../../../docs/reference/rambam-model-vectors.json";
import { FULL, meanPositions, visibilityForN, type VisibilityResult } from "@khu/calendar";
import {
  CONSTANTS,
  courseAddGeo,
  equatorial,
  evening,
  horizonModel,
  inclinedModel,
  latitudeCircleForm,
  latitudeTableForm,
  moonEquation,
  moonFullModel,
  moonGeometry,
  moonTableModel,
  rhoFull,
  settingTurn,
  spheres3d,
  sunEquation,
  sunModel,
  type Arc,
} from "./index.ts";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
const V = vectors as unknown as {
  tolerances: Record<string, number>;
  constants: Record<string, Json>;
  functions: Record<string, Json[][]>;
  evenings: { id: string; calendar: Record<string, Json>; meanNode: number; [k: string]: Json }[];
  enlarged: { id: string; N: number; factors: { sun: number; moon: number; tilt: number }; [k: string]: Json }[];
};
const TOL = V.tolerances.vector_abs!;

/** Every mismatch between `actual` and `expected`: numbers within TOL, everything else equal, same keys. */
function diff(actual: unknown, expected: Json, path = "$"): string[] {
  if (expected === null || typeof expected !== "object") {
    if (typeof expected === "number") {
      if (typeof actual !== "number" || !(Math.abs(actual - expected) <= TOL)) return [`${path}: ${String(actual)} ≠ ${expected}`];
      return [];
    }
    return actual === expected ? [] : [`${path}: ${JSON.stringify(actual)} ≠ ${JSON.stringify(expected)}`];
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return [`${path}: not an array of ${expected.length}`];
    return expected.flatMap((e, i) => diff(actual[i], e, `${path}[${i}]`));
  }
  if (actual === null || typeof actual !== "object" || Array.isArray(actual)) return [`${path}: not an object`];
  const a = actual as Record<string, unknown>;
  const keys = new Set([...Object.keys(a).filter((k) => a[k] !== undefined), ...Object.keys(expected)]);
  return [...keys].flatMap((k) => (k in expected ? diff(a[k], expected[k]!, `${path}.${k}`) : [`${path}.${k}: not in the vectors`]));
}
const same = (actual: unknown, expected: Json) => expect(diff(actual, expected)).toEqual([]);

describe("constants (SPEC-RAMBAM-MODEL 2.2, 7.2, 8)", () => {
  it("are the vectors' sizes", () => same(CONSTANTS, V.constants));
  it("moonGeometry gives the four sizes of the Moon", () => {
    const g = moonGeometry();
    expect(g.epicycle).toBe(5.25);
    expect(g.tableDistance).toBe(58.6);
    expect(Math.abs(g.offset - (10 + 19 / 60))).toBeLessThan(1e-12);
    expect(Math.abs(g.deferent - (49 + 41 / 60))).toBeLessThan(1e-12);
    expect(Math.abs(g.offset + g.deferent - 60)).toBeLessThan(1e-12);
  });
  it("the tolerances are the spec's (section 10)", () => {
    expect(V.tolerances).toEqual({
      sunEquationFit_arcmin: 1, latitudeFit_arcmin: 1, courseAddFit_deg: 0.75, moonEquationFit_arcmin: 3,
      sunClosure_arcmin: 2.5, moonClosure_arcmin: 5.5, latitudeClosure_arcmin: 4, arcSphericalB1_arcmin: 15, vector_abs: 1e-6,
    });
  });
});

describe("functions (spot values)", () => {
  const one: Record<string, (x: number) => number> = {
    sunEquation,
    moonEquationTableDistance: (a) => moonEquation(a, 58.6),
    rhoFull,
    courseAddGeo,
    latitudeTableForm,
    latitudeCircleForm,
  };
  for (const [name, f] of Object.entries(one)) {
    it(name, () => {
      const rows = V.functions[name]!;
      expect(rows.length).toBeGreaterThan(0);
      for (const [x, y] of rows) same(f(x as number), y!);
    });
  }
  it("equatorial", () => {
    for (const [l, b, out] of V.functions.equatorial!) same(equatorial(l as number, b as number), out!);
  });
  it("settingTurn", () => {
    for (const [l, b, out] of V.functions.settingTurn!) same(settingTurn(l as number, b as number), out!);
  });
});

describe("the eleven evenings", () => {
  it("are eleven, with the spec's ids", () => {
    expect(V.evenings.map((e) => e.id)).toEqual(["E-B1", "E-T1", "E-P1", "E-B3", "E-B4", "E-B5", "E-B8", "E-B10", "E-B12", "E-B15", "E-B16"]);
  });
  for (const e of V.evenings) {
    describe(`${e.id} (N = ${String(e.calendar.N)})`, () => {
      const n = e.calendar.N as number;
      const v = visibilityForN(n);
      it("the calendar block is visibilityForN(N), integer for integer", () => {
        expect(v).toEqual(e.calendar);
        expect(meanPositions(n).meanNode).toBe(e.meanNode);
      });
      it("sun", () => same(sunModel(v), e.sun!));
      it("moonFull", () => same(moonFullModel(v, e.meanNode), e.moonFull!));
      it("moonTable", () => same(moonTableModel(v), e.moonTable!));
      it("inclined", () => same(inclinedModel(v), e.inclined!));
      it("horizon", () => same(horizonModel(v), e.horizon!));
      it("spheres3d", () => same(spheres3d(v, e.meanNode, v.status === "OK" ? "table" : "full"), e.spheres3d!));
      it("evening(N) gathers the same", () => {
        const all = evening(n);
        expect(all.calendar).toEqual(e.calendar);
        for (const k of ["sun", "moonTable", "moonFull", "inclined", "horizon", "spheres3d"] as const) same(all[k], e[k]!);
      });
      it("every arc value is the calendar's integer, the same in the vectors", () => {
        const all = evening(n);
        const arcs: Arc[] = [...all.sun.arcs, ...all.moonFull.arcs, ...(all.moonTable?.arcs ?? []), ...(all.inclined?.arcs ?? [])];
        for (const a of arcs) {
          if (a.kind === "calendar") {
            expect(Number.isInteger(a.value)).toBe(true);
            expect(a.value).toBe(v[a.field as keyof VisibilityResult]);
          } else {
            expect(a.value).toBeNull();
            expect(a.field).toBeNull();
          }
        }
        const json = [e.sun, e.moonFull, e.moonTable, e.inclined].flatMap((m) => (m && typeof m === "object" && !Array.isArray(m) ? (m.arcs as Json[]) : []));
        expect(arcs.map((a) => a.value)).toEqual(json.map((a) => (a as Record<string, Json>).value));
      });
    });
  }
  it("twiceElongArcsec is (2 × elong) mod 360°, exactly", () => {
    for (const e of V.evenings) {
      const v = visibilityForN(e.calendar.N as number);
      expect(moonFullModel(v, e.meanNode).twiceElongArcsec).toBe((2 * v.elong) % FULL);
    }
  });
});

describe("the enlarged view (SPEC 8)", () => {
  for (const x of V.enlarged) {
    it(x.id, () => {
      const v = visibilityForN(x.N);
      const k = x.factors;
      const sun = sunModel(v, k);
      same({ eccentricity: sun.eccentricity, centre: sun.centre, body: sun.body, geoLongitude: sun.geoLongitude }, x.sun!);
      const full = moonFullModel(v, meanPositions(x.N).meanNode, k);
      same({ epicycleRadius: full.epicycleRadius, epicycleCentre: full.epicycleCentre, body: full.body, longitude: full.longitude }, x.moonFull!);
      if (v.status === "OK") {
        const mt = moonTableModel(v, k)!;
        same({ epicycleRadius: mt.epicycleRadius, epicycleCentre: mt.epicycleCentre, body: mt.body, geoLongitude: mt.geoLongitude }, x.moonTable!);
        const inc = inclinedModel(v, k)!;
        same({ tilt: inc.tilt, geoLatitude: inc.geoLatitude, normal: inc.normal }, x.inclined!);
      } else {
        expect(x.moonTable).toBeUndefined();
      }
    });
  }
});
