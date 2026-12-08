import { describe, expect, it } from "vitest";
import { hebrewToEday } from "@khu/calendar";
import { civilFromJd } from "@khu/time";
import { pinTarget } from "./pin.ts";

describe("F3: pinning the sky to the calculated evening (ARCHITECTURE 6.4, 8; Phase 2 audit)", () => {
  it("2 Iyar 4938: 20 minutes after sunset in Jerusalem on the evening before", () => {
    const p = pinTarget(hebrewToEday(4938, 2, 2));
    expect(p.kind).toBe("pinned");
    if (p.kind !== "pinned") return;
    const c = civilFromJd(p.jd);
    expect([c.calendar, c.year, c.month, c.day]).toEqual(["julian", 1178, 4, 20]);
    // Sunset in Jerusalem in late April is near 16:2x UT; plus 20 minutes.
    expect(c.hour).toBe(16);
    expect(p.jd - p.sunsetJd).toBeCloseTo(20 / 1440, 9);
  });
  it("a date beyond the real data cannot be pinned, and says why", () => {
    expect(pinTarget(hebrewToEday(9999, 1, 1))).toEqual({ kind: "outOfRange" });
    expect(pinTarget(hebrewToEday(1, 7, 1))).toEqual({ kind: "outOfRange" });
  });
});
