import { describe, expect, it } from "vitest";
import { matchPlaces, placeDir, type Candidate } from "./constellations-lib.ts";

describe("constellation line places", () => {
  it("reads d3-celestial's longitude (−180…180) as right ascension", () => {
    const a = placeDir([-90, 0]);
    expect(a[0]).toBeCloseTo(0, 12);
    expect(a[1]).toBeCloseTo(-1, 12); // RA 270°
    expect(placeDir([0, 90])[2]).toBeCloseTo(1, 12);
  });
  it("matches each place to the nearest star within reach, and refuses a place with none", () => {
    const at = (lon: number, lat: number, id: string, mag = 2): Candidate => ({ id, dir: placeDir([lon, lat]), mag });
    const stars = [at(10, 10, "a"), at(10.05, 10, "b"), at(50, -20, "c")];
    expect(matchPlaces([[10.04, 10], [10, 10.01], [-310, -20]], stars, 0.3)).toEqual(["b", "a", "c"]);
    expect(() => matchPlaces([[100, 0]], stars, 0.3)).toThrow(/100, 0/);
  });
});
