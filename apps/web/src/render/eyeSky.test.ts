/**
 * Phase 4b, U2-A22 (flag P4b-A4): under the scattering air the eye adapts to the computed sky in view; which stars
 * show stays on SPEC-SKY's rule. The constants of ARCHITECTURE 5.5 are checked again against its scenes with that sky.
 */
import { describe, expect, it } from "vitest";
import { vec3 } from "@khu/frames";
import { observerWorld as W, tree } from "../world/world.ts";
import { observerPose, standAt } from "../world/observer.ts";
import { adaptation, L_DARK, starLimit } from "./exposure.ts";
import { computedSkyLuminance, eyeScene } from "./eye.ts";

const DEG = Math.PI / 180;
const sunAt = (altDeg: number, azDeg = 270) => vec3(Math.cos(altDeg * DEG) * Math.sin(azDeg * DEG), Math.cos(altDeg * DEG) * Math.cos(azDeg * DEG), Math.sin(altDeg * DEG));

describe("the computed sky the eye adapts to", () => {
  it("is dark at night, so a dark-adapted eye is unchanged", () => {
    expect(computedSkyLuminance(vec3(0, 1, 0.5), sunAt(-30), 45, 16 / 9)).toBeLessThan(L_DARK / 10);
  });

  it("grows as the Sun rises, from night through twilight to day", () => {
    const at = (alt: number) => computedSkyLuminance(vec3(0, 1, 0.3), sunAt(alt), 45, 16 / 9);
    const alts = [-18, -12, -8, -4, 0, 5, 20, 45];
    for (let i = 1; i < alts.length; i++) expect(at(alts[i]!)).toBeGreaterThan(at(alts[i - 1]!));
    // By day, a clear sky of hundreds to thousands of cd/m² (U2-A23's clean air: a zenith near 1,000).
    expect(at(45)).toBeGreaterThan(300);
    expect(at(45)).toBeLessThan(20_000);
  });

  it("is brighter looking toward the setting Sun than away from it", () => {
    const sun = sunAt(2, 270);
    expect(computedSkyLuminance(vec3(-1, 0, 0.1), sun, 45, 16 / 9)).toBeGreaterThan(computedSkyLuminance(vec3(1, 0, 0.1), sun, 45, 16 / 9));
  });
});

describe("ARCHITECTURE 5.5's scenes with the computed sky (constants unchanged)", () => {
  const jdNight = 2461384.3333333335; // 9 December 2026, 20:00 UT, a day after new moon
  const scene = (jd: number, look: { lookAzDeg: number; lookAltDeg: number }, air?: "scattering") => {
    const o = standAt("Earth", 31.778, 35.235, look);
    const pose = observerPose(o, W, jd, 0);
    return eyeScene({ eye: pose.position, jd, look: pose.aim, fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: "Earth", enuToEcliptic: tree.get(pose.position.frame).rotationToParent(jd), ...(air ? { air } : {}) });
  };

  it("Jerusalem, moonless night: the eye under the computed sky still sees to 6.5", () => {
    for (const look of [{ lookAzDeg: 90, lookAltDeg: 30 }, { lookAzDeg: 270, lookAltDeg: 10 }, { lookAzDeg: 0, lookAltDeg: 60 }]) {
      const s = scene(jdNight, look, "scattering");
      expect(starLimit(adaptation(s).luminance)).toBeGreaterThan(6.45);
      expect(s.skyRule).toBe(scene(jdNight, look).skyLuminance);
    }
  });

  it("by day the eye is set by the computed sky, and which stars show stays on Phase 3's rule", () => {
    const jdDay = 2461384.0; // 9 December 2026, 12:00 UT: 14:00 in Jerusalem
    const s = scene(jdDay, { lookAzDeg: 200, lookAltDeg: 20 }, "scattering");
    expect(s.sunAltDeg!).toBeGreaterThan(15);
    expect(adaptation(s).by.kind).toBe("sky");
    expect(s.skyLuminance).toBeGreaterThan(s.skyRule);
    // The star limit comes from skyRule: exactly what the scene without the computed sky gives.
    const rule = scene(jdDay, { lookAzDeg: 200, lookAltDeg: 20 });
    expect(adaptation({ ...s, skyLuminance: s.skyRule }).luminance).toBeCloseTo(adaptation(rule).luminance, 9);
  });
});
