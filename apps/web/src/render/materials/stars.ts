/**
 * The star point shader (ARCHITECTURE 5.8), Phase 3's form: one point a star, its size and opacity set on
 * the CPU from its magnitude and the sky's limit (world/sky.ts), its hue from B−V (SPEC-SKY 3.4).
 * The light-in-lux form with exposure arrives in U2.
 */
import { AdditiveBlending, ShaderMaterial } from "three";

export function starMaterial(pixelRatio: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float a = vAlpha * (1.0 - smoothstep(0.35, 1.0, r));
        gl_FragColor = vec4(vColor * a, a);
        // The shared output (ARCHITECTURE 5.4): on the low tier the tone curve and sRGB here; into the scene
        // buffer three leaves the linear value for the last pass.
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}
