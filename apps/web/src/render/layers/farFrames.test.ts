/**
 * CI finding on PR 12 (U4): climbing out among the galaxies, each frame remade every galaxy's and every
 * Milky Way particle's direction and brightness on the CPU (about 30 ms here, 100 ms frames on GitHub). Now the GPU
 * does that from the eye (a uniform), and the CPU's picture (picking, the tier's cut, the counts) is remade at once
 * when the eye rests and at most every REMAKE_MS while it moves.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeGalaxies } from "@khu/catalog";
import { CosmicLayer, REMAKE_MS } from "./CosmicLayer.ts";
import { GalaxyLayer } from "./GalaxyLayer.ts";
import { GALAXIES_DRAWN } from "../../world/galaxySky.ts";

const buf = readFileSync(new URL("../../../public/data/galaxies/galaxies.bin", import.meta.url));
const file = decodeGalaxies(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

describe("the far layers while the eye moves", () => {
  it("the galaxies: the eye goes to the GPU every frame; the CPU's picture is not remade every frame, and is at rest", () => {
    expect(REMAKE_MS).toBe(250);
    const c = new CosmicLayer();
    c.update(file, [0, 0, 1], true, [], "low");
    const first = c.sky;
    expect(c.shown).toBe(GALAXIES_DRAWN.low);
    const t0 = performance.now();
    for (let k = 1; k <= 20; k++) c.update(file, [0, 0, 1 + 0.5 * k], true, [], "low");
    const ms = (performance.now() - t0) / 20;
    if (performance.now() - t0 < REMAKE_MS) expect(c.sky).toBe(first);
    expect(ms).toBeLessThan(10);
    // The eye stops: the next frame remakes the picture for where it is.
    c.update(file, [0, 0, 11], true, [], "low");
    expect(c.sky).not.toBe(first);
    expect(c.sky!.dist[0]).toBeCloseTo(Math.hypot(file.pos[0]!, file.pos[1]!, file.pos[2]! - 11), 4);
    // A tap asks for it fresh, whatever the last frame did.
    c.update(file, [0, 0, 30], true, [], "low");
    expect(c.freshSky()!.dist[0]).toBeCloseTo(Math.hypot(file.pos[0]!, file.pos[1]!, file.pos[2]! - 30), 4);
  });
  it("the Milky Way: the same, and its count of particles shown is kept", () => {
    const g = new GalaxyLayer();
    const ctx = (z: number) => ({ eye: [-8000, 0, z] as const, limitMag: 6.5, tier: "low" as const, deepYears: 0, allowed: true });
    g.update(ctx(20000));
    const shown = g.shown;
    expect(shown).toBeGreaterThan(5000);
    const t0 = performance.now();
    for (let k = 1; k <= 20; k++) g.update(ctx(20000 + 50 * k));
    expect((performance.now() - t0) / 20).toBeLessThan(5);
    g.update(ctx(21000));
    expect(g.shown).toBeGreaterThan(5000);
  });
});
