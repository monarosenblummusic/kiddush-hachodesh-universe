/**
 * V3 (docs/V3-DESIGN.md D1): Saturn's rings as one radial profile, and their shadow on the globe. Both are added on
 * top of the body shader (materials/body.ts), whose direct-light line they extend; the formulas are render/rings.ts's
 * (ringCover, ringLit, ringUnlit, ringShadow), which the tests check.
 */
import { Color, DataTexture, LinearFilter, NoColorSpace, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector3, type MeshStandardMaterial, type Texture } from "three";
import { RING_OLD_B_LUM, RING_PARTICLE_ALBEDO, RING_PROFILE_IN_KM, RING_STRIP_B_LUM, RING_PROFILE_OUT_KM, RING_TAU_MAX, SATURN_RINGS } from "../rings.ts";

/** The line of the body shader that the rings change (materials/body.ts writes it; a change there fails here). */
export const BODY_DIRECT = "reflectedLight.directDiffuse = khuE * khuSeen * khuF * RECIPROCAL_PI * khuCap(diffuseColor.rgb, khuClamp);";

const PROFILE_GLSL = /* glsl */ `
uniform sampler2D khuTau;
uniform float khuRingIn;
uniform float khuRingOut;
float khuTauAt(float rKm) {
  float s = (rKm - khuRingIn) / (khuRingOut - khuRingIn);
  if (s < 0.0 || s > 1.0) return 0.0;
  float v = texture2D(khuTau, vec2(s, 0.5)).r;
  return ${RING_TAU_MAX.toFixed(1)} * v * v;
}
// The globe's shadow reads the profile at its finest level: its coordinate is computed, so the implicit level would
// pick coarse mipmaps near the band's edges and lighten the shadow there (V3A-AUDIT N4).
float khuTauAtFine(float rKm) {
  float s = (rKm - khuRingIn) / (khuRingOut - khuRingIn);
  if (s < 0.0 || s > 1.0) return 0.0;
  float v = textureLod(khuTau, vec2(s, 0.5), 0.0).r;
  return ${RING_TAU_MAX.toFixed(1)} * v * v;
}
`;

export type RingProfile = { tau: Texture; colour: Texture };

/**
 * Before the profile's files arrive, a stand-in from render/rings.ts SATURN_RINGS (three rings of one colour and
 * transparency each, the Cassini Division clear), its colour scaled to the profile's B ring luminance so the rings do
 * not change brightness when the files arrive (V3A-AUDIT S3).
 */
export function standInProfile(n = 512): RingProfile {
  const tau = new Uint8Array(n * 4);
  const col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = RING_PROFILE_IN_KM + ((i + 0.5) / n) * (RING_PROFILE_OUT_KM - RING_PROFILE_IN_KM);
    const ring = SATURN_RINGS.find((g) => r >= g.innerKm && r < g.outerKm);
    const t = ring ? -Math.log(1 - ring.opacity) : 0;
    tau[i * 4] = Math.round(255 * Math.sqrt(Math.min(t, RING_TAU_MAX) / RING_TAU_MAX));
    const c = new Color(ring?.colour ?? "#c4b597").multiplyScalar(RING_STRIP_B_LUM / RING_OLD_B_LUM);
    // Back to sRGB bytes: the texture is read as sRGB like the profile's own colour file.
    const s = c.clone().convertLinearToSRGB();
    col.set([Math.round(s.r * 255), Math.round(s.g * 255), Math.round(s.b * 255), 255], i * 4);
  }
  const make = (data: Uint8Array, srgb: boolean) => {
    const t = new DataTexture(data, n, 1, RGBAFormat, UnsignedByteType);
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    t.magFilter = LinearFilter;
    t.minFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  return { tau: make(tau, false), colour: make(col, true) };
}

export type RingFaceUniforms = {
  khuTau: { value: Texture };
  khuRingCol: { value: Texture };
  /** The profile's edges in the ring mesh's own units (Saturn radii). */
  khuRingIn: { value: number };
  khuRingOut: { value: number };
  /** The placement's opacity (the rings fade with Saturn). */
  khuRingFade: { value: number };
  /** The colour's scale to reflectance. */
  khuRingGain: { value: number };
};

