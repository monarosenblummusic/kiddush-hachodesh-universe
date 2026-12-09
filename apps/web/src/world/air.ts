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

/** The Earth's air by picture tier (ARCHITECTURE 5.6, 11): `gradient` on the low tier, `scattering` on mid and high. */
export type EarthAir = "gradient" | "scattering";
export function earthAir(tier: "low" | "mid" | "high"): EarthAir {
  return tier === "low" ? "gradient" : "scattering";
}
/** Steps along each ray: coarse on the mid tier, fine on the high (ARCHITECTURE 11). */
export const AIR_STEPS = { mid: 16, high: 32 } as const;
/** The air drawn round the Earth from space: the source's 100 km (world/scattering.ts). */
export const EARTH_SHELL_KM = 100;

/**
 * How bright the ground sky is drawn. A drawing decision: the eye adapts to the sky, but only partly, so a darker sky
 * looks darker, by the 0.25 power of the ratio (SKY_ADAPT 0.75). A day zenith of SKY_DAY_CD_M2 is drawn at SKY_KEY.
 */
export const SKY_KEY = 0.18;
export const SKY_DAY_CD_M2 = 1000;
export const SKY_ADAPT = 0.75;
/** Display value per cd/m² for a sky whose zenith is `zenithCdM2`. */
export function skyDisplayScale(zenithCdM2: number): number {
  return (SKY_KEY / SKY_DAY_CD_M2) * (SKY_DAY_CD_M2 / Math.max(zenithCdM2, 1e-9)) ** SKY_ADAPT;
}
/**
 * From space the air is drawn on the same scale as the sunlit ground below it: ground of albedo 0.3 under an overhead
 * Sun (0.3/π per lux of sunlight) is drawn at 0.7. A drawing decision; radiances here are per lux of sunlight.
 */
export const spaceDisplayScale = (0.7 * Math.PI) / 0.3;
