/**
 * U4 audit S2, met again in the fix pass: the honesty list names the Milky Way only when some of its light is on
 * screen. The layer counted every lit particle on the whole sky, so the opening view near the Earth, looking away
 * from the band, was tagged Model for a glow that was not in it.
 */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { galacticAxesEcl } from "@khu/sky";
import { GalaxyLayer } from "./GalaxyLayer.ts";
import { sunInGalaxyAt } from "../../world/milkyWay.ts";

const HOME = sunInGalaxyAt(0);
const look = (g: GalaxyLayer, d: readonly number[], fov = 45) => {
  g.camera.position.set(0, 0, 0);
  g.camera.fov = fov;
  g.camera.aspect = 1.6;
  g.camera.updateProjectionMatrix();
  g.camera.lookAt(new Vector3(d[0], d[2], -d[1]!));
  g.camera.updateMatrixWorld();
};

describe("the Milky Way on screen", () => {
  it("looking at the centre of the Galaxy, much of it is on screen; looking at its pole with a narrow view, none of the band", () => {
    const g = new GalaxyLayer();
    g.update({ eye: [HOME[0], HOME[1], HOME[2]], limitMag: 6.5, tier: "low", deepYears: 0, allowed: true });
    look(g, [-HOME[0], -HOME[1], -HOME[2]]);
    const centre = g.seenCount();
    expect(centre).toBeGreaterThan(1000);
    expect(centre).toBeLessThan(g.shown);
    const z = galacticAxesEcl().z as unknown as number[];
    look(g, z, 20);
    // The view turned: counted again once it rests (the second frame with the same view).
    g.seenCount();
    expect(g.seenCount()).toBeLessThan(centre / 50);
  });
  it("nothing is on screen when the glow is not drawn", () => {
    const g = new GalaxyLayer();
    g.update({ eye: [HOME[0], HOME[1], HOME[2]], limitMag: 6.5, tier: "low", deepYears: 0, allowed: false });
    look(g, [-HOME[0], -HOME[1], -HOME[2]]);
    expect(g.seenCount()).toBe(0);
  });
});
