/**
 * The galaxies' point shader (U4, layer 6). Each galaxy's place from the Sun is fixed in the buffer; the eye comes in
 * as a uniform, and the GPU works out the direction and the Ks from the eye, as world/galaxySky.ts does on the CPU:
 * Ks from the eye = aK + 5 log10(distance from the eye), aK made once (CosmicLayer.build) as Ks from the Sun less
 * 5 log10(distance from the Sun), or for a galaxy with no Ks one of absolute Ks −23. Only the galaxies listed in the
 * index (the tier's brightest, remade now and then) are sent. Those fainter than the tier's cut (uMaxK) are not drawn. Size and opacity follow
 * the map's own brightness scale (uKMid), as the CPU drew them before. Float32 is enough: places are in Mpc.
 */
import { AdditiveBlending, ShaderMaterial, Vector3 } from "three";

export function galaxyMaterial(pixelRatio: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio }, uEye: { value: new Vector3() }, uMaxK: { value: 1e9 }, uKMid: { value: 10 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aK;
      uniform float uPixelRatio;
      uniform vec3 uEye;
      uniform float uMaxK;
      uniform float uKMid;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 rel = position - uEye;
        float d = max(length(rel), 1e-9);
        float k = aK + 5.0 * log(d) * 0.4342944819;
        float on = k <= uMaxK ? 1.0 : 0.0;
        float lift = (uKMid - k) / 2.5;
        vColor = aColor;
        vAlpha = on * clamp(0.3 + 0.3 * lift, 0.12, 0.9);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(rel / d, 1.0);
        gl_PointSize = on * clamp(2.0 + lift, 1.6, 6.0) * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0 || vAlpha <= 0.0) discard;
        float a = vAlpha * (1.0 - smoothstep(0.35, 1.0, r));
        gl_FragColor = vec4(vColor * a, a);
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
