/** U3: a star you are close to is drawn at least as wide as it is (its radius by SPEC-SKY 3.7). */
import { describe, expect, it } from "vitest";
import { AU_M, PC_M } from "@khu/frames";
import { starRadius } from "@khu/sky";
import { MAX_STAR_PX, trueSizePx } from "./layers/StarsLayer.ts";

const sirius = { absMag: 1.43, bv: 0.009 };

describe("a star's true width on screen", () => {
  it("Sirius from 200 of its radii is about as wide as the Sun from the Earth (2/200 rad)", () => {
    const d = (200 * starRadius(sirius.absMag, sirius.bv) * 695_700_000) / PC_M;
    const px = trueSizePx({ distPc: [d], ref: [sirius] }, 0, 1000);
    expect(px).toBeCloseTo(10, 6); // 2/200 rad × 1000 px/rad
  });
  it("is 0 for far stars, for the home file, and with no view given", () => {
    expect(trueSizePx({ distPc: [1], ref: [sirius] }, 0, 1000)).toBe(0);
    expect(trueSizePx({ dir: [0, 0, 1] }, 0, 1000)).toBe(0);
    expect(trueSizePx({ distPc: [(1.5 * AU_M) / PC_M], ref: [sirius] }, 0)).toBe(0);
  });
  it("the drawn width is capped at what every WebGL device allows", () => {
    expect(MAX_STAR_PX).toBe(64);
  });
});

describe("the honesty tag of a star drawn at its width", () => {
  it("a star drawn as a disc adds its radius tag (SPEC-SKY 3.7): Model for Sirius, Illustration for Betelgeuse", async () => {
    const { honestyItems, honestyTag } = await import("../world/hud.ts");
    const { starDiscTag } = await import("./layers/StarsLayer.ts");
    const base = { eye: { frame: "LOCAL", x: 0, y: 0, z: 0 }, look: { x: 1, y: 0, z: 0 }, up: null, fovDeg: 45, width: 1280, height: 800, jd: 2461395.4, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 }, standingOnEarth: false, anchorDistanceM: 0, starsShown: true, starTiles: true };
    const d = 1e-5;
    expect(starDiscTag({ distPc: [d], ref: [sirius] }, 1, 3000)).toBe("model");
    expect(starDiscTag({ distPc: [d, d], ref: [sirius, { absMag: -5.85, bv: 1.85 }] }, 2, 3000)).toBe("illustration");
    expect(starDiscTag({ distPc: [1], ref: [sirius] }, 1, 3000)).toBeNull();
    const items = honestyItems({ ...base, starDisc: "model" }, "real");
    expect(items.some((i) => i.id === "stars" && i.tag === "model" && i.why === "starRadius")).toBe(true);
    expect(honestyTag(honestyItems({ ...base, starDisc: "illustration" }, "real")).tag).toBe("illustration");
    expect(honestyItems(base, "real").some((i) => i.why === "starRadius")).toBe(false);
  });
});
