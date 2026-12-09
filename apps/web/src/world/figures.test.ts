import { describe, expect, it } from "vitest";
import { FIGURES, figureSegments, figureStarDirs, ghostSegments } from "./figures.ts";
import { DIPPER, ORION, namedStar, spacePointPc } from "./starCatalogue.ts";

const angle = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number) =>
  (Math.acos(Math.min(1, a[i]! * b[j]! + a[i + 1]! * b[j + 1]! + a[i + 2]! * b[j + 2]!)) * 180) / Math.PI;
const JD = 2461056; // January 2026

describe("the Journey 5 figures (Fable's U3 audit, B2)", () => {
  it("Orion joins its seven stars, the Dipper its seven, each star in at least one line", () => {
    for (const [name, group] of [["orion", ORION], ["dipper", DIPPER]] as const) {
      const ids = new Set(FIGURES[name].flat());
      expect([...ids].sort()).toEqual(Object.values(group).sort());
    }
    expect(FIGURES.orion).toHaveLength(8);
    expect(FIGURES.dipper).toHaveLength(7);
  });
  it("from the Sun, the belt's ends (Alnitak to Mintaka) stand 2.74° apart, as J5-belt says", () => {
    const seg = figureSegments("orion", [0, 0, 0], JD);
    const k = FIGURES.orion.findIndex(([a, b]) => (a === ORION.Mintaka && b === ORION.Alnilam) || (a === ORION.Alnilam && b === ORION.Mintaka));
    expect(k).toBeGreaterThanOrEqual(0);
    const dirs = figureStarDirs("orion", [0, 0, 0], JD);
    const ids = Object.values(ORION);
    const at = (id: string) => ids.indexOf(id as (typeof ids)[number]) * 3;
    expect(angle(dirs, at(ORION.Alnitak), dirs, at(ORION.Mintaka))).toBeCloseTo(2.74, 1);
    expect(seg.length).toBe(FIGURES.orion.length * 6);
  });
  it("500 light-years to the side, the figure is another shape: a line's angle changes", () => {
    const side = spacePointPc("orion-side", 500, 0);
    const home = figureSegments("orion", [0, 0, 0], JD);
    const away = figureSegments("orion", [side.x, side.y, side.z], JD);
    let changed = 0;
    for (let s = 0; s < FIGURES.orion.length; s++) if (Math.abs(angle(home, s * 6, home, s * 6 + 3) - angle(away, s * 6, away, s * 6 + 3)) > 1) changed++;
    expect(changed).toBeGreaterThan(3);
  });
  it("deep time moves the Dipper's stars: Dubhe to Alkaid differs after 100,000 years", () => {
    const now = figureStarDirs("dipper", [0, 0, 0], JD);
    const later = figureStarDirs("dipper", [0, 0, 0], JD + 100000 * 365.25);
    const ids = Object.values(DIPPER);
    const at = (id: string) => ids.indexOf(id as (typeof ids)[number]) * 3;
    expect(angle(now, at(DIPPER.Dubhe), now, at(DIPPER.Alkaid))).toBeCloseTo(25.7, 0);
    expect(angle(later, at(DIPPER.Dubhe), later, at(DIPPER.Alkaid))).toBeCloseTo(27.2, 0);
    expect(namedStar(DIPPER.Dubhe).absMag).toBeLessThan(0);
  });
  it("the ghost keeps the home shape, laid over the figure where it stands now", () => {
    const side = spacePointPc("orion-side", 20, 0);
    const eye: [number, number, number] = [side.x, side.y, side.z];
    const home = figureSegments("orion", [0, 0, 0], JD);
    const ghost = ghostSegments("orion", eye, JD, JD);
    const now = figureSegments("orion", eye, JD);
    for (let s = 0; s < FIGURES.orion.length; s++) expect(angle(ghost, s * 6, ghost, s * 6 + 3)).toBeCloseTo(angle(home, s * 6, home, s * 6 + 3), 3); // float32
    // Laid over: every corner within a few degrees of the figure's (the figure changes by 2.2° at 20 ly), not 20° off.
    let worst = 0;
    for (let i = 0; i < now.length; i += 3) worst = Math.max(worst, angle(ghost, i, now, i));
    expect(worst).toBeLessThan(3);
    expect(Math.max(...Array.from({ length: now.length / 3 }, (_, i) => angle(home, i * 3, now, i * 3)))).toBeGreaterThan(worst);
  });
});
