/** V1b step 6: planetshine as the highlight floor reads it (render/shade.ts shineWhiteOf). */
import { describe, expect, it } from "vitest";
import { shineWhiteOf } from "./shade.ts";
import { sunLuxAt } from "../world/bodyLight.ts";

describe("planetshine for the floor", () => {
  it("the Moon near new Moon is lit by a nearly full Earth, some thousands of times fainter than sunlight", () => {
    // 17 February 2026, about the new Moon: the Earth seen from the Moon is nearly full.
    const w = shineWhiteOf("Moon", 2461088.0);
    expect(w).toBeDefined();
    const ratio = (w! * Math.PI) / sunLuxAt(1);
    expect(ratio).toBeGreaterThan(1e-5);
    expect(ratio).toBeLessThan(1e-3);
  });
  it("a planet has no planetshine; a moon of a giant has its planet's", () => {
    expect(shineWhiteOf("Earth", 2461088.0)).toBeUndefined();
    expect(shineWhiteOf("Io", 2461088.0)).toBeGreaterThan(0);
  });
});
