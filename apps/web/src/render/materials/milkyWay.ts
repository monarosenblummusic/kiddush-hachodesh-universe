/**
 * The Milky Way's particle shader (U4, layer 5). Each particle's place in GALAXY is fixed in the buffer; the eye comes
 * in as a uniform, and the GPU works out the direction and the light from the eye, as the CPU did before: light =
 * nearFade(d) / d² (world/milkyWay.ts), opacity = glow × min(0.7, 0.18 √(light / uRef)), uRef the median light from
 * here (remade now and then on the CPU). Float32 is enough: places are in parsecs.
 */
import { AdditiveBlending, ShaderMaterial, Vector3 } from "three";
import { MW_NEAR_FADE_PC } from "../../world/milkyWay.ts";

export function milkyWayMaterial(pixelRatio: number): ShaderMaterial {
  const [a, b] = MW_NEAR_FADE_PC;
  return new ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio }, uEye: { value: new Vector3() }, uRef: { value: 1 }, uGlow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      uniform float uPixelRatio;
      uniform vec3 uEye;
      uniform float uRef;
      uniform float uGlow;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 rel = position - uEye;
        float d = max(length(rel), 1.0);
        float t = clamp((d - ${a.toFixed(1)}) / ${(b - a).toFixed(1)}, 0.0, 1.0);
        float fade = t * t * (3.0 - 2.0 * t);
        // light / uRef, written so that neither is formed alone (far out both are tiny).
        float ratio = fade / (uRef * d * d);
        vColor = aColor;
        vAlpha = uGlow * min(0.7, 0.18 * sqrt(ratio));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(rel / d, 1.0);
        gl_PointSize = 2.2 * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0 || vAlpha <= 0.004) discard;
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
