/** U2-AUDIT S4: the `rim` air glow stays at the limb of a world seen whole, and fades out as the world fills the view. */
import { describe, expect, it } from "vitest";
import { RIM_FADE, rimFade } from "./air.ts";

describe("rimFade", () => {
  it("is whole from afar, nothing close up, and never goes back up as you near", () => {
    expect(rimFade(10)).toBe(1);
    expect(rimFade(RIM_FADE.full)).toBe(1);
    expect(rimFade(RIM_FADE.gone)).toBe(0);
    expect(rimFade(1.0001)).toBe(0);
    let last = 0;
    for (let r = 1; r <= 4; r += 0.05) {
      const f = rimFade(r);
      expect(f).toBeGreaterThanOrEqual(last);
      last = f;
    }
  });
  it("is gone by the time the world is 40° or more in radius on the sky (it fills most of a 45° view)", () => {
    expect(Math.asin(1 / RIM_FADE.gone) * (180 / Math.PI)).toBeGreaterThanOrEqual(40);
  });
});
