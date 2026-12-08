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
