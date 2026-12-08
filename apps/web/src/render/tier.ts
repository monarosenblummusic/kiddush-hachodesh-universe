/**
 * The device tier (ARCHITECTURE 5.4 and 11): which scene buffer, anti-aliasing and bloom a device gets.
 * Pure, so the choice is tested; the frame loop asks once the renderer exists, and the user can override it.
 */
export type Tier = "low" | "mid" | "high";
export type TierChoice = Tier | "auto";

export const TIERS: Record<Tier, { halfFloat: boolean; multisampling: number; bloomLevels: number; pixelRatioCap: number }> = {
  low: { halfFloat: false, multisampling: 0, bloomLevels: 0, pixelRatioCap: 1.25 },
  mid: { halfFloat: true, multisampling: 0, bloomLevels: 3, pixelRatioCap: 1.5 },
  high: { halfFloat: true, multisampling: 4, bloomLevels: 5, pixelRatioCap: 2 },
};

/**
 * Auto: no half-float target means low (shaders write to the 8-bit canvas); a touch screen means mid (a phone);
 * a software renderer (no GPU) means low; otherwise high (a laptop). A choice the device cannot honour falls back to low.
 */
export function chooseTier(o: { choice: TierChoice; halfFloat: boolean; touch: boolean; memoryGb?: number; software?: boolean }): Tier {
  if (!o.halfFloat) return "low";
  if (o.choice !== "auto") return o.choice;
  if (o.memoryGb !== undefined && o.memoryGb <= 2) return "low";
  if (o.software) return "low";
  return o.touch ? "mid" : "high";
}

export const isTierChoice = (s: string | null | undefined): s is TierChoice => s === "auto" || s === "low" || s === "mid" || s === "high";

/** Whether WebGL is drawn on the CPU (SwiftShader, llvmpipe, Windows' basic driver), from the renderer's name. */
export const isSoftwareRenderer = (name: string): boolean => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
