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

describe("PHASE3-AUDIT S1: a Moon seen from Jerusalem, not a point seen from the Earth's centre", () => {
  const seen = (half: string, lat: number, path: string) => run({ fn: "ephemeris.moonAltitude", args: [half, 12, lat, 2028], path, near: 0, tol: 1e9 }).actual as number;
  const point = (half: string, lat: number, path: string) => run({ fn: "ephemeris.eclipticAltitude", args: [half, 12, lat, 2028], path, near: 0, tol: 1e9 }).actual as number;

  // The audit's figures, each to within a tenth of a degree (its method and ours differ in the second decimal).
  const about = (x: number, want: number) => expect(Math.abs(x - want), `${x} against ${want}`).toBeLessThan(0.1);
  it("gives the audit's heights, a Moon at its mean distance with refraction (to a tenth of a degree)", () => {
    about(seen("spring", 0, "min"), 8.2);
    about(seen("spring", 0, "max"), 10.2);
    about(seen("autumn", 0, "min"), 5.2);
    about(seen("autumn", 0, "max"), 8.1);
    about(seen("autumn", 0, "mean"), 6.3);
    about(seen("autumn", 5, "mean"), 10.0);
    about(seen("autumn", -5, "mean"), 2.7);
  });

  it("stands lower than the point by the parallax, less what the air gives back", () => {
    for (const [h, lat] of [["spring", 0], ["autumn", 0], ["autumn", 5], ["autumn", -5]] as const) {
      const d = point(h, lat, "mean") - seen(h, lat, "mean");
      expect(d, `${h} ${lat}`).toBeGreaterThan(0.5);
      expect(d, `${h} ${lat}`).toBeLessThan(1.0);
    }
  });

  it("agrees with the Prologue's Moon: a Moon on 25 April 2028 seen like this stands where crescent() puts it", () => {
    // crescent() uses the real distance; 25 April 2028 is a single evening, so compare with a loose bound.
    const r = run({ fn: "ephemeris.crescent", args: ["2028-04-25"], path: "moonAltDeg", near: 9.2, tol: 0.05 });
    expect(r.ok).toBe(true);
  });
});

describe("PHASE3-AUDIT S8: facts the lessons showed without a check", () => {
  it("a month with its whole weeks dropped is 1-12-793", () => {
    expect(run({ fn: "calendar.monthSignWeeksDropped", equals: "1-12-793" }).ok).toBe(true);
  });

  it("the Rambam's verdict for the evening a civil date begins", () => {
    expect(run({ fn: "calendar.verdictOf", args: ["2028-04-25"], equals: "VISIBLE" }).ok).toBe(true);
    expect(run({ fn: "calendar.verdictOf", args: ["2027-10-30"], equals: "NOT_VISIBLE" }).ok).toBe(true);
    expect(run({ fn: "calendar.verdictOf", args: ["1178-04-20"], equals: "VISIBLE" }).ok).toBe(true);
  });
});
