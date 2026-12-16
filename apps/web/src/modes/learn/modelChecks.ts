/**
 * The `model.*` checks of the Rambam section (RAMBAM-SECTION-PLAN 4 and 8, phase R1): the fits of
 * SPEC-RAMBAM-MODEL 10.1–10.4, each { max, at, tolerance, ok, … }, and the Moon's sizes. A Model chip that cites a
 * fit states it through one of these, so CI holds the chip to the spec's tolerance.
 */
import { courseAddFit, latitudeFit, moonEquationFit, moonGeometry, sunEquationFit } from "@khu/rambam-model";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;

export const MODEL_CHECKS: Record<string, Fn> = {
  "model.sunEquationFit": () => sunEquationFit(),
  "model.latitudeFit": () => latitudeFit(),
  "model.courseAddFit": () => courseAddFit(),
  "model.moonEquationFit": () => moonEquationFit(),
  "model.moonGeometry": () => moonGeometry(),
};
