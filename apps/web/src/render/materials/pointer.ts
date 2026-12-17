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
    // uDot 1: the filled 6 px dot of before, where no point of light is drawn inside (the Calculator).
    uniforms: { uPixelRatio: { value: pixelRatio }, uDot: { value: 0 } },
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
      uniform float uDot;
      varying vec4 vColor;
      void main() {
        if (uDot > 0.5) {
          if (length(gl_PointCoord - vec2(0.5)) * ${POINTER_SPRITE_PX.toFixed(1)} > 3.0 || vColor.a <= 0.0) discard;
          gl_FragColor = vColor;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }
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
