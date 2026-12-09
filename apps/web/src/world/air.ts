/**
 * Which worlds draw their air, and how (ARCHITECTURE 5.6). `rim` is a glow at the limb for worlds whose air has no
 * sourced parameters yet (Illustration). The Earth's limb waits for `scattering` (STATUS U2-A20).
 */
export const RIM_WORLDS: Readonly<Record<string, string>> = {
  Venus: "#fff0c8",
  Mars: "#e8a684",
  Titan: "#e0a650",
  Jupiter: "#f2e2c4",
  Saturn: "#f0dcb0",
  Uranus: "#a8e0ff",
  Neptune: "#8cb8ff",
};
/** The glow shows once a world's radius on screen is this many pixels. */
export const RIM_MIN_PX = 4;

/**
 * How strongly the `rim` glow is drawn, by the eye's distance from the world's centre in its radii (U2-AUDIT S4): whole
 * from `full` out, gone by `gone`, where the world is 42° in radius and fills most of the view.
 */
export const RIM_FADE = { gone: 1.5, full: 2.5 } as const;
export function rimFade(distanceInRadii: number): number {
  const x = Math.min(1, Math.max(0, (distanceInRadii - RIM_FADE.gone) / (RIM_FADE.full - RIM_FADE.gone)));
  return x * x * (3 - 2 * x);
}
