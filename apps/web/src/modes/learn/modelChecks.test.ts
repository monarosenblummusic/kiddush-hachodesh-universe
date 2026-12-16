/**
 * The `model.*` checks (RAMBAM-SECTION-PLAN 4 and 8, phase R1): the four fits of SPEC-RAMBAM-MODEL 10.1–10.4 and
 * the Moon's sizes, as a lesson's check would call them. No lesson uses them yet; the Rambam section's units will.
 */
import { describe, expect, it } from "vitest";
import { AssertionSchema, CHECK_NAMESPACES } from "@khu/lessons";
import { CHECKS, runCheck } from "./checks.ts";
import { MODEL_CHECKS } from "./modelChecks.ts";

const run = (a: Record<string, unknown>) => runCheck(AssertionSchema.parse(a));

describe("model.* checks", () => {
  it("are the four fits and the Moon's geometry, each in the check runner", () => {
    expect(Object.keys(MODEL_CHECKS).sort()).toEqual(["model.courseAddFit", "model.latitudeFit", "model.moonEquationFit", "model.moonGeometry", "model.sunEquationFit"]);
    for (const k of Object.keys(MODEL_CHECKS)) expect(CHECKS[k]).toBe(MODEL_CHECKS[k]);
    expect(CHECK_NAMESPACES).toContain("model");
  });

  it("each fit holds within the spec's tolerance, as a lesson would state it", () => {
    const fits = [
      ["model.sunEquationFit", 1, 20],
      ["model.latitudeFit", 1, 80],
      ["model.courseAddFit", 0.75, 5],
      ["model.moonEquationFit", 3, 90],
    ] as const;
    for (const [fn, tol, at] of fits) {
      expect(run({ fn, path: "ok", equals: true }).ok).toBe(true);
      expect(run({ fn, path: "tolerance", equals: tol }).ok).toBe(true);
      expect(run({ fn, path: "max", min: 0, max: tol }).ok).toBe(true);
      expect(run({ fn, path: "at", equals: at }).ok).toBe(true);
    }
    expect(run({ fn: "model.sunEquationFit", path: "max", near: 0.54, tol: 0.01 }).ok).toBe(true);
    expect(run({ fn: "model.latitudeFit", path: "max", near: 0.44, tol: 0.01 }).ok).toBe(true);
    expect(run({ fn: "model.courseAddFit", path: "max", near: 0.734, tol: 0.001 }).ok).toBe(true);
    expect(run({ fn: "model.moonEquationFit", path: "max", near: 2.17, tol: 0.01 }).ok).toBe(true);
    // A stricter claim than the fit fails, so the check measures something.
    expect(run({ fn: "model.moonEquationFit", path: "max", max: 2 }).ok).toBe(false);
  });

  it("model.moonGeometry gives the sizes the chips cite (5;15, 10;19, 49;41, 58;36)", () => {
    expect(run({ fn: "model.moonGeometry", path: "epicycle", equals: 5.25 }).ok).toBe(true);
    expect(run({ fn: "model.moonGeometry", path: "tableDistance", equals: 58.6 }).ok).toBe(true);
    expect(run({ fn: "model.moonGeometry", path: "offset", near: 10 + 19 / 60, tol: 1e-12 }).ok).toBe(true);
    expect(run({ fn: "model.moonGeometry", path: "deferent", near: 49 + 41 / 60, tol: 1e-12 }).ok).toBe(true);
  });
});
