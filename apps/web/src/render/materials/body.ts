/**
 * The body shader (ARCHITECTURE 5.3, 5.7; docs/V1B-DESIGN.md D5), on top of three's standard material and the eclipse
 * chunk of materials/eclipse.ts, which is not edited. Direct sunlight no longer comes from a light object: each body
 * gets `khuE`, the sunlight at it in display units, and its reflectance law,
 *   f = L·2μ0/(μ0+μ) + (1−L)·μ0^k·μ^(k−1)        (world/bodyLight.ts holds the same law in TypeScript)
 * so the direct part is khuE × f ÷ π × reflectance × the eclipse factor. With L = 0 and k = 1 it is three's Lambert.
 */
import { Vector2, Vector3, type MeshStandardMaterial } from "three";
import { withEclipse, type EclipseUniforms } from "./eclipse.ts";

export type BodyUniforms = EclipseUniforms & {
  /** Sunlight at the body, display units. */
  khuE: { value: number };
  /** Towards the Sun, layer axes (parallel rays: the Sun is far beside any body's size). */
  khuSunDir: { value: Vector3 };
  /** The law's (L, k). */
  khuLaw: { value: Vector2 };
  /** The share of three's specular term kept (the Earth's glint on water; 0 where there is no light object). */
  khuSpec: { value: number };
  /** No surface reflects more than it receives: the reflectance is clamped here (a large value turns it off). */
  khuClamp: { value: number };
  /**
   * A ring's unlit face: 0 for a world; for a ring, the share of sunlight its face turned from the Sun passes on
   * (light through the ring), so the face is dim but drawn (V1B-DESIGN D5, RING_BACK; V1B-AUDIT S5).
   */
  khuRing: { value: number };
};

/** The line that sets μ0 in the direct term: materials/relief.ts adds the relief's μ0 after it. */
export const BODY_MU0 = "float khuMu0 = khuRing > 0.0 ? abs(khuNS) * (khuNS > 0.0 ? 1.0 : khuRing) : max(khuNS, 0.0);";

const BODY_GLSL = /* glsl */ `
uniform float khuE;
uniform vec3 khuSunDir;
uniform vec2 khuLaw;
uniform float khuSpec;
uniform float khuClamp;
uniform float khuRing;
// No channel of a surface reflects more than khuClamp; past it the colour is scaled down whole, so its hue stays
// (a per-channel cut turned Venus grey and Neptune's limb white-cyan, V1B-AUDIT B2).
vec3 khuCap(vec3 c, float cap) {
  float m = max(c.r, max(c.g, c.b));
  return m > cap ? c * (cap / m) : c;
}
float khuLawOf(float mu0, float mu) {
  if (mu0 <= 0.0) return 0.0;
  float m = max(mu, 1e-3);
  return khuLaw.x * 2.0 * mu0 / (mu0 + m + 1e-4) + (1.0 - khuLaw.x) * pow(mu0, khuLaw.y) * pow(m, khuLaw.y - 1.0);
}
`;

/** Make a standard material a body: the eclipse chunk plus the law. Returns the uniforms, set every frame. */
export function withBody(mat: MeshStandardMaterial): BodyUniforms {
  const ecl = withEclipse(mat);
  const u: BodyUniforms = Object.assign(ecl, {
    khuE: { value: 0 },
    khuSunDir: { value: new Vector3(1, 0, 0) },
    khuLaw: { value: new Vector2(0, 1) },
    khuSpec: { value: 1 },
    khuClamp: { value: 1e4 },
    khuRing: { value: 0 },
  });
  const before = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, u);
    const direct = `{
    vec3 khuS = normalize((viewMatrix * vec4(khuSunDir, 0.0)).xyz);
    float khuNS = dot(normal, khuS);
    ${BODY_MU0}
    float khuF = khuLawOf(khuMu0, max(dot(normal, geometryViewDir), 0.0));
    reflectedLight.directDiffuse = khuE * khuSeen * khuF * RECIPROCAL_PI * khuCap(diffuseColor.rgb, khuClamp);
  }`;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${BODY_GLSL}`)
      .replace("reflectedLight.directDiffuse *= khuSeen;", direct)
      .replace("reflectedLight.directSpecular *= khuSeen;", "reflectedLight.directSpecular *= khuSeen * khuSpec;");
  };
  mat.customProgramCacheKey = () => `${key()}-body`;
  mat.needsUpdate = true;
  return u;
}

/** The body shader's lines must be found where they are replaced (a three upgrade that moved them would fail here). */
export const BODY_REPLACES = ["reflectedLight.directDiffuse *= khuSeen;", "reflectedLight.directSpecular *= khuSeen;"] as const;
