/** The keys and the stick of Fly (ARCHITECTURE 4.4): W/S throttle, A/D yaw, R/F pitch, Q/E roll; the stick adds. */
import { afterEach, describe, expect, it } from "vitest";
import { TURN_DEG_PER_S, flyActive, flyInputFor, held, isFlyKey, stick } from "./flyInput.ts";

afterEach(() => {
  held.clear();
  stick.x = 0;
  stick.y = 0;
});

describe("Fly's input", () => {
  it("nothing held: at rest, and nothing asks for frames", () => {
    expect(flyInputFor(0.1)).toEqual({ throttle: 0, yawRad: 0, pitchRad: 0, rollRad: 0 });
    expect(flyActive()).toBe(false);
  });

  it("W is full throttle ahead, S full astern; the stick adds and the sum stays within ±1", () => {
    held.add("w");
    expect(flyInputFor(0.1).throttle).toBe(1);
    stick.y = 0.5;
    expect(flyInputFor(0.1).throttle).toBe(1);
    held.clear();
    held.add("s");
    expect(flyInputFor(0.1).throttle).toBe(-0.5);
    expect(flyActive()).toBe(true);
  });

  it("turning keys turn at 45° a second", () => {
    held.add("a");
    expect(flyInputFor(1).yawRad).toBeCloseTo((TURN_DEG_PER_S * Math.PI) / 180, 12);
    expect(flyInputFor(0.5).yawRad).toBeCloseTo((TURN_DEG_PER_S * Math.PI) / 360, 12);
  });

  it("knows its keys", () => {
    for (const k of ["w", "W", "a", "s", "d", "q", "e", "r", "f"]) expect(isFlyKey(k), k).toBe(true);
    expect(isFlyKey("x")).toBe(false);
  });
});
