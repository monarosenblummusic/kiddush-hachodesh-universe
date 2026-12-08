import { describe, expect, it } from "vitest";
import { TIERS, chooseTier, isTierChoice } from "./tier.ts";

describe("device tier (ARCHITECTURE 5.4, 11)", () => {
  it("the table of 5.4: scene buffer, anti-aliasing, bloom levels, pixel ratio cap", () => {
    expect(TIERS.low).toEqual({ halfFloat: false, multisampling: 0, bloomLevels: 0, pixelRatioCap: 1.25 });
    expect(TIERS.mid).toEqual({ halfFloat: true, multisampling: 0, bloomLevels: 3, pixelRatioCap: 1.5 });
    expect(TIERS.high).toEqual({ halfFloat: true, multisampling: 4, bloomLevels: 5, pixelRatioCap: 2 });
  });
  it("auto picks high on a laptop, mid on a phone, low without half-float or with little memory", () => {
    expect(chooseTier({ choice: "auto", halfFloat: true, touch: false })).toBe("high");
    expect(chooseTier({ choice: "auto", halfFloat: true, touch: true })).toBe("mid");
    expect(chooseTier({ choice: "auto", halfFloat: false, touch: false })).toBe("low");
    expect(chooseTier({ choice: "auto", halfFloat: true, touch: true, memoryGb: 2 })).toBe("low");
  });
  it("the user's choice wins, unless the device cannot draw it", () => {
    expect(chooseTier({ choice: "low", halfFloat: true, touch: false })).toBe("low");
    expect(chooseTier({ choice: "high", halfFloat: true, touch: true })).toBe("high");
    expect(chooseTier({ choice: "high", halfFloat: false, touch: false })).toBe("low");
    expect(isTierChoice("mid")).toBe(true);
    expect(isTierChoice("ultra")).toBe(false);
  });
});
