import { describe, expect, it } from "vitest";
import { formatAngle, formatFraction, formatThirds, formatChalakimTime } from "./format.ts";

const dms = (d: number, m: number, s = 0) => d * 3600 + m * 60 + s;

describe("calculator number formats", () => {
  it("angles to the second or the minute, as the spec prints them", () => {
    expect(formatAngle(dms(35, 38, 33))).toBe("35°38′33″");
    expect(formatAngle(dms(11, 11), { seconds: false })).toBe("11°11′");
    expect(formatAngle(dms(7, 3, 2))).toBe("7°03′02″");
    expect(formatAngle(0, { seconds: false })).toBe("0°00′");
  });
  it("signed angles keep a minus sign, and a plus when asked", () => {
    expect(formatAngle(-dms(3, 53), { seconds: false })).toBe("−3°53′");
    expect(formatAngle(dms(1, 30), { seconds: false, plus: true })).toBe("+1°30′");
    expect(formatAngle(0, { seconds: false, plus: true })).toBe("0°00′");
  });
  it("thirds, cut to whole seconds with the thirds shown", () => {
    expect(formatThirds(18738741)).toBe("86°45′12″21‴");
    expect(formatThirds(18738480)).toBe("86°45′08″00‴");
  });
  it("fractions", () => {
    expect(formatFraction({ num: 1, den: 4 })).toBe("1/4");
    expect(formatFraction({ num: -1, den: 3 })).toBe("−1/3");
    expect(formatFraction({ num: 0, den: 1 })).toBe("0");
  });
  it("a calendar moment as weekday-hours-chalakim", () => {
    expect(formatChalakimTime(54776713303)).toBe("7-2-1063");
    expect(formatChalakimTime(31524)).toBe("2-5-204");
  });
});
