/** U3: which constellation a direction falls in (JOURNEYS 3.2 "toward ⟨constellation⟩"), by the IAU boundaries. */
import { describe, expect, it } from "vitest";
import { CONSTELLATION_IDS, constellationOf } from "./constellation.ts";

const DEG = Math.PI / 180;
/** A unit vector in the J2000 ecliptic from J2000 right ascension (hours) and declination (degrees). */
function ecl(raH: number, decDeg: number) {
  const a = raH * 15 * DEG;
  const d = decDeg * DEG;
  const x = Math.cos(d) * Math.cos(a);
  const y = Math.cos(d) * Math.sin(a);
  const z = Math.sin(d);
  const e = 23.4392911 * DEG;
  return { x, y: y * Math.cos(e) + z * Math.sin(e), z: -y * Math.sin(e) + z * Math.cos(e) };
}

describe("constellationOf", () => {
  it.each([
    ["Sirius", 6.7525, -16.716, "CMa"],
    ["Alpha Centauri", 14.6601, -60.834, "Cen"],
    ["Betelgeuse", 5.9195, 7.407, "Ori"],
    ["Polaris", 2.5303, 89.264, "UMi"],
    ["Dubhe", 11.0621, 61.751, "UMa"],
    ["Vega", 18.6156, 38.784, "Lyr"],
  ])("%s lies in %s", (_n, ra, dec, want) => {
    expect(constellationOf(ecl(ra as number, dec as number))).toBe(want);
  });
  it("names 88 constellations, Serpens once", () => {
    expect(CONSTELLATION_IDS.length).toBe(88);
    expect(new Set(CONSTELLATION_IDS).size).toBe(88);
  });
});
