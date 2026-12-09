import { describe, expect, it } from "vitest";
import { CROWD_PX, crowdedBySun } from "./labels.ts";

describe("labels piled on the Sun (Fable's U3 audit, S1)", () => {
  const sun = { x: 400, y: 300 };
  it("a planet's label within a few pixels of the Sun's is not drawn; the Sun's always is", () => {
    expect(crowdedBySun("Neptune", 401, 300, sun)).toBe(true);
    expect(crowdedBySun("Earth", 400, 300 + CROWD_PX - 1, sun)).toBe(true);
    expect(crowdedBySun("Sun", 400, 300, sun)).toBe(false);
  });
  it("farther off, or with no Sun on screen, every label shows", () => {
    expect(crowdedBySun("Jupiter", 400 + CROWD_PX + 1, 300, sun)).toBe(false);
    expect(crowdedBySun("Jupiter", 400, 300, null)).toBe(false);
  });
});
