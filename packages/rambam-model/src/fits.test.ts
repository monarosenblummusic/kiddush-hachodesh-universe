/**
 * SPEC-RAMBAM-MODEL 10.1–10.5: the four fits against the calendar's exported tables, and the closures over
 * the sweep of 80,000 evenings. Tolerances are the spec's, written here as numbers so they cannot drift.
 */
import { describe, expect, it } from "vitest";
import vectors from "../../../docs/reference/rambam-model-vectors.json";
import { COURSE_ADD, DEG, LATITUDE, MOON_EQ, SUN_EQ, meanPositions, visibilityForN } from "@khu/calendar";
import {
  courseAddFit,
  horizonModel,
  inclinedModel,
  latitudeCircleFormFit,
  latitudeFit,
  moonEquationFit,
  moonFullModel,
  moonTableModel,
  rhoFull,
  sunEquationFit,
  sunModel,
  sunEccentricityFromTable,
  CONSTANTS,
  sunEquation,
} from "./index.ts";

type Fit = { max: number; at: number; residuals: number[]; tolerance: number; unit: string; table: string; [k: string]: unknown };
const V = vectors as unknown as { tolerances: { vector_abs: number }; fits: Record<string, Fit>; sweep: Record<string, Record<string, unknown>> };
const TOL = V.tolerances.vector_abs;
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(TOL);

describe("the Sun's eccentricity comes from the Rambam's own table (owner, 16 December 2026)", () => {
  it("is 2;04,54: of all sizes to a second of a part, the one whose worst difference from table 13:4 is least", () => {
    const e = sunEccentricityFromTable();
    expect(Math.round((e - 2) * 3600)).toBe(4 * 60 + 54);
    expect(CONSTANTS.sunEccentricity).toBe(e);
    for (const s of [-1, 1]) {
      const worse = Math.max(...SUN_EQ.map((t, i) => Math.abs(sunEquation(10 * i, e + s / 3600) * 60 - t)));
      expect(worse).toBeGreaterThan(sunEquationFit().max);
    }
  });
});

describe("the four fits against the calendar's tables (SPEC 10.1–10.4)", () => {
  const cases = [
    { name: "sunEquation", fn: sunEquationFit, tolerance: 1, at: 60, table: SUN_EQ.length, measured: 0.50 },
    { name: "latitude", fn: latitudeFit, tolerance: 1, at: 80, table: LATITUDE.length, measured: 0.44 },
    { name: "courseAdd", fn: courseAddFit, tolerance: 0.75, at: 5, table: COURSE_ADD[COURSE_ADD.length - 1]![0] + 1, measured: 0.734 },
    { name: "moonEquation", fn: moonEquationFit, tolerance: 3, at: 90, table: MOON_EQ.length, measured: 2.17 },
  ] as const;
  for (const c of cases) {
    it(`${c.name}: worst residual ${c.measured} at ${c.at}, within ${c.tolerance}`, () => {
      const f = c.fn();
      const j = V.fits[c.name]!;
      expect(f.tolerance).toBe(c.tolerance);
      expect(j.tolerance).toBe(c.tolerance);
      expect(f.ok).toBe(true);
      expect(f.max).toBeLessThanOrEqual(c.tolerance);
      expect(f.at).toBe(c.at);
      expect(f.at).toBe(j.at);
      near(f.max, j.max);
      expect(Math.abs(f.max - c.measured)).toBeLessThan(0.005);
      expect(f.residuals).toHaveLength(c.table);
      expect(f.residuals).toHaveLength(j.residuals.length);
      f.residuals.forEach((r, i) => near(r, j.residuals[i]!));
    });
  }
  it("the circle form of the latitude fits to 0.46′, also at 80°", () => {
    const f = latitudeCircleFormFit();
    const j = V.fits.latitudeCircleForm!;
    expect(f.ok).toBe(true);
    expect(f.at).toBe(80);
    near(f.max, j.max);
    f.residuals.forEach((r, i) => near(r, j.residuals[i]!));
  });
  it("the greatest equations of the constructions and the double elongation of the table distance", () => {
    near(sunEquationFit().greatestEquationOfConstruction!, V.fits.sunEquation!.greatestEquationOfConstruction as number);
    near(moonEquationFit().greatestEquationOfConstruction!, V.fits.moonEquation!.greatestEquationOfConstruction as number);
    near(moonEquationFit().doubleElongationOfTableDistance!, V.fits.moonEquation!.doubleElongationOfTableDistance as number);
    expect(Math.abs(rhoFull(moonEquationFit().doubleElongationOfTableDistance!) - 58.6)).toBeLessThan(1e-9);
  });
  it("a fit fails when the tolerance is not met (the check is not a constant)", () => {
    const f = moonEquationFit();
    expect(f.ok).toBe(f.max <= f.tolerance);
  });
});

