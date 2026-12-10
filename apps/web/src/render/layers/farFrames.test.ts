/**
 * CI finding on PR 12 (U4): climbing out among the galaxies, each frame remade every galaxy's and every
 * Milky Way particle's direction and brightness on the CPU (about 30 ms here, 100 ms frames on GitHub). Now the GPU
 * does that from the eye (a uniform), and the CPU's picture (picking, the tier's cut, the counts) is remade at once
 * when the eye rests and at most every REMAKE_MS while it moves.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { decodeGalaxies } from "@khu/catalog";
import { CosmicLayer, REMAKE_FRAMES, REMAKE_MS } from "./CosmicLayer.ts";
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
  // GitHub's phone run (PR 12 at 214ac62): frames slower than REMAKE_MS made every frame a remake, and the remake
  // made the frames slower. While the eye moves the picture also waits REMAKE_FRAMES frames.
  it("on a slow machine (300 ms frames) the CPU's picture is still remade only every REMAKE_FRAMES frames while the eye moves", () => {
    expect(REMAKE_FRAMES).toBe(8);
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    try {
      const c = new CosmicLayer();
      c.update(file, [0, 0, 1], true, [], "low");
      let skies = 0;
      let last = c.sky;
      for (let k = 1; k <= 24; k++) {
        now += 300;
        c.update(file, [0, 0, 1 + 0.5 * k], true, [], "low");
        if (c.sky !== last) skies++;
        last = c.sky;
      }
      expect(skies).toBeLessThanOrEqual(24 / REMAKE_FRAMES);
      const g = new GalaxyLayer();
      const remake = vi.spyOn(g as unknown as { remake: () => void }, "remake");
      const ctx = (z: number) => ({ eye: [-8000, 0, z] as const, limitMag: 6.5, tier: "low" as const, deepYears: 0, allowed: true });
      g.update(ctx(20000));
      remake.mockClear();
      for (let k = 1; k <= 24; k++) {
        now += 300;
        g.update(ctx(20000 + 50 * k));
      }
      expect(remake.mock.calls.length).toBeLessThanOrEqual(24 / REMAKE_FRAMES);
    } finally {
      clock.mockRestore();
    }
  });
});
