import { describe, expect, it } from "vitest";
import { TIERS, chooseTier, isSoftwareRenderer, isTierChoice } from "./tier.ts";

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
  it("auto picks low on a software renderer (no GPU: bloom and multisampling cost more than they show)", () => {
    expect(chooseTier({ choice: "auto", halfFloat: true, touch: false, software: true })).toBe("low");
    expect(chooseTier({ choice: "high", halfFloat: true, touch: false, software: true })).toBe("high");
    for (const name of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", "llvmpipe (LLVM 15.0.7, 256 bits)", "Microsoft Basic Render Driver"])
      expect(isSoftwareRenderer(name)).toBe(true);
    for (const name of ["ANGLE (Apple, Apple M2, OpenGL 4.1)", "Mali-G710", "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)"]) expect(isSoftwareRenderer(name)).toBe(false);
  });
  it("the user's choice wins, unless the device cannot draw it", () => {
    expect(chooseTier({ choice: "low", halfFloat: true, touch: false })).toBe("low");
    expect(chooseTier({ choice: "high", halfFloat: true, touch: true })).toBe("high");
    expect(chooseTier({ choice: "high", halfFloat: false, touch: false })).toBe("low");
    expect(isTierChoice("mid")).toBe(true);
    expect(isTierChoice("ultra")).toBe(false);
  });
});
