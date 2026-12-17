/**
 * V2 (docs/V2-DESIGN.md D5): the finding aid for a world too small to see, as a reticle: four ticks 1 px wide from 4
 * to 8 px from the centre, so the point of light inside stays visible. Not a ring: the Thread's home marker is one.
 * Points with a 4-component `color` attribute (rgb and opacity), as the dots they replace.
 */
import { ShaderMaterial } from "three";

/** The sprite's size, CSS px: room for the ticks' outer ends (8 px) either side of the centre. */
export const POINTER_SPRITE_PX = 17;

export function pointerMaterial(pixelRatio: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec4 color;
      uniform float uPixelRatio;
      varying vec4 vColor;
      void main() {
        vColor = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = ${POINTER_SPRITE_PX.toFixed(1)} * uPixelRatio;
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vColor;
      void main() {
        vec2 p = abs((gl_PointCoord - vec2(0.5)) * ${POINTER_SPRITE_PX.toFixed(1)});
        float along = max(p.x, p.y);
        float across = min(p.x, p.y);
        float tick = step(across, 0.5) * step(3.5, along) * step(along, 8.0);
        if (tick * vColor.a <= 0.0) discard;
        gl_FragColor = vec4(vColor.rgb, vColor.a * tick);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}
