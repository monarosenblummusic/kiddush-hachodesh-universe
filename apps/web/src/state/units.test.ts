/** The distance unit setting: kilometres by default, miles on request, remembered in the browser. */
import { describe, expect, it } from "vitest";
import { initialUnits } from "./stores.ts";

describe("distance units (the owner's request, 8 December 2026)", () => {
  it("kilometres unless miles were chosen", () => {
    expect(initialUnits(null)).toBe("km");
    expect(initialUnits("km")).toBe("km");
    expect(initialUnits("mi")).toBe("mi");
    expect(initialUnits("furlongs")).toBe("km");
  });
});
