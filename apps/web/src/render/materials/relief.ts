/**
 * V3 D3 (docs/V3-DESIGN.md): relief at true scale on a body shader (materials/body.ts). The height map's slopes tilt
 * the surface's normal for the Sun's angle μ0 only; the view angle keeps the smooth sphere, so the limb stays round and
 * the reflectance laws are unchanged on flat ground. On mid and high, a march of MARCH_STEPS samples toward the Sun
 * decides how much of the Sun's disc a point sees: the ray rises at the Sun's height over the horizon, and the sphere
 * falls away beneath it, so near the terminator a rim of 2 km throws a shadow over 100 km. Drawn only with the colour
 * map (its coordinates), and at the strength `khuReliefOn` (render/relief.ts reliefStrength).
 */
import { Vector3, type MeshStandardMaterial, type Texture } from "three";
import { BODY_MU0 } from "./body.ts";
import { MARCH_STEPS } from "../relief.ts";

export type ReliefUniforms = {
  khuRelief: { value: Texture | null };
  /** 0 off; up to 1 as the disc grows (reliefStrength). */
  khuReliefOn: { value: number };
  /** 1 to march for shadows (mid and high tiers), 0 for the slopes alone. */
  khuReliefMarch: { value: number };
  /** The body's north pole, layer axes (the map's north: the sphere's +Y turned by the mesh). */
  khuReliefPole: { value: Vector3 };
  /** The highest height ÷ radius in the map: past it a ray toward the Sun is clear. */
  khuReliefMax: { value: number };
  /** The Sun's angular radius seen from the body, radians: the width of a shadow's edge. */
  khuSunRadius: { value: number };
};

const RELIEF_GLSL = /* glsl */ `
uniform sampler2D khuRelief;
uniform float khuReliefOn;
uniform float khuReliefMarch;
uniform vec3 khuReliefPole;
uniform float khuReliefMax;
uniform float khuSunRadius;
// The share of the Sun's disc seen from the point at map coordinates uv (t grows southward), height h0 (÷ radius),
// with the Sun at S and east, north and up E, N, U (view axes).
float khuReliefShadow(vec2 uv, float h0, vec3 S, vec3 E, vec3 N, vec3 U) {
  float sE = dot(S, E);
  float sN = dot(S, N);
  float hor = length(vec2(sE, sN));
  if (hor < 1e-5) return 1.0;
  vec2 dir = vec2(sE, sN) / hor;
  float tanA = dot(S, U) / hor;
  // Where the ray, rising at tanA over a sphere that falls away as d²/2, clears the highest ground.
  float L = min(-tanA + sqrt(tanA * tanA + 2.0 * max(khuReliefMax - h0, 0.0)), 0.25);
  // A shadow shorter than a texel is not drawn: the slopes already darken that ground, and over less than a texel the
  // half-float heights' rounding would read as shadow (a high Sun speckled the whole disc).
  float texel = 2.0 * PI / float(textureSize(khuRelief, 0).x);
  if (L <= texel) return 1.0;
  float cl = max(cos((0.5 - uv.y) * PI), 0.05);
  float vis = 1.0;
  for (int i = 1; i <= ${MARCH_STEPS}; i++) {
    float f = float(i) / ${MARCH_STEPS}.0;
    float d = texel + (L - texel) * f * f;
    vec2 off = vec2(d * dir.x / (cl * 2.0 * PI), -d * dir.y / PI);
    // Coarser levels where the steps are long, so a far step reads the ground's mean rather than one texel; the point's
    // own height is read at the same level, so a hollow is not shadowed by the mean of its own surroundings.
    float lod = max(log2((L - texel) * 2.0 * f / ${MARCH_STEPS}.0 / texel), 0.0);
    float hT = textureLod(khuRelief, uv + off, lod).z;
    float ray = textureLod(khuRelief, uv, lod).z + d * tanA + 0.5 * d * d;
    vis = min(vis, clamp(0.5 + (ray - hT) / (2.0 * khuSunRadius * d), 0.0, 1.0));
  }
  return vis;
}
`;

const RELIEF_MU0 = /* glsl */ `
#ifdef USE_MAP
    if (khuReliefOn > 0.0) {
      vec3 khuPv = normalize((viewMatrix * vec4(khuReliefPole, 0.0)).xyz);
      vec3 khuRE = cross(khuPv, normal);
      float khuLe = length(khuRE);
      if (khuLe > 1e-4) {
        khuRE /= khuLe;
        vec3 khuRN = cross(normal, khuRE);
        vec4 khuRel = texture2D(khuRelief, vMapUv);
        vec3 khuNR = normalize(normal - khuReliefOn * (khuRel.x * khuRE + khuRel.y * khuRN));
        float khuM = max(dot(khuNR, khuS), 0.0);
        if (khuReliefMarch > 0.0 && khuM > 0.0) khuM *= khuReliefShadow(vMapUv, khuRel.z, khuS, khuRE, khuRN, normal);
        khuMu0 = mix(khuMu0, khuM, khuReliefOn);
      }
    }
#endif`;

/** Adds relief to a body material made by withBody. Without a height texture or with khuReliefOn 0, nothing changes. */
export function withRelief(mat: MeshStandardMaterial): ReliefUniforms {
  const u: ReliefUniforms = {
    khuRelief: { value: null },
    khuReliefOn: { value: 0 },
    khuReliefMarch: { value: 0 },
    khuReliefPole: { value: new Vector3(0, 1, 0) },
    khuReliefMax: { value: 0 },
    khuSunRadius: { value: 0.00465 },
  };
  const before = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${RELIEF_GLSL}`).replace(BODY_MU0, `${BODY_MU0}${RELIEF_MU0}`);
  };
  mat.customProgramCacheKey = () => `${key()}-relief`;
  mat.needsUpdate = true;
  return u;
}
