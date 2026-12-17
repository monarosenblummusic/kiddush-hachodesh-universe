import { describe, expect, it } from "vitest";
import { dot, length, normalize, sub } from "@khu/frames";
import { solarPosition } from "@khu/ephemeris";
import { SATURN_RINGS, saturnRingNormal } from "./rings.ts";

describe("Saturn's rings (ARCHITECTURE 5.7)", () => {
  it("radii in order, the Cassini Division open between B and A", () => {
    for (let i = 1; i < SATURN_RINGS.length; i++) expect(SATURN_RINGS[i]!.innerKm).toBeGreaterThanOrEqual(SATURN_RINGS[i - 1]!.outerKm);
    expect(SATURN_RINGS[2]!.innerKm - SATURN_RINGS[1]!.outerKm).toBeCloseTo(4590, -1);
  });
  it("the ring plane is Saturn's equator: tilted about 28° to the ecliptic", () => {
    const n = saturnRingNormal();
    expect(length(n)).toBeCloseTo(1, 12);
    expect((Math.acos(n.z) * 180) / Math.PI).toBeCloseTo(28.05, 0);
  });
  it("seen edge-on from the Earth at the ring-plane crossing of 23 March 2025, open in 2017", () => {
    const tilt = (jd: number) => {
      const view = normalize(sub(solarPosition("Earth", jd), solarPosition("Saturn", jd)));
      return (Math.asin(dot(view, saturnRingNormal())) * 180) / Math.PI;
    };
    expect(Math.abs(tilt(2460757.5))).toBeLessThan(0.5);
    expect(Math.abs(tilt(2457930.5))).toBeGreaterThan(25); // June 2017, the widest opening
  });
});

describe("the honesty tag uses the same ring reach", () => {
  it("hud.ts RING_REACH_SATURN = the A ring's outer edge in Saturn radii", async () => {
    const { RING_REACH_SATURN } = await import("../world/hud.ts");
    const { BODY_TABLE } = await import("@khu/ephemeris");
    const { RING_REACH } = await import("./rings.ts");
    expect(RING_REACH_SATURN).toBeCloseTo(RING_REACH(BODY_TABLE.Saturn.radiusKm), 12);
  });
});

describe("V3 D1: the rings as a layer of particles (docs/V3-DESIGN.md)", () => {
  it("hide what is behind them by 1 − e^(−τ/μ): a veil from above, opaque edge-on", async () => {
    const { ringCover } = await import("./rings.ts");
    expect(ringCover(0.1, 1)).toBeCloseTo(1 - Math.exp(-0.1), 12);
    expect(ringCover(0.1, 0.01)).toBeGreaterThan(0.99);
    expect(ringCover(0, 0.5)).toBe(0);
  });
  it("an opaque ring's lit face is lit like the worlds' surface law (2μ₀/(μ₀+μ)); a thin one reflects less", async () => {
    const { ringLit } = await import("./rings.ts");
    expect(ringLit(50, 0.4, 0.4)).toBeCloseTo(1, 9);
    expect(ringLit(50, 0.2, 0.6)).toBeCloseTo(0.5, 9);
    expect(ringLit(0.1, 0.4, 0.4)).toBeLessThan(0.45);
  });
  it("the unlit face glows most for a ring of middling depth and is dark both when clear and when opaque", async () => {
    const { ringUnlit } = await import("./rings.ts");
    const at = (t: number) => ringUnlit(t, 0.44, 0.44);
    expect(at(0.44)).toBeGreaterThan(at(0.05));
    expect(at(0.44)).toBeGreaterThan(at(5));
    expect(at(5)).toBeLessThan(0.01);
    // Continuous where μ₀ meets μ.
    expect(Math.abs(ringUnlit(0.6, 0.44, 0.44) - ringUnlit(0.6, 0.4401, 0.44))).toBeLessThan(1e-3);
    expect(ringUnlit(0.6, 0.3, 0.5)).toBeCloseTo(ringUnlit(0.6, 0.3, 0.5), 12);
  });
  it("cast a shadow that passes e^(−τ/μ₀) of the sunlight", async () => {
    const { ringShadow } = await import("./rings.ts");
    expect(ringShadow(2.5, 0.44)).toBeLessThan(0.005);
    expect(ringShadow(0.1, 0.44)).toBeCloseTo(Math.exp(-0.1 / 0.44), 12);
  });
  it("the shader extends the body shader's direct line, which must still be there", async () => {
    const { BODY_DIRECT, withRingFace, withRingShadow, standInProfile } = await import("./materials/rings.ts");
    const { withBody } = await import("./materials/body.ts");
    const { MeshStandardMaterial, ShaderChunk } = await import("three");
    const compile = (mat: InstanceType<typeof MeshStandardMaterial>) => {
      const shader = { uniforms: {}, vertexShader: ShaderChunk.meshphysical_vert, fragmentShader: ShaderChunk.meshphysical_frag } as never;
      mat.onBeforeCompile(shader, null as never);
      return (shader as { fragmentShader: string; vertexShader: string });
    };
    const ring = new MeshStandardMaterial();
    withBody(ring);
    withRingFace(ring, standInProfile(), 1.2, 2.3, 1);
    const f = compile(ring);
    expect(f.fragmentShader).not.toContain(BODY_DIRECT);
    expect(f.fragmentShader).toContain("diffuseColor.a = khuCover * khuRingFade");
    expect(f.vertexShader).toContain("vKhuRingR = length(position.xy)");
    const globe = new MeshStandardMaterial();
    withBody(globe);
    withRingShadow(globe, standInProfile());
    expect(compile(globe).fragmentShader).toContain("khuRingPass((vKhuWorld - khuCentre) / khuDrawScale");
  });
  it("before the profile arrives, the stand-in draws the three rings as before V3, the Cassini Division clear", async () => {
    const { standInProfile } = await import("./materials/rings.ts");
    const { RING_PROFILE_IN_KM, RING_PROFILE_OUT_KM, ringTauDecode } = await import("./rings.ts");
    const p = standInProfile(512);
    const data = (p.tau as unknown as { image: { data: Uint8Array } }).image.data;
    const tauAt = (km: number) => ringTauDecode(data[Math.floor(((km - RING_PROFILE_IN_KM) / (RING_PROFILE_OUT_KM - RING_PROFILE_IN_KM)) * 512) * 4]! / 255);
    expect(tauAt(120_000)).toBe(0);
    expect(1 - Math.exp(-tauAt(105_000))).toBeCloseTo(0.85, 1);
    expect(1 - Math.exp(-tauAt(80_000))).toBeCloseTo(0.25, 1);
  });
});