/** The ring's face: colour and τ from the profile, its cover by the eye's angle, lit and unlit faces. */
export function withRingFace(mat: MeshStandardMaterial, profile: RingProfile, inR: number, outR: number, gain: number): RingFaceUniforms {
  const u: RingFaceUniforms = {
    khuTau: { value: profile.tau },
    khuRingCol: { value: profile.colour },
    khuRingIn: { value: inR },
    khuRingOut: { value: outR },
    khuRingFade: { value: 1 },
    khuRingGain: { value: gain },
  };
  const before = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vKhuRingR;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vKhuRingR = length(position.xy);");
    const face = `{
    float khuTauHere = khuTauAt(vKhuRingR);
    diffuseColor.rgb = texture2D(khuRingCol, vec2(clamp((vKhuRingR - khuRingIn) / (khuRingOut - khuRingIn), 0.0, 1.0), 0.5)).rgb * khuRingGain;
    vec3 khuS = normalize((viewMatrix * vec4(khuSunDir, 0.0)).xyz);
    float khuNS = dot(normal, khuS);
    float khuMu = max(abs(dot(normal, geometryViewDir)), 1e-3);
    float khuMu0 = max(abs(khuNS), 1e-4);
    float khuCover = 1.0 - exp(-khuTauHere / khuMu);
    float khuL;
    if (khuNS > 0.0) khuL = 2.0 * khuMu0 / (khuMu0 + khuMu) * (1.0 - exp(-khuTauHere * (1.0 / khuMu0 + 1.0 / khuMu)));
    else if (abs(khuMu0 - khuMu) < 1e-4) khuL = 2.0 * (khuTauHere / khuMu) * exp(-khuTauHere / khuMu);
    else khuL = 2.0 * khuMu0 / (khuMu0 - khuMu) * (exp(-khuTauHere / khuMu0) - exp(-khuTauHere / khuMu));
    // Light scattered more than once diffuses through to the unlit face (render/rings.ts ringDiffuse).
    if (khuNS <= 0.0) {
      float khuW = ${RING_PARTICLE_ALBEDO.toFixed(3)};
      float khuK = 2.0 * sqrt(1.0 - khuW);
      float khuH = 0.5 * khuTauHere;
      khuL += 4.0 * khuMu0 * (1.0 - exp(-khuTauHere / khuMu0)) * max(0.0, 2.0 * khuK / ((khuK + 2.0 - khuW) * exp(khuK * khuH) + (khuK - 2.0 + khuW) * exp(-khuK * khuH)) - exp(-khuTauHere));
    }
    // What is written is blended by its cover, so the light per unit cover is the layer's light over the cover.
    reflectedLight.directDiffuse = khuE * khuSeen * khuL * RECIPROCAL_PI * khuCap(diffuseColor.rgb, khuClamp) / max(khuCover, 1e-4);
    diffuseColor.a = khuCover * khuRingFade;
  }`;
    if (!shader.fragmentShader.includes(BODY_DIRECT)) throw new Error("rings: the body shader's direct line moved");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vKhuRingR;\nuniform sampler2D khuRingCol;\nuniform float khuRingFade;\nuniform float khuRingGain;\n${PROFILE_GLSL}`)
      .replace(BODY_DIRECT, face);
  };
  mat.customProgramCacheKey = () => `${key()}-ringface`;
  mat.needsUpdate = true;
  return u;
}

export type RingShadowUniforms = {
  khuTau: { value: Texture };
  khuRingIn: { value: number };
  khuRingOut: { value: number };
  /** The rings' plane normal, layer axes. */
  khuRingN: { value: Vector3 };
};

/** The rings' shadow on the globe: sunlight through the ring where the line to the Sun crosses the ring plane. */
export function withRingShadow(mat: MeshStandardMaterial, profile: RingProfile): RingShadowUniforms {
  const u: RingShadowUniforms = {
    khuTau: { value: profile.tau },
    khuRingIn: { value: RING_PROFILE_IN_KM },
    khuRingOut: { value: RING_PROFILE_OUT_KM },
    khuRingN: { value: new Vector3(0, 0, 1) },
  };
  const before = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, u);
    const fn = `
uniform vec3 khuRingN;
${PROFILE_GLSL}
// p: the point relative to Saturn's centre, km, layer axes; s: towards the Sun.
float khuRingPass(vec3 p, vec3 s) {
  float sn = dot(s, khuRingN);
  if (abs(sn) < 1e-5) return 1.0;
  float t = -dot(p, khuRingN) / sn;
  if (t <= 0.0) return 1.0;
  return exp(-khuTauAtFine(length(p + t * s)) / abs(sn));
}
`;
    if (!shader.fragmentShader.includes(BODY_DIRECT)) throw new Error("rings: the body shader's direct line moved");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${fn}`)
      .replace(BODY_DIRECT, BODY_DIRECT.replace("khuE * khuSeen *", "khuE * khuSeen * khuRingPass((vKhuWorld - khuCentre) / khuDrawScale, normalize(khuSunDir)) *"));
  };
  mat.customProgramCacheKey = () => `${key()}-ringshadow`;
  mat.needsUpdate = true;
  return u;
}
