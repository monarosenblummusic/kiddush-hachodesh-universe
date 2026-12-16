/**
 * R1 audit S3: the enlarged view's edges (SPEC-RAMBAM-MODEL 8, rules 6 and 7).
 * - The full construction's latitude follows enlarge.tilt, as the inclined circle does.
 * - Closures (and the miss in parts) are reported only at true scale; enlarged they are null.
 * - enlarge.tilt is bounded: the drawn tilt stays under 30°.
 */
import { describe, expect, it } from "vitest";
import { meanPositions, visibilityForN } from "@khu/calendar";
import { inclinedModel, moonFullModel, moonTableModel, sunModel } from "./index.ts";

const v = visibilityForN(29);
const mn = meanPositions(29).meanNode;
const K = { sun: 6, moon: 2, tilt: 3 };

describe("enlarged view edges (R1 audit S3)", () => {
  it("moonFull latitude uses the enlarged tilt", () => {
    const one = moonFullModel(v, mn);
    const big = moonFullModel(v, mn, { sun: 1, moon: 1, tilt: 3 });
    expect(big.latitude).toBeCloseTo(3 * one.latitude, 9);
    expect(moonFullModel(v, mn, K).latitude).toBeCloseTo(15 * Math.sin(((moonFullModel(v, mn, K).longitude - (360 - mn / 3600)) * Math.PI) / 180), 9);
  });
  it("closures are null when enlarged and numbers at true scale", () => {
    expect(typeof sunModel(v).closureArcsec).toBe("number");
    expect(sunModel(v, K).closureArcsec).toBeNull();
    expect(sunModel(v, K).missParts).toBeNull();
    expect(moonTableModel(v, K)!.closureArcsec).toBeNull();
    expect(moonTableModel(v, K)!.missParts).toBeNull();
    expect(inclinedModel(v, K)!.closureArcsec).toBeNull();
  });
  it("enlarge.tilt keeps the drawn tilt under 30°", () => {
    expect(() => inclinedModel(v, { sun: 1, moon: 1, tilt: 6 })).toThrow(RangeError);
    expect(() => inclinedModel(v, { sun: 1, moon: 1, tilt: 20 })).toThrow(RangeError);
    expect(() => inclinedModel(v, { sun: 1, moon: 1, tilt: 5.9 })).not.toThrow();
  });
});
