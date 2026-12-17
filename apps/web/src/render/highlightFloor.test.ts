/**
 * V1b: the highlight floor (ARCHITECTURE 5.5 amendment, approved 16 December 2026, VISUAL-PLAN V-A3;
 * docs/V1B-DESIGN.md section 3). The three tests 5.5 names come first.
 */
import { describe, expect, it } from "vitest";
import { E_MAX, KEY, WHITE, exposure, highlightFloor, type LitDisc } from "./exposure.ts";
import { bodyE, reflectanceScale, sunLuxAt, EARTH_MAP_SCALE } from "../world/bodyLight.ts";

/** three's ACES filmic curve (exposure 1) and sRGB encoding, for a grey value: display 0..1. */
export function display(linear: number): number {
  const v = Math.max(0, linear) / 0.6;
  const t = Math.min(1, Math.max(0, (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081)));
  return t <= 0.0031308 ? 12.92 * t : 1.055 * t ** (1 / 2.4) - 0.055;
}

const disc = (id: string, sizePx: number, rAu: number, over: Partial<LitDisc> = {}): LitDisc => ({
  id,
  sizePx,
  inView: 1,
  sunWhite: sunLuxAt(rAu) / Math.PI,
  litShare: 1,
  ...over,
});
/** The display value of a surface of reflectance A facing the Sun at rAu, the eye at max(adaptation, floor). */
const drawn = (A: number, rAu: number, adaptation: number, discs: LitDisc[]) => {
  const e = bodyE(exposure(Math.max(adaptation, highlightFloor(discs))), rAu);
  return display((A / Math.PI) * e);
};

describe("the highlight floor: ARCHITECTURE 5.5's three tests", () => {
  it("Jupiter filling half the view height is drawn between 55% and 95% of white", () => {
    const v = drawn(reflectanceScale("Jupiter"), 5.2, 6.7, [disc("Jupiter", 400, 5.2)]);
    expect(v).toBeGreaterThan(0.55);
    expect(v).toBeLessThan(0.95);
    // Without the floor, at the adaptation 6.7 cd/m² the view-share rule gives, it would be written white.
    expect(display((reflectanceScale("Jupiter") / Math.PI) * bodyE(exposure(6.7), 5.2))).toBeGreaterThan(0.99);
  });
  it("the Moon beside the Earth is darker by their albedo ratio (the Earth's snow: no cloud in its map, flag F1)", () => {
    const f = highlightFloor([disc("Earth", 300, 1), disc("Moon", 80, 1)]);
    const e = bodyE(exposure(f), 1);
    const moon = (reflectanceScale("Moon") / Math.PI) * e;
    const white = (1 / Math.PI) * e;
    const snow = (EARTH_MAP_SCALE / Math.PI) * e;
    expect(moon / white).toBeCloseTo(0.12, 2);
    expect(moon / snow).toBeGreaterThan(0.15 * 0.98);
    expect(moon / snow).toBeLessThan(0.15 * 1.02);
    expect(white).toBeCloseTo(WHITE, 6);
  });
  it("Neptune close up is well exposed: as a surface of the same albedo at 1 AU, and between half and 95% of white", () => {
    const A = reflectanceScale("Neptune");
    const far = drawn(A, 30.07, 1e-3, [disc("Neptune", 500, 30.07)]);
    const near = drawn(A, 1, 1e-3, [disc("X", 500, 1)]);
    expect(Math.abs(far / near - 1)).toBeLessThan(0.01);
    expect(far).toBeGreaterThan(0.5);
    expect(far).toBeLessThan(0.95);
  });
});

describe("the highlight floor: its own rules", () => {
  it("the Sun's disc sets no floor; nothing in view sets none", () => {
    expect(highlightFloor([disc("Sun", 300, 1)])).toBe(0);
    expect(highlightFloor([])).toBe(0);
  });
  it("a point sets none; the floor grows continuously with size and with entry into view", () => {
    expect(highlightFloor([disc("Mars", 0.5, 1.5)])).toBe(0);
    const full = highlightFloor([disc("Mars", 50, 1.5)]);
    let last = highlightFloor([disc("Mars", 0.5, 1.5)]);
    for (let s = 0.51; s <= 3; s += 0.01) {
      const f = highlightFloor([disc("Mars", s, 1.5)]);
      expect(f).toBeGreaterThanOrEqual(last);
      expect(f - last).toBeLessThan(full * 0.02);
      last = f;
    }
    let prev = 0;
    for (let v = 0; v <= 0.25; v += 0.01) {
      const f = highlightFloor([disc("Mars", 50, 1.5, { inView: v })]);
      expect(f - prev).toBeLessThanOrEqual(full * 0.05);
      prev = f;
    }
  });
  it("the floor never lowers the eye: max(adaptation, floor) ≥ adaptation", () => {
    for (const a of [1e-4, 0.1, 10, 1e4]) for (const s of [1, 10, 1000]) expect(Math.max(a, highlightFloor([disc("Moon", s, 1)]))).toBeGreaterThanOrEqual(a);
  });
  it("a thin crescent keeps the full floor; an unlit disc gives only its planetshine or its own light", () => {
    const full = highlightFloor([disc("Moon", 400, 1)]);
    expect(highlightFloor([disc("Moon", 400, 1, { litShare: 0.02 })])).toBeCloseTo(full, 10);
    expect(highlightFloor([disc("Moon", 400, 1, { litShare: 0, shineWhite: 0.5 })])).toBeCloseTo((KEY / WHITE) * 0.5, 10);
    expect(highlightFloor([disc("Earth", 400, 1, { litShare: 0, glow: 3 })])).toBeCloseTo((KEY / WHITE) * 3, 10);
  });
  it("of several discs, the one nearest the Sun sets it (Venus beside Mars)", () => {
    expect(highlightFloor([disc("Venus", 40, 0.72), disc("Mars", 40, 1.52)])).toBeCloseTo((KEY / WHITE) * (sunLuxAt(0.72) / Math.PI), 6);
  });
  it("at the floor an albedo-1 surface gets WHITE × π of sunlight, at any distance from the Sun", () => {
    for (const r of [0.39, 1, 5.2, 30]) expect(bodyE(exposure(highlightFloor([disc("X", 100, r)])), r)).toBeCloseTo(WHITE * Math.PI, 6);
  });
  it("the sunlight given to a shader is capped, so it stays finite on a phone's medium precision", () => {
    expect(bodyE(exposure(0), 0.3)).toBeLessThanOrEqual(E_MAX);
  });
});
