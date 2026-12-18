/** V3 D3: relief at true scale: the slopes the shader reads, when it is drawn, and where the shader takes it in. */
import { describe, expect, it } from "vitest";
import { MeshStandardMaterial, ShaderLib } from "three";
import { HEIGHT_MAP, MARCH_STEPS, RELIEF_MIN_PX, heightField, reliefStrength } from "./relief.ts";
import { BODY_MU0, withBody } from "./materials/body.ts";
import { withRelief } from "./materials/relief.ts";

describe("relief (V3 D3)", () => {
  it("reads a plane rising east at 1 in 100 as slope 0.01 east, 0 north, with heights over the radius", () => {
    // 64 × 32 texels; heights rise by 1 m a texel's width at the equator: 1 / (R · 2π/64) a metre.
    const w = 64;
    const h = 32;
    const R = 1000;
    const step = 1;
    const perTexel = (R * 2 * Math.PI) / w / 100;
    const q = new Uint16Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) q[y * w + x] = Math.round(1000 + (x < w - 1 ? x : 0) * perTexel);
    const f = heightField(q, w, h, -500, step, R);
    const at = (x: number, y: number) => f.levels[0]!.data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4);
    const eq = at(20, 15);
    const cosLat = Math.cos(((32 / 2 - 15.5) * Math.PI) / 32);
    expect(eq[0]).toBeCloseTo((0.01 / cosLat) * (Math.round(21 * perTexel) - Math.round(19 * perTexel)) / (2 * perTexel), 3);
    expect(eq[1]).toBeCloseTo(0, 9);
    expect(eq[2]).toBeCloseTo((-500 + Math.round(1000 + 20 * perTexel)) / R, 6);
    // Every mip level down to one texel (a WebGL texture is complete only with all of them), each the mean of the last.
    expect(f.levels.map((l) => `${l.width}x${l.height}`).at(-1)).toBe("1x1");
    expect(f.levels.length).toBe(7);
    const m1 = f.levels[1]!.data;
    expect(m1[2]).toBeCloseTo((at(0, 0)[2]! + at(1, 0)[2]! + at(0, 1)[2]! + at(1, 1)[2]!) / 4, 6);
  });
  it("north slopes point north: ground higher to the north reads a positive north slope", () => {
    const w = 16;
    const h = 8;
    const q = new Uint16Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) q[y * w + x] = 100 * (h - y);
    const f = heightField(q, w, h, 0, 1, 1000);
    expect(f.levels[0]!.data[(4 * w + 3) * 4 + 1]!).toBeGreaterThan(0);
    expect(f.maxH).toBeCloseTo(0.8, 6);
  });
  it("is off on a disc under 60 px across and full from 120 px; the Moon and Mars carry it (not Mercury, V3B-AUDIT S1)", () => {
    expect(reliefStrength(RELIEF_MIN_PX - 0.01)).toBe(0);
    expect(reliefStrength(RELIEF_MIN_PX)).toBe(0);
    expect(reliefStrength(1.5 * RELIEF_MIN_PX)).toBeCloseTo(0.5, 12);
    expect(reliefStrength(2 * RELIEF_MIN_PX)).toBe(1);
    expect(reliefStrength(1e4)).toBe(1);
    expect(RELIEF_MIN_PX * 2).toBe(60);
    expect(Object.keys(HEIGHT_MAP).sort()).toEqual(["Mars", "Moon"]);
    expect(MARCH_STEPS).toBe(12);
  });
  it("tilts only μ0 in the body shader: the view angle keeps the smooth sphere's normal", () => {
    const m = new MeshStandardMaterial();
    withBody(m);
    const u = withRelief(m);
    const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as never;
    m.onBeforeCompile(shader, {} as never);
    const f = (shader as { fragmentShader: string }).fragmentShader;
    const at = f.indexOf(BODY_MU0);
    expect(at).toBeGreaterThan(0);
    const after = f.slice(at);
    expect(after.indexOf("khuMu0 = mix(khuMu0, khuM, khuReliefOn)")).toBeGreaterThan(0);
    // The law still takes the geometry's normal for the view angle.
    expect(after).toContain("khuLawOf(khuMu0, max(dot(normal, geometryViewDir), 0.0))");
    expect(f).toContain("khuReliefShadow(");
    expect(m.customProgramCacheKey()).toBe("khu-eclipse-body-relief");
    expect(u.khuReliefOn.value).toBe(0);
  });
});

describe("dressRelief (V3 D3)", () => {
  it("leaves relief off on a disc under 60 px across, without the colour map, or without the surface context", async () => {
    const { dressRelief } = await import("./relief.ts");
    const { Mesh } = await import("three");
    const m = new MeshStandardMaterial();
    withBody(m);
    const u = withRelief(m);
    const mesh = new Mesh(undefined, m);
    const s = { tier: "mid" as const, invalidate: () => {} };
    u.khuReliefOn.value = 1;
    dressRelief(u, "Moon", mesh, RELIEF_MIN_PX - 1, true, s, 1.5e8);
    expect(u.khuReliefOn.value).toBe(0);
    u.khuReliefOn.value = 1;
    dressRelief(u, "Moon", mesh, 500, false, s, 1.5e8);
    expect(u.khuReliefOn.value).toBe(0);
    u.khuReliefOn.value = 1;
    dressRelief(u, "Moon", mesh, 500, true, undefined, 1.5e8);
    expect(u.khuReliefOn.value).toBe(0);
    // A body without a height map: never.
    u.khuReliefOn.value = 1;
    dressRelief(u, "Venus", mesh, 500, true, s, 1.5e8);
    expect(u.khuReliefOn.value).toBe(0);
  });
});

describe("reliefTexture (V3B-AUDIT re-check R2)", () => {
  it("serves a smaller disc from a larger map already held, without fetching the smaller one", async () => {
    const { readFileSync } = await import("node:fs");
    const { vi } = await import("vitest");
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      const name = url.split("/").pop()!;
      const b = readFileSync(new URL(`../../public/data/relief/${name}`, import.meta.url));
      return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    });
    try {
      const { reliefTexture } = await import("./relief.ts");
      const row = { sizes: [1024, 2048], stepM: 8, baseM: -10000 };
      let woke = 0;
      const wake = () => woke++;
      expect(reliefTexture("moon-height", 2048, row, 1737.4e3, wake)).toBeNull();
      for (let i = 0; i < 200 && woke === 0; i++) await new Promise((r) => setTimeout(r, 20));
      const big = reliefTexture("moon-height", 2048, row, 1737.4e3, wake);
      expect(big).not.toBeNull();
      const n = asked.length;
      const small = reliefTexture("moon-height", 1024, row, 1737.4e3, wake);
      expect(small, "the 2k serves the smaller disc").toBe(big);
      expect(asked.length, "the 1k is not fetched").toBe(n);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
