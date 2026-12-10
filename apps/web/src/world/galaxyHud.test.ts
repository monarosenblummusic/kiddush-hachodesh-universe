/**
 * U4 step 5: out in the Galaxy the HUD says how far from the Sun and how far above (or below) the plane of the Milky
 * Way (ARCHITECTURE 12.5 U4 item 1), and the Milky Way model is in the honesty list as a Model.
 */
import { describe, expect, it } from "vitest";
import { galacticAxesEcl } from "@khu/sky";
import { observerWorld, tree } from "./world.ts";
import { whereAmI, honestyItems, GALAXY_HUD_FROM_PC } from "./hud.ts";
import { atPoint } from "./observer.ts";
import { sunInGalaxyAt } from "./milkyWay.ts";

const jd = 2461395.4;
const PC = 3.085677581491367e16;
const at = (up: number, out: number) => {
  const s = sunInGalaxyAt(0);
  const { x, z } = galacticAxesEcl();
  return atPoint({ frame: "GALAXY", x: s[0] + up * z[0] + out * x[0], y: s[1] + up * z[1] + out * x[1], z: s[2] + up * z[2] + out * x[2] }, 0, 0);
};

describe("the HUD in the Galaxy", () => {
  it(`past ${GALAXY_HUD_FROM_PC} pc from the Sun: the distance from the Sun and the height above the plane`, () => {
    const w = whereAmI(at(3000, 4000), observerWorld, jd, 0);
    expect(w.key).toBe("hud.where.galaxy");
    expect(w.distanceM! / PC).toBeCloseTo(5000, -1);
    // The tree's Sun and the model's differ by under 0.05 pc (milkyWay.test.ts).
    expect(w.heightM! / PC).toBeCloseTo(3000, -1);
  });
  it("below the plane the height is negative", () => {
    const w = whereAmI(at(-2500, 0), observerWorld, jd, 0);
    expect(w.key).toBe("hud.where.galaxy");
    expect(w.heightM! / PC).toBeCloseTo(-2500, -1);
  });
  it("nearer than that the HUD is as before: light-years from the Sun, toward a constellation", () => {
    const w = whereAmI(at(0, 500), observerWorld, jd, 0);
    expect(w.key).toBe("hud.where.toward");
  });
  it("the GALAXY frame is in the tree", () => expect(tree.has("GALAXY")).toBe(true));
});

describe("the honesty list", () => {
  it("the Milky Way drawn is a Model", () => {
    const s = { eye: { frame: "TOPO", x: 0, y: 0, z: 0 }, look: { x: 1, y: 0, z: 0 }, up: null, fovDeg: 60, width: 800, height: 600, jd, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 }, standingOnEarth: false, anchorDistanceM: 0, milkyWay: true };
    const items = honestyItems(s as never, "real");
    expect(items).toContainEqual({ id: "milkyWay", tag: "model", why: "milkyWay" });
    const none = honestyItems({ ...s, milkyWay: false } as never, "real");
    expect(none.some((i) => i.id === "milkyWay")).toBe(false);
  });
});
