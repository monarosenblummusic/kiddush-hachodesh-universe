/**
 * GitHub's phone run (PR 12 at dc7772c): the Galaxy and cosmic layers sized their points for min(devicePixelRatio, 2)
 * while the canvas is drawn at the tier's cap (low 1.25), so on a phone every galaxy and particle was drawn up to
 * 1.6 times too wide, 2.6 times the area, and the far frames were slow going down. They now take the renderer's ratio.
 */
import { describe, expect, it } from "vitest";
import { ShaderMaterial, type Object3D } from "three";
import { decodeGalaxies } from "@khu/catalog";
import { readFileSync } from "node:fs";
import { CosmicLayer } from "./CosmicLayer.ts";
import { GalaxyLayer } from "./GalaxyLayer.ts";
import { sunInGalaxyAt } from "../../world/milkyWay.ts";

const buf = readFileSync(new URL("../../../public/data/galaxies/galaxies.bin", import.meta.url));
const file = decodeGalaxies(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const ratios = (root: Object3D) => {
  const out: number[] = [];
  root.traverse((o) => {
    const m = (o as { material?: unknown }).material;
    if (m instanceof ShaderMaterial && m.uniforms.uPixelRatio) out.push(m.uniforms.uPixelRatio.value as number);
  });
  return out;
};

describe("the far layers' points are sized for the canvas's own pixel ratio", () => {
  it("the galaxies and the Milky Way take the ratio they are given", () => {
    const c = new CosmicLayer();
    c.update(file, [0, 0, 1], true, [], "low");
    c.setPixelRatio(1.25);
    const g = new GalaxyLayer();
    const h = sunInGalaxyAt(0);
    g.update({ eye: [h[0], h[1], h[2]], limitMag: 6.5, tier: "low", deepYears: 0, allowed: true });
    g.setPixelRatio(1.25);
    const all = [...ratios(c.scene), ...ratios(g.scene)];
    expect(all.length).toBeGreaterThanOrEqual(2);
    for (const r of all) expect(r).toBe(1.25);
  });
});

describe("the stars' points are sized for the canvas's own pixel ratio too (ladderFar on GitHub's phone run, 17 Dec 2026)", () => {
  it("a star field built before or after the ratio is given draws at that ratio", async () => {
    const { StarsLayer } = await import("./StarsLayer.ts");
    const s = new StarsLayer(() => {});
    const build = (n: number) => (s as unknown as { build(n: number): unknown }).build(n);
    build(16);
    s.setPixelRatio(1.25);
    const all = () => ratios(s.scene);
    expect(all().length).toBeGreaterThanOrEqual(1);
    for (const r of all()) expect(r).toBe(1.25);
    build(4096);
    for (const r of all()) expect(r).toBe(1.25);
  });
});
