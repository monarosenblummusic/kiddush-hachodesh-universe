/** U2-SCATTERING-AUDIT R4: the ceiling on the Moon's drawn brightness keeps the air's colour (an amber low Moon stays amber). */
import { describe, expect, it } from "vitest";
import { MOON_CD_M2, MOON_DRAWN_MAX, moonDisplay } from "./air.ts";

describe("a capped Moon keeps its reddening", () => {
  const amber = [1, 0.62, 0.3] as const;
  it("at night (a scale far past the ceiling) the brightest channel sits at the ceiling and the others keep the tint's ratios", () => {
    const c = moonDisplay(1, amber);
    expect(Math.max(...c)).toBeCloseTo(MOON_DRAWN_MAX, 9);
    expect(c[1] / c[0]).toBeCloseTo(0.62, 9);
    expect(c[2] / c[0]).toBeCloseTo(0.3, 9);
  });
  it("below the ceiling nothing changes", () => {
    const s = 0.5 / MOON_CD_M2;
    const c = moonDisplay(s, amber);
    expect(c[0]).toBeCloseTo(0.5, 9);
    expect(c[2]).toBeCloseTo(0.15, 9);
  });
});
