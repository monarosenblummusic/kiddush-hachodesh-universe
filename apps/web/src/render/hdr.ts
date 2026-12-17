/**
 * The scene buffer, bloom and tone mapping (ARCHITECTURE 5.4). On the mid and high tiers the layers draw into a
 * half-float buffer; one pass then adds bloom and the tone curve and writes sRGB to the canvas. On the low tier the
 * layers draw straight to the canvas and every material applies the same tone curve itself.
 */
import { BloomEffect, EffectComposer, EffectPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { HalfFloatType, PerspectiveCamera, Vector2, type WebGLRenderer } from "three";
import { TIERS, type Tier } from "./tier.ts";

/** Drawing decisions: only light above this (after exposure) spills; this much of it. */
export const BLOOM_THRESHOLD = 0.9;
export const BLOOM_SMOOTHING = 0.1;
export const BLOOM_INTENSITY = 0.6;
/**
 * V2-DESIGN D10: the tone curve, one constant for every tier. AgX was tried in V2 and not kept (docs/STATUS.md V2-6):
 * it lifts the darks, so the eclipse test's dark ocean (ECL-06) no longer reads dark.
 */
export const TONE_CURVE: "aces" | "agx" = "aces";

export class Hdr {
  readonly composer: EffectComposer;
  private readonly size = new Vector2();
  private w = 0;
  private h = 0;

  constructor(gl: WebGLRenderer, readonly tier: Exclude<Tier, "low">) {
    const t = TIERS[tier];
    this.composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: t.multisampling });
    const bloom = new BloomEffect({ mipmapBlur: true, levels: t.bloomLevels, luminanceThreshold: BLOOM_THRESHOLD, luminanceSmoothing: BLOOM_SMOOTHING, intensity: BLOOM_INTENSITY });
    // The same curve the low tier's materials apply (three's ACES filmic, which React Three Fiber sets by default).
    const tone = new ToneMappingEffect({ mode: TONE_CURVE === "agx" ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC });
    this.composer.addPass(new EffectPass(new PerspectiveCamera(), bloom, tone));
  }

  /** Draw what follows into the scene buffer, sized to the canvas. */
  begin(gl: WebGLRenderer): void {
    gl.getSize(this.size);
    if (this.size.x !== this.w || this.size.y !== this.h) {
      this.w = this.size.x;
      this.h = this.size.y;
      this.composer.setSize(this.w, this.h, false);
    }
    gl.setRenderTarget(this.composer.inputBuffer);
  }

  /** Bloom and tone mapping, onto the canvas. */
  end(gl: WebGLRenderer, dt: number): void {
    gl.setRenderTarget(null);
    this.composer.render(dt);
  }

  dispose(): void {
    this.composer.dispose();
  }
}

/** Whether the renderer can draw into a half-float buffer. */
export function canHalfFloat(gl: WebGLRenderer): boolean {
  return gl.capabilities.isWebGL2 && (gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float"));
}
