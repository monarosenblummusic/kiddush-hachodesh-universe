/**
 * `rim` (ARCHITECTURE 5.6): a glow at the limb of a world with air whose parameters are not sourced yet. Sunlit air
 * glows in the world's colour; along the terminator it turns red. Illustration.
 */
import { AdditiveBlending, BackSide, Color, ShaderMaterial, Vector3 } from "three";
export { RIM_WORLDS } from "../../world/air.ts";

/** The shell's radius in the world's radii. */
export const RIM_SCALE = 1.03;

export function rimMaterial(colour: string): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uSunDir: { value: new Vector3(1, 0, 0) }, uColour: { value: new Color(colour) }, uAlpha: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uColour;
      uniform float uAlpha;
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vec3 v = normalize(-vW); // the eye is at the origin of every layer
        float rim = pow(1.0 - abs(dot(vN, v)), 4.0);
        float sun = dot(vN, uSunDir);
        float lit = smoothstep(-0.25, 0.25, sun);
        vec3 c = mix(vec3(0.9, 0.3, 0.15), uColour, smoothstep(0.0, 0.35, sun));
        gl_FragColor = vec4(c * rim * lit * 0.8 * uAlpha, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}