describe("closures over the sweep (SPEC 10.5)", () => {
  const S = V.sweep as unknown as {
    ranges: [number, number][];
    evenings: number;
    eveningsWithStatusOK: number;
    sunClosure: { max: number; atN: number; tolerance: number };
    moonClosure: { max: number; atN: number; tolerance: number };
    latitudeClosure: { max: number; atN: number; tolerance: number };
    fullConstructionMinusCalendar: { max: number; atN: number; median: number };
    arcSphericalMinusCalendar: { evenings: number; median: number; max: number };
  };

  it("every evening of the two ranges: the three closures within 2.5′, 5.5′ and 4′, worst where the vectors say", () => {
    expect(S.ranges).toEqual([[0, 60000], [300000, 320000]]);
    const worst = { sun: [0, -1], moon: [0, -1], lat: [0, -1], full: [0, -1] };
    const full: number[] = [];
    const sph: number[] = [];
    let count = 0;
    let ok = 0;
    for (const [a, b] of S.ranges) {
      for (let n = a; n < b; n++) {
        const v = visibilityForN(n);
        count++;
        let c = Math.abs(sunModel(v).closureArcsec!) / 60;
        if (c > worst.sun[0]!) worst.sun = [c, n];
        if (v.status !== "OK") continue;
        ok++;
        c = Math.abs(moonTableModel(v)!.closureArcsec!) / 60;
        if (c > worst.moon[0]!) worst.moon = [c, n];
        c = Math.abs(inclinedModel(v)!.closureArcsec!) / 60;
        if (c > worst.lat[0]!) worst.lat = [c, n];
        c = Math.abs(moonFullModel(v, meanPositions(n).meanNode).minusCalendarArcsec!) / 60;
        full.push(c);
        if (c > worst.full[0]!) worst.full = [c, n];
        if (9 * DEG < v.arc! && v.arc! <= 14 * DEG) sph.push(Math.abs(horizonModel(v)!.sphere.arcSphericalMinusCalendarArcmin));
      }
    }
    expect(count).toBe(80000);
    expect(count).toBe(S.evenings);
    expect(ok).toBe(7059);
    expect(ok).toBe(S.eveningsWithStatusOK);

    expect(S.sunClosure.tolerance).toBe(2.5);
    expect(S.moonClosure.tolerance).toBe(5.5);
    expect(S.latitudeClosure.tolerance).toBe(4);
    expect(worst.sun[0]).toBeLessThanOrEqual(2.5);
    expect(worst.moon[0]).toBeLessThanOrEqual(5.5);
    expect(worst.lat[0]).toBeLessThanOrEqual(4);
    near(worst.sun[0]!, S.sunClosure.max);
    near(worst.moon[0]!, S.moonClosure.max);
    near(worst.lat[0]!, S.latitudeClosure.max);
    expect(worst.sun[1]).toBe(S.sunClosure.atN);
    expect(worst.moon[1]).toBe(S.moonClosure.atN);
    expect(worst.lat[1]).toBe(S.latitudeClosure.atN);

    // Reported, not gated (10.6, 10.7): the numbers are still the vectors'.
    full.sort((x, y) => x - y);
    sph.sort((x, y) => x - y);
    near(worst.full[0]!, S.fullConstructionMinusCalendar.max);
    expect(worst.full[1]).toBe(S.fullConstructionMinusCalendar.atN);
    near(full[Math.floor(full.length / 2)]!, S.fullConstructionMinusCalendar.median);
    expect(sph.length).toBe(S.arcSphericalMinusCalendar.evenings);
    near(sph[Math.floor(sph.length / 2)]!, S.arcSphericalMinusCalendar.median);
    near(sph[sph.length - 1]!, S.arcSphericalMinusCalendar.max);
  });

  it("the Rambam's example: arcSpherical − arc within 15′ (SPEC 10.7)", () => {
    const h = horizonModel(visibilityForN(29))!;
    expect(Math.abs(h.sphere.arcSphericalMinusCalendarArcmin)).toBeLessThanOrEqual(15);
    expect(h.sphere.arcSphericalMinusCalendarArcmin).toBeCloseTo(-9.03, 2);
  });
});
