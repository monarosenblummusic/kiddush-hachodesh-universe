/**
 * The body shader's eclipse factor and planetshine (ARCHITECTURE 5.7), added to three's standard material.
 * Per pixel: the share of the Sun's disc seen past up to four occulters, by the formula of `sky.discOverlap`
 * (SPEC-SKY 9.1), multiplying direct sunlight; and the light of a moon's planet on its night side (Model).
 * world/shadows.ts `sunVisible` is the same formula on the CPU, checked against the catalogue's eclipses.
 */
import { Vector3, Vector4, type MeshStandardMaterial } from "three";
import { MAX_OCCULTERS } from "../../world/shadows.ts";

export type EclipseUniforms = {
  khuSun: { value: Vector3 };
  khuSunR: { value: number };
  khuOcc: { value: Vector4[] };
  khuOccN: { value: number };
  khuCentre: { value: Vector3 };
  khuDrawScale: { value: number };
  khuShineDir: { value: Vector3 };
  khuShine: { value: number };
};

export const ECLIPSE_GLSL = /* glsl */ `
uniform vec3 khuSun;
uniform float khuSunR;
uniform vec4 khuOcc[${MAX_OCCULTERS}];
uniform int khuOccN;
uniform vec3 khuCentre;
uniform float khuDrawScale;
uniform vec3 khuShineDir;
uniform float khuShine;
varying vec3 vKhuWorld;
// sky.discOverlap: the share of a source disc (angular radius s) hidden by an occulter (o) at separation d.
float khuObscuration(float s, float o, float d) {
  if (d >= s + o) return 0.0;
  if (d <= abs(o - s)) return o >= s ? 1.0 : (o / s) * (o / s);
  float a1 = acos(clamp((d * d + s * s - o * o) / (2.0 * d * s), -1.0, 1.0));
  float a2 = acos(clamp((d * d + o * o - s * s) / (2.0 * d * o), -1.0, 1.0));
  float lens = s * s * (a1 - sin(a1) * cos(a1)) + o * o * (a2 - sin(a2) * cos(a2));
  return lens / (PI * s * s);
}
// world/shadows.ts sunVisible, per pixel; p relative to the body's centre, km.
float khuSunVisible(vec3 p) {
  vec3 ts = khuSun - p;
  float ds = length(ts);
  float thS = asin(min(1.0, khuSunR / ds));
  float seen = 1.0;
  for (int i = 0; i < ${MAX_OCCULTERS}; i++) {
    if (i >= khuOccN) break;
    vec3 to = khuOcc[i].xyz - p;
    float d = length(to);
    float r = khuOcc[i].w;
    if (d <= r || d >= ds || dot(to, ts) <= 0.0) continue;
    float thO = asin(r / d);
    // The angle from the cross product, which keeps its precision for small angles in single floats.
    float sep = atan(length(cross(to, ts)), dot(to, ts));
    seen *= 1.0 - khuObscuration(thS, thO, sep);
  }
  return seen;
}
`;

/** Add the eclipse factor and planetshine to a standard material; returns its uniforms, to be set every frame. */
export function withEclipse(mat: MeshStandardMaterial): EclipseUniforms {
  const u: EclipseUniforms = {
    khuSun: { value: new Vector3(1.5e8, 0, 0) },
    khuSunR: { value: 695700 },
    khuOcc: { value: Array.from({ length: MAX_OCCULTERS }, () => new Vector4()) },
    khuOccN: { value: 0 },
    khuCentre: { value: new Vector3() },
    khuDrawScale: { value: 1 },
    khuShineDir: { value: new Vector3(1, 0, 0) },
    khuShine: { value: 0 },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vKhuWorld;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vKhuWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${ECLIPSE_GLSL}`).replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
  {
    float khuSeen = khuSunVisible((vKhuWorld - khuCentre) / khuDrawScale);
    reflectedLight.directDiffuse *= khuSeen;
    reflectedLight.directSpecular *= khuSeen;
    vec3 khuL = normalize((viewMatrix * vec4(khuShineDir, 0.0)).xyz);
    reflectedLight.indirectDiffuse += khuShine * max(dot(normal, khuL), 0.0) * BRDF_Lambert(diffuseColor.rgb);
  }`,
    );
  };
  mat.customProgramCacheKey = () => "khu-eclipse";
  mat.needsUpdate = true;
  return u;
}

export type EclipseState = {
  /** The Sun and occulters relative to the body's true centre, km; occulter radius in km. */
  sun: { x: number; y: number; z: number };
  sunR: number;
  occulters: readonly { centre: { x: number; y: number; z: number }; radiusKm: number }[];
  /** The mesh's centre in the layer, and layer units per true km (its enlargement included). */
  centre: Vector3;
  drawScale: number;
  /** Planetshine: direction to the planet (layer axes) and its irradiance in the light's units. */
  shineDir?: { x: number; y: number; z: number };
  shine?: number;
};

export function setEclipse(u: EclipseUniforms, s: EclipseState): void {
  u.khuSun.value.set(s.sun.x, s.sun.y, s.sun.z);
  u.khuSunR.value = s.sunR;
  u.khuOccN.value = Math.min(s.occulters.length, MAX_OCCULTERS);
  s.occulters.slice(0, MAX_OCCULTERS).forEach((o, i) => u.khuOcc.value[i]!.set(o.centre.x, o.centre.y, o.centre.z, o.radiusKm));
  u.khuCentre.value.copy(s.centre);
  u.khuDrawScale.value = s.drawScale;
  if (s.shineDir) u.khuShineDir.value.set(s.shineDir.x, s.shineDir.y, s.shineDir.z).normalize();
  u.khuShine.value = s.shine ?? 0;
}
