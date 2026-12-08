/** Distances and light-times in the tap menu header (JOURNEYS 2.4): in the current language, the units sensible for the size. */
import { describe, expect, it } from "vitest";
import { formatDistance, formatLightTime } from "./format.ts";

const au = (n: string) => `${n} AU`;

describe("distance and light-time for people", () => {
  it.each([
    [500, "en", "500 m"],
    [384_400_000, "en", "384,400 km"],
    [2.25e11, "en", au("1.5")],
    [6.3e12, "en", au("42")],
  ] as const)("%d m in %s", (m, lang, want) => {
    expect(formatDistance(m, lang, au).replace(/\s/g, " ")).toBe(want);
  });
  it.each([
    [3.8e8, "en", "1.3 sec"],
    [1.496e11, "en", "8.3 min"],
    [4.3e12, "en", "4 hr"],
    [9.5e15 * 4.2, "en", "4.2 yrs"],
  ] as const)("light-time for %d m", (m, lang, want) => {
    expect(formatLightTime(m, lang).replace(/\s/g, " ")).toBe(want);
  });
  it("Hebrew uses Hebrew units", () => {
    expect(formatDistance(384_400_000, "he", au)).toMatch(/ק״מ|ק"מ|קילומטר/);
    expect(formatLightTime(1.496e11, "he")).toMatch(/דק/);
  });
});

describe("the HUD's distances (JOURNEYS 3.2: the number stays between 1 and 1,000 where it can)", () => {
  const mkm = (n: string) => `${n} million km`;
  it.each([
    [1.2e9, "1.2 million km"],
    [2.5e10, "25 million km"],
    [2.673e11, au("1.787")],
  ] as const)("%d m", (m, want) => {
    expect(formatDistance(m, "en", au, { million: mkm, digits: 4 }).replace(/\s/g, " ")).toBe(want);
  });
});

describe("miles as well as kilometres (the owner's request, 8 December 2026)", () => {
  const mmi = (n: string) => `${n} million mi`;
  it.each([
    [500, "1,640 ft"],
    [1609.344, "1 mi"],
    [384_400_000, "238,900 mi"],
    [1.2e9, "745,600 mi"],
    [2.5e10, "15.5 million mi"],
    [2.673e11, au("1.787")],
  ] as const)("%d m in miles", (m, want) => {
    expect(formatDistance(m, "en", au, { million: mmi, digits: 4, units: "mi" }).replace(/\s/g, " ")).toBe(want);
  });
  it("kilometres stay the default", () => {
    expect(formatDistance(384_400_000, "en", au)).toBe(formatDistance(384_400_000, "en", au, { units: "km" }));
  });
  it("Hebrew miles are Hebrew", () => {
    expect(formatDistance(384_400_000, "he", au, { units: "mi" })).toMatch(/מייל|מיל/);
  });
});
