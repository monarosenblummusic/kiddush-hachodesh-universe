/**
 * U4 step 5: the Milky Way model (ARCHITECTURE 9, Model): a seeded disc with a bar, a bulge and four arms, laid in the
 * GALAXY frame by the galactic axes of SPEC-SKY 17, with the Sun where the frame tree puts it.
 */
import { describe, expect, it } from "vitest";
import { eclToGalactic, galacticAxesEcl, sunPathInYears, GAL_R0_PC } from "@khu/sky";
import { tree } from "./world.ts";
import {
  milkyWay,
  MW_DISC_SCALE_PC,
  MW_BAR_ANGLE_DEG,
  sunInGalaxyAt,
  heightAbovePlanePc,
  galactocentric,
  bandBrightness,
} from "./milkyWay.ts";

const N = 20000;
const mw = milkyWay(N, 7);
const sun = () => {
  const p = tree.toFrame({ frame: "SOLAR", x: 0, y: 0, z: 0 }, "GALAXY", 2451545);
  return [p.x, p.y, p.z] as const;
};

describe("the Milky Way model", () => {
  it("is seeded: the same seed gives the same particles, another seed others", () => {
    const again = milkyWay(N, 7);
    expect(Array.from(again.pos.slice(0, 30))).toEqual(Array.from(mw.pos.slice(0, 30)));
    expect(Array.from(milkyWay(N, 8).pos.slice(0, 30))).not.toEqual(Array.from(mw.pos.slice(0, 30)));
    expect(mw.count).toBe(N);
  });
  it("the Sun in the model is where the frame tree puts it (to 0.05 pc: the tree turns to the ecliptic with astronomy-engine's obliquity), 8,200 pc from the centre, in the plane", () => {
    const s = sunInGalaxyAt(0);
    const t = sun();
    for (let i = 0; i < 3; i++) expect(s[i]).toBeCloseTo(t[i]!, 1);
    const g = galactocentric(s);
    expect(Math.hypot(g[0], g[1])).toBeCloseTo(GAL_R0_PC, 6);
    expect(g[2]).toBeCloseTo(0, 6);
    expect(heightAbovePlanePc(s)).toBeCloseTo(0, 6);
  });
  it("the disc is thin and its light falls off outward on its scale length", () => {
    let zAbs = 0;
    let inner = 0;
    let outer = 0;
    for (let i = 0; i < N; i++) {
      const g = galactocentric([mw.pos[i * 3]!, mw.pos[i * 3 + 1]!, mw.pos[i * 3 + 2]!]);
      const r = Math.hypot(g[0], g[1]);
      if (r > 4000) zAbs += Math.abs(g[2]);
      if (r > 4000 && r < 4000 + MW_DISC_SCALE_PC) inner++;
      if (r > 4000 + MW_DISC_SCALE_PC && r < 4000 + 2 * MW_DISC_SCALE_PC) outer++;
    }
    expect(zAbs / N).toBeLessThan(400);
    // Exponential: each ring of one scale length holds fewer than the one inside it.
    expect(outer).toBeLessThan(inner);
  });
  it(`the bar points ${MW_BAR_ANGLE_DEG}° from the line to the Sun, its near end at positive longitudes`, () => {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < N; i++) {
      const g = galactocentric([mw.pos[i * 3]!, mw.pos[i * 3 + 1]!, mw.pos[i * 3 + 2]!]);
      if (Math.hypot(g[0], g[1]) > 3500 || mw.part[i] !== 1) continue;
      // The axis of a cloud: the mean of the doubled angle.
      const a = 2 * Math.atan2(g[1], g[0]);
      sx += Math.cos(a);
      sy += Math.sin(a);
    }
    let axis = ((Math.atan2(sy, sx) / 2) * 180) / Math.PI;
    if (axis < 0) axis += 180;
    // The Sun is at 180° in these coordinates; the bar's near end leans toward +y (positive longitude).
    expect(Math.abs(180 - axis - MW_BAR_ANGLE_DEG)).toBeLessThan(5);
  });
  it("seen from home the light lies along the galactic equator and is brightest toward the centre, in Sagittarius", () => {
    const b = bandBrightness(mw, sun());
    expect(b.inBand / b.offBand).toBeGreaterThan(5);
    expect(b.towardCentre / b.towardAnticentre).toBeGreaterThan(3);
  });
  it("galactic latitude from the model agrees with SPEC-SKY 17 (one set of axes)", () => {
    const { z } = galacticAxesEcl();
    expect(eclToGalactic(z).b).toBeCloseTo(90, 9);
  });
});

describe("the Sun's lap (deep time, Model)", () => {
  it("in 200,000 years the Sun goes 50.7 pc round the centre, toward galactic longitude 90°, staying 8,200 pc out", () => {
    const now = sunInGalaxyAt(0);
    const later = sunInGalaxyAt(200000);
    const step = [later[0] - now[0], later[1] - now[1], later[2] - now[2]] as const;
    expect(Math.hypot(...step)).toBeCloseTo(sunPathInYears(200000).arcPc, 1);
    expect(eclToGalactic(step).l).toBeGreaterThan(89);
    expect(eclToGalactic(step).l).toBeLessThan(91);
    const g = galactocentric(later);
    expect(Math.hypot(g[0], g[1])).toBeCloseTo(GAL_R0_PC, 6);
  });
  it("height above the plane: positive toward the north galactic pole", () => {
    const { z } = galacticAxesEcl();
    const s = sunInGalaxyAt(0);
    expect(heightAbovePlanePc([s[0] + 1000 * z[0], s[1] + 1000 * z[1], s[2] + 1000 * z[2]])).toBeCloseTo(1000, 6);
  });
});
