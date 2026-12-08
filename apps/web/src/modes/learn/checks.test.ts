/** The check runner itself: comparisons, paths, refusals. The lessons' own checks run in lessons.test.ts. */
import { describe, expect, it } from "vitest";
import { AssertionSchema } from "@khu/lessons";
import { CHECKS, jdOfIso, runCheck, siderealReturn, moonStarLon } from "./checks.ts";

const run = (a: Record<string, unknown>) => runCheck(AssertionSchema.parse(a));

describe("runCheck", () => {
  it("equals, near and a range", () => {
    expect(run({ fn: "calendar.month", equals: 765433 }).ok).toBe(true);
    expect(run({ fn: "calendar.month", equals: 765432 }).ok).toBe(false);
    expect(run({ fn: "calendar.chelekSeconds", near: 3.333, tol: 0.001 }).ok).toBe(true);
    expect(run({ fn: "calendar.chelekSeconds", min: 3, max: 3.3 }).ok).toBe(false);
  });

  it("follows a path into the result", () => {
    expect(run({ fn: "calendar.visibility", args: [4938, 2, 2], path: "arc", equals: "11°11′00″" }).ok).toBe(true);
    expect(run({ fn: "calendar.visibility", args: [4938, 2, 2], path: "verdict", equals: "VISIBLE" }).ok).toBe(true);
  });

  it("fails, with a message, on an unknown function, a bad argument, or a non-number for near", () => {
    expect(run({ fn: "calendar.nothing", equals: 1 })).toMatchObject({ ok: false, message: "calendar.nothing is not in the check runner" });
    expect(run({ fn: "calendar.molad", args: ["5787", 0], equals: 1 }).message).toMatch(/threw: y must be a number/);
    expect(run({ fn: "calendar.moladSign", args: [5787, 0], near: 1, tol: 1 }).ok).toBe(false);
  });

  it("every function in the table is named <engine>.<name> for an engine the schema allows", () => {
    for (const name of Object.keys(CHECKS)) expect(AssertionSchema.safeParse({ fn: name, equals: 1 }).success, name).toBe(true);
  });
});

describe("helpers", () => {
  it("jdOfIso reads civil dates, Julian before 1582", () => {
    expect(jdOfIso("2000-01-01")).toBe(2451544.5);
    expect(jdOfIso("1178-04-20")).toBe(2151431.5); // independent: the Julian-calendar day-number formula
    expect(() => jdOfIso("20/4/1178")).toThrow();
  });

  it("siderealReturn brings the Moon back to the same stars", () => {
    const jd = jdOfIso("2028-04-24");
    const back = siderealReturn(jd);
    expect(back - jd).toBeGreaterThan(27);
    expect(back - jd).toBeLessThan(27.7);
    expect(Math.abs(moonStarLon(back) - moonStarLon(jd))).toBeLessThan(1e-6);
  });
});
