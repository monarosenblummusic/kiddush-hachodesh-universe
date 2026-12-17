/**
 * V2 (docs/V2-DESIGN.md D3): the low tier's drawn glare round the Sun, where mid and high have bloom. One quad facing
 * the camera, additive, no depth, in the small bodies' pass (drawn before the bodies, so a world in front covers it).
 * Its value `s` px beyond the limb is a²/(a² + s²), a = 4 px, faded out between 0.6R and R (world/points.ts).
 * Not tone-mapped (it is how the picture shows a light too bright for it), but sent through the sRGB step (V3 D5).
 */
import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { GLARE_CORE_PX } from "../../world/points.ts";

export type GlareUniforms = {
  uColour: { value: Color };
  /** Half the quad's size, radians on the sky. */
  uHalf: { value: number };
  /** The disc's radius and the glare's reach, px. */
  uDiscPx: { value: number };
  uReachPx: { value: number };
};

export function glareMesh(): Mesh<PlaneGeometry, ShaderMaterial & { uniforms: GlareUniforms }> {
  const uniforms: GlareUniforms = { uColour: { value: new Color(1, 1, 1) }, uHalf: { value: 0 }, uDiscPx: { value: 0 }, uReachPx: { value: 0 } };
  const mat = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uHalf;
      varying vec2 vXY;
      void main() {
        vXY = position.xy * 2.0;
        vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float d = length(c.xyz);
        c.xy += position.xy * 2.0 * tan(uHalf) * d;
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      uniform float uDiscPx;
      uniform float uReachPx;
      varying vec2 vXY;
      void main() {
        float s = length(vXY) * (uDiscPx + uReachPx) - uDiscPx;
        float a2 = ${GLARE_CORE_PX.toFixed(1)} * ${GLARE_CORE_PX.toFixed(1)};
        float v = s <= 0.0 ? 1.0 : a2 / (a2 + s * s) * (1.0 - smoothstep(0.6 * uReachPx, uReachPx, s));
        gl_FragColor = vec4(uColour * v, 1.0);
        // V3 D5 (V2-9): through the output's sRGB step, as every other light in the picture.
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  }) as ShaderMaterial & { uniforms: GlareUniforms };
  const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
  mesh.name = "sun-glare";
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}
