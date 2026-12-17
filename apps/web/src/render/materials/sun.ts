/**
 * V2 (docs/V2-DESIGN.md D2): the Sun's disc. In space it is limb-darkened (0.3 + 0.93μ − 0.23μ², world/points.ts)
 * and drawn at a peak by its size: a small disc up to 64 (bloom spreads it on mid and high), a large one at 1.6, as
 * through a filter, so its darker limb shows. From the ground nothing changes: no limb, and the colour the ground view
 * has always given it. The first material to end with KHU_OUTPUT.
 */
import { Color, ShaderMaterial } from "three";
import { KHU_OUTPUT } from "./output.ts";

export type SunUniforms = {
  uColour: { value: Color };
  uPeak: { value: number };
  uLimb: { value: number };
  uAlpha: { value: number };
};

export function sunMaterial(): ShaderMaterial & { uniforms: SunUniforms } {
  const uniforms: SunUniforms = { uColour: { value: new Color(1, 1, 1) }, uPeak: { value: 1 }, uLimb: { value: 0 }, uAlpha: { value: 1 } };
  return new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      uniform float uPeak;
      uniform float uLimb;
      uniform float uAlpha;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        float mu = max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);
        float ld = uLimb > 0.5 ? 0.3 + 0.93 * mu - 0.23 * mu * mu : 1.0;
        gl_FragColor = vec4(uColour * uPeak * ld, uAlpha);
        ${KHU_OUTPUT}
      }`,
  }) as ShaderMaterial & { uniforms: SunUniforms };
}
