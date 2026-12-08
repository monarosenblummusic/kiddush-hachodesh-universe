import { describe, expect, it } from "vitest";
import { JERUSALEM, sunset } from "@khu/ephemeris";
import { jdFromCivil } from "@khu/time";
import { hebrewJump } from "./hebrewJump.ts";

describe("jumping to a Hebrew date (PLAN: the time machine)", () => {
  it("goes to 20 minutes after sunset in Jerusalem on the evening that begins it, as the Calculator does", () => {
    // 30 Nisan 5788 begins on the evening of 25 April 2028 (the Prologue's evening).
    const r = hebrewJump(5788, 1, 30);
    expect(r.kind).toBe("ok");
    const s = sunset(jdFromCivil({ year: 2028, month: 4, day: 25, hour: 6 }), JERUSALEM)!;
    if (r.kind === "ok") expect(r.jd).toBeCloseTo(s + 20 / 1440, 9);
  });

  it("2 Iyar 4938 is the evening of 20 April 1178 (Julian)", () => {
    const r = hebrewJump(4938, 2, 2);
    expect(r.kind).toBe("ok");
    if (r.kind === "ok") {
      const s = sunset(jdFromCivil({ year: 1178, month: 4, day: 20, hour: 6 }), JERUSALEM)!;
      expect(r.jd).toBeCloseTo(s + 20 / 1440, 9);
    }
  });

  it("refuses a date that does not exist, and says when the evening is beyond the real sky", () => {
    expect(hebrewJump(5786, 13, 1).kind).toBe("bad"); // 5786 is not a leap year
    expect(hebrewJump(5788, 1, 31).kind).toBe("bad");
    expect(hebrewJump(2.5, 1, 1).kind).toBe("bad");
    expect(hebrewJump(1, 7, 1).kind).toBe("outOfRange");
    expect(hebrewJump(9999, 7, 1).kind).toBe("outOfRange");
  });
});
