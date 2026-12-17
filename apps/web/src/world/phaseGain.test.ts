/** V2-DESIGN D6: the phase gain (V1b-4). The drawn disc follows the catalogue's phase curve. */
import { describe, expect, it } from "vitest";
import { lawDisc, lawOf, phaseGain, skyPhase, takesPhaseGain } from "./bodyLight.ts";
import { highlightFloor, type LitDisc } from "../render/exposure.ts";

const DEG = Math.PI / 180;
/** The Lommel–Seeliger sphere's phase function (closed form), for the lunar law at L = 1. */
const phiLS = (a: number) => (a <= 0 ? 1 : 1 - Math.sin(a / 2) * Math.tan(a / 2) * Math.log(1 / Math.tan(a / 4)));
/** Lambert's sphere: ((π − α)·cos α + sin α) ÷ π. */
const phiLambert = (a: number) => ((Math.PI - a) * Math.cos(a) + Math.sin(a)) / Math.PI;

describe("lawDisc", () => {
  it("is 1 at full phase", () => {
    for (const id of ["Moon", "Mars", "Io"] as const) expect(lawDisc(lawOf(id), 0)).toBeCloseTo(1, 12);
  });
  it("matches the closed form L·Φ_LS + (1 − L)·⅔·Φ_Lambert over the grid (the half Moon 0.249)", () => {
    for (const deg of [10, 30, 60, 90, 120, 150]) {
      const a = deg * DEG;
      const L = Math.exp(-deg / 60);
      const closed = (L * phiLS(a) + (1 - L) * (2 / 3) * phiLambert(a)); // L(0) = 1, so the full disc is 1
      expect(Math.abs(lawDisc(lawOf("Moon"), deg) - closed)).toBeLessThan(0.006);
    }
    expect(lawDisc(lawOf("Moon"), 90)).toBeCloseTo(0.249, 2);
  });
  it("Lambert's disc is Lambert's phase function", () => {
    for (const deg of [30, 90, 150]) expect(Math.abs(lawDisc(lawOf("Jupiter"), deg) - phiLambert(deg * DEG))).toBeLessThan(0.006);
  });
});

describe("phaseGain", () => {
  it("is the design's table for the Moon, Mercury, Mars and a moon by the generic ball", () => {
    const table: Record<string, number[]> = {
      Moon: [1.0, 0.85, 0.65, 0.47, 0.37, 0.3, 0.33],
      Mercury: [1.0, 0.68, 0.48, 0.35, 0.29, 0.26, 0.19],
      Mars: [1.0, 0.86, 0.73, 0.79, 0.81, 0.66, 0.75],
      Io: [1.0, 1.06, 1.17, 1.26, 1.28, 1.26, 1.16],
    };
    const phases = [0, 10, 30, 60, 90, 120, 150];
    for (const [id, row] of Object.entries(table))
      phases.forEach((a, i) => expect(Math.abs(phaseGain(id as "Moon", a).gain - row[i]!)).toBeLessThan(0.075));
  });
  it("the design's pinned values: the Moon 1 ± 0.01 at 0°, 0.47 ± 0.02 at 60°, 0.37 ± 0.02 at 90°; Mercury 0.26 ± 0.02 at 120°", () => {
    expect(Math.abs(phaseGain("Moon", 0).gain - 1)).toBeLessThan(0.01);
    expect(Math.abs(phaseGain("Moon", 60).gain - 0.47)).toBeLessThan(0.02);
    expect(Math.abs(phaseGain("Moon", 90).gain - 0.37)).toBeLessThan(0.02);
    expect(Math.abs(phaseGain("Mercury", 120).gain - 0.26)).toBeLessThan(0.02);
  });
  it("the drawn disc times the gain carries the catalogue's light: the Moon every 10° to 150° within 2 %", () => {
    for (let a = 10; a <= 150; a += 10) {
      const g = phaseGain("Moon", a).gain;
      if (g <= 0.1 || g >= 1.5) continue;
      expect(Math.abs((lawDisc(lawOf("Moon"), a) * g) / skyPhase("Moon", a).ratio - 1)).toBeLessThan(0.02);
    }
  });
  it("is 1 for the worlds drawn by Lambert and for the Sun", () => {
    for (const id of ["Venus", "Earth", "Titan", "Jupiter", "Saturn", "Uranus", "Neptune", "Sun"] as const) {
      expect(takesPhaseGain(id)).toBe(false);
      expect(phaseGain(id, 90).gain).toBe(1);
    }
  });
  it("stays within 0.1 to 1.5 and passes on the catalogue's extrapolated flag", () => {
    for (let a = 0; a <= 179; a += 1) {
      const g = phaseGain("Moon", a).gain;
      expect(g).toBeGreaterThanOrEqual(0.1);
      expect(g).toBeLessThanOrEqual(1.5);
    }
    expect(phaseGain("Moon", 175).extrapolated).toBe(skyPhase("Moon", 175).extrapolated);
    expect(skyPhase("Moon", 175).extrapolated).toBe(true);
  });
});

describe("the floor takes the gain (Q1)", () => {
  it("a disc's floor scales with its gain, so the disc that sets it is drawn as before", () => {
    const d: LitDisc = { id: "Moon", sizePx: 400, inView: 1, sunWhite: 4000, litShare: 0.5 };
    expect(highlightFloor([{ ...d, gain: 0.37 }])).toBeCloseTo(0.37 * highlightFloor([d]), 9);
    expect(highlightFloor([{ ...d, gain: 1 }])).toBe(highlightFloor([d]));
  });
});
