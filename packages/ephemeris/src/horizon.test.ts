/**
 * Facing a body from anywhere you stand (U2-AUDIT B3): `horizontalFrom` gives a target's azimuth and altitude from
 * a site on any world, so a lesson's `look: {body}` cue works off the Earth.
 */
import { describe, expect, it } from "vitest";
import { JERUSALEM, horizontal } from "./index.ts";
import { horizontalFrom, sunBodyFixed } from "./worlds.ts";

const JD = 2461295.276; // 11 September 2026, 18:38 UT (the molad of Tishrei 5787)
const DEG = Math.PI / 180;

describe("horizontalFrom", () => {
  it("on the Earth agrees with the Jerusalem sky (to a degree: geometric, no refraction)", () => {
    for (const body of ["Moon", "Sun", "Mars", "Jupiter"] as const) {
      const a = horizontalFrom("Earth", JERUSALEM.lat, JERUSALEM.lon, body, JD);
      const b = horizontal(body, JD, JERUSALEM);
      expect(Math.abs(a.alt - b.alt), body).toBeLessThan(1);
      const dAz = Math.abs(((a.az - b.az + 540) % 360) - 180);
      expect(dAz * Math.cos(b.alt * DEG), body).toBeLessThan(1);
    }
  });

  it("on the Moon's near side the Earth stands high, on the far side it is below the ground", () => {
    expect(horizontalFrom("Moon", 0, 0, "Earth", JD).alt).toBeGreaterThan(75);
    expect(horizontalFrom("Moon", 0, 180, "Earth", JD).alt).toBeLessThan(-75);
  });

  it("the Sun's height on Mercury is the one its body-fixed direction gives", () => {
    const s = sunBodyFixed("Mercury", JD);
    for (const [lat, lon] of [[0, 0], [10, 90], [-30, -120]] as const) {
      const up = [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)];
      const alt = Math.asin(up[0]! * s.x + up[1]! * s.y + up[2]! * s.z) / DEG;
      expect(horizontalFrom("Mercury", lat, lon, "Sun", JD).alt).toBeCloseTo(alt, 1);
    }
  });

  it("azimuth is from north through east, 0 to 360", () => {
    const h = horizontalFrom("Mars", 10, 0, "Sun", JD);
    expect(h.az).toBeGreaterThanOrEqual(0);
    expect(h.az).toBeLessThan(360);
  });
});
