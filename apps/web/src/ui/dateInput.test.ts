import { describe, expect, it } from "vitest";
import { formatDateInput, parseDateInput } from "./dateInput.ts";

describe("typing a date", () => {
  it("reads a civil date and UT time", () => {
    expect(parseDateInput("2027-03-20 20:25")).toBeCloseTo(2461485.3506944, 6);
    expect(parseDateInput("2000-01-01")).toBe(2451544.5);
  });

  it("reads years before 1582 as Julian and BCE years as negative (astronomical)", () => {
    expect(parseDateInput("333-01-27 12:00")).toBe(1842713);
    expect(parseDateInput("-4712-01-01 12:00")).toBe(0);
  });

  it("rejects nonsense", () => {
    expect(parseDateInput("yesterday")).toBeNull();
    expect(parseDateInput("2026-13-01")).toBeNull();
    expect(parseDateInput("2026-02-30")).toBeNull();
    expect(parseDateInput("1582-10-10")).toBeNull();
  });

  it("writes what it reads", () => {
    const jd = parseDateInput("1178-04-28 15:40")!;
    expect(formatDateInput(jd)).toBe("1178-04-28 15:40");
  });
});