describe("V3 D1: light scattered more than once reaches the unlit face (a Model)", () => {
  it("the two-stream slab conserves light when nothing is absorbed, and absorbs with ϖ < 1", async () => {
    const { twoStreamT } = await import("./rings.ts");
    expect(twoStreamT(0, 0.5)).toBeCloseTo(1, 12);
    expect(twoStreamT(2, 1)).toBeCloseTo(1 / 3, 12);
    expect(twoStreamT(2, 0.999999)).toBeCloseTo(1 / 3, 3);
    expect(twoStreamT(2, 0.5)).toBeLessThan(twoStreamT(2, 0.9));
  });
  it("adds almost nothing to a thin ring (single scattering already counts it) and keeps a thick ring's unlit face dim, not black", async () => {
    const { ringDiffuse, ringUnlit, ringLit } = await import("./rings.ts");
    expect(ringDiffuse(0.1, 0.06)).toBeLessThan(0.05 * ringUnlit(0.1, 0.06, 0.3));
    const unlitB = ringUnlit(2.5, 0.06, 0.3) + ringDiffuse(2.5, 0.06);
    expect(unlitB).toBeGreaterThan(0.05 * ringLit(2.5, 0.06, 0.3));
    expect(unlitB).toBeLessThan(0.5 * ringLit(2.5, 0.06, 0.3));
  });
  it("V3A-AUDIT B1: it carries the Sun's slant μ₀, so with the Sun in the ring plane neither face glows and the unlit face never outshines the lit one", async () => {
    const { ringDiffuse, ringUnlit, ringLit } = await import("./rings.ts");
    // Bounded per unit μ₀ as μ₀ → 0.
    for (const tau of [0.1, 0.6, 2.5, 5]) for (const m0 of [0.02, 0.005, 0.001, 0.0002]) expect(ringDiffuse(tau, m0) / m0).toBeLessThan(4);
    for (const tau of [1, 2.5, 5])
      for (const m0 of [0.02, 0.01, 0.003, 0.001])
        for (const mu of [0.1, 0.3, 0.8]) expect(ringUnlit(tau, m0, mu) + ringDiffuse(tau, m0)).toBeLessThanOrEqual(ringLit(tau, m0, mu));
  });
});
