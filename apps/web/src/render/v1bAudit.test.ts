/** V1B-AUDIT (docs/audits/V1B-AUDIT.md): the fix pass's rules, each failing on PR 25's first head. */
import { describe, expect, it } from "vitest";
import { MeshStandardMaterial, ShaderLib, Vector3 } from "three";
import { withBody } from "./materials/body.ts";
import { E_MAX, KEY, LIT_SHARE_FULL, WHITE, highlightFloor, type LitDisc } from "./exposure.ts";
import { MAP_HEADROOM, albedoLumaTint, albedoTint, lawK, lawOf, mapLuminance, reflectanceScale, sunLuxAt } from "../world/bodyLight.ts";
import { eclipseState } from "./shade.ts";
import { readFileSync } from "node:fs";

const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const surfaces = JSON.parse(readFileSync(new URL("../../public/data/surfaces.json", import.meta.url), "utf8")) as { maps: Record<string, { mean: number[]; p99?: number }> };

describe("B2: a map's bright end stays under white, and a clamp keeps the hue", () => {
  it("every colour map in surfaces.json carries its 99th-percentile luminance, above its mean and at most 1", () => {
    for (const [name, m] of Object.entries(surfaces.maps)) {
      expect(m.p99, name).toBeGreaterThan(lum(m.mean));
      expect(m.p99, name).toBeLessThanOrEqual(1);
    }
  });
  it("Jupiter's gain stops where its brightest 1 % reach MAP_HEADROOM; its disc then carries less than its albedo", () => {
    const j = surfaces.maps.jupiter!;
    const A = reflectanceScale("Jupiter");
    const k = albedoTint(j.mean, A, j.p99)[0];
    expect(k * j.p99!).toBeCloseTo(MAP_HEADROOM, 6);
    expect(mapLuminance(j.mean, A, j.p99)).toBeLessThan(A);
    // Without p99 the old rule: the mean at A.
    expect(albedoTint(j.mean, A)[0] * lum(j.mean)).toBeCloseTo(A, 6);
  });
  it("Neptune's one-hue tint puts no channel past MAP_HEADROOM at its 99th percentile", () => {
    const n = surfaces.maps.neptune!;
    const target = [0.33, 0.58, 0.72];
    const t = albedoLumaTint(n.mean, target, reflectanceScale("Neptune"), n.p99);
    expect(Math.max(...t) * n.p99!).toBeLessThanOrEqual(MAP_HEADROOM + 1e-9);
  });
  it("the shader scales a colour past the clamp down whole, not channel by channel", () => {
    const m = new MeshStandardMaterial();
    withBody(m);
    const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as never;
    m.onBeforeCompile(shader, {} as never);
    const f = (shader as { fragmentShader: string }).fragmentShader;
    expect(f).toContain("khuCap(diffuseColor.rgb, khuClamp)");
    expect(f).not.toContain("min(diffuseColor.rgb, vec3(khuClamp))");
  });
});

describe("S3a: a disc's sunlit part counts by what of it is lit and in view", () => {
  const disc = (litInView?: number): LitDisc => ({ id: "Moon", sizePx: 600, inView: 1, sunWhite: 1000, litShare: 0.01, ...(litInView === undefined ? {} : { litInView }) });
  it("a large disc with only a dark face in view sets no floor from sunlight; with 2 % lit in view it counts in full", () => {
    expect(highlightFloor([disc(0)])).toBe(0);
    expect(highlightFloor([disc(LIT_SHARE_FULL)])).toBeCloseTo((KEY / WHITE) * 1000, 6);
    expect(highlightFloor([disc(LIT_SHARE_FULL / 2)])).toBeCloseTo((KEY / WHITE) * 500, 6);
    // Unknown (a small disc): the pixel rule alone, as before.
    expect(highlightFloor([disc()])).toBeCloseTo((KEY / WHITE) * 1000, 6);
  });
  it("then the earthshine sets the floor of a dark new Moon", () => {
    expect(highlightFloor([{ ...disc(0), shineWhite: 0.05 }])).toBeCloseTo((KEY / WHITE) * 0.05, 9);
  });
});

describe("S3b: planetshine on the worlds' exposure is exposure × lux, not capped sunlight × lux ÷ sunlight", () => {
  it("at a high exposure the Moon's earthshine passes what capped sunlight allowed", () => {
    const jd = 2461088.0;
    const exposure = 10;
    const s = eclipseState("Moon", jd, new Vector3(), 1, E_MAX, exposure);
    const old = eclipseState("Moon", jd, new Vector3(), 1, E_MAX);
    expect(s?.shine).toBeDefined();
    expect(s!.shine!).toBeGreaterThan(old!.shine! * 5);
    expect(s!.shine!).toBeLessThanOrEqual(E_MAX);
    // exposure × lux: about 10⁻⁴ of exposure × sunlight at new Moon.
    expect(s!.shine! / (exposure * sunLuxAt(1))).toBeGreaterThan(1e-5);
  });
});

describe("S6: Minnaert's k rises to Lambert with phase", () => {
  it("Mars at 0.7 by full phase, 1 by 90°; the Moon and Lambert bodies unchanged", () => {
    const mars = lawOf("Mars");
    expect(lawK(mars, 0)).toBeCloseTo(0.7, 9);
    expect(lawK(mars, 45)).toBeCloseTo(0.85, 9);
    expect(lawK(mars, 120)).toBe(1);
    expect(lawK(lawOf("Moon"), 120)).toBe(lawOf("Moon").k);
    expect(lawK(lawOf("Jupiter"), 60)).toBe(1);
  });
});

describe("S5: a ring's face turned from the Sun is dim, not black", () => {
  it("the ring flag is a uniform, 0 for a world, and the shader lights the back face by it", () => {
    const m = new MeshStandardMaterial();
    const u = withBody(m);
    expect(u.khuRing.value).toBe(0);
    const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as never;
    m.onBeforeCompile(shader, {} as never);
    expect((shader as { fragmentShader: string }).fragmentShader).toContain("abs(khuNS) * (khuNS > 0.0 ? 1.0 : khuRing)");
  });
});
