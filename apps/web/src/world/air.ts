/**
 * Which worlds draw their air, and how (ARCHITECTURE 5.6). `rim` is a glow at the limb for worlds whose air has no
 * sourced parameters yet (Illustration). The Earth's limb waits for `scattering` (STATUS U2-A20).
 */
import { BODY_TABLE } from "@khu/ephemeris";
import { AU_KM } from "@khu/sky";
import { SUN_LUX_1AU } from "./scattering.ts";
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

// ---------------------------------------------------------------- one drawing scale (U2-SCATTERING-AUDIT B1)
/**
 * The ground sky, the Moon and the Sun are drawn on one scale, display value per cd/m². The sky adapts partly to its
 * zenith (skyDisplayScale), with two limits so that what the air says is brighter than its sky (the young crescent, the
 * Sun's disc) is drawn brighter, not lost in white. The brightest sky near the horizon is never drawn above glowMax:
 * SKY_MAX, below white, from sunset on (the lessons' evenings, where the crescent and its outline must show), rising to
 * GLOW_MAX, a few times white, once the Sun is GLOW_SUN_DEG up (by day a white horizon hides nothing the air does not).
 * And where the Moon outshines its sky (MOON_SHOWS times or more), the sky behind it is never drawn above SKY_MAX.
 */
export const SKY_MAX = 0.5;
export const GLOW_MAX = 4;
export const GLOW_SUN_DEG = 10;
export const MOON_SHOWS = 3;
type Dir = { x: number; y: number; z: number };
/** Where the sky near the horizon is brightest: toward the Sun, 3° up and 10° above the Sun, and 5° and 10° to either side. */
export function skyGlowDirs(sun: Dir): Dir[] {
  const l = Math.hypot(sun.x, sun.y, sun.z) || 1;
  const sunAlt = Math.asin(Math.max(-1, Math.min(1, sun.z / l)));
  const az = Math.atan2(sun.x, sun.y);
  const alts = [3 * (Math.PI / 180), Math.max(3 * (Math.PI / 180), sunAlt + 10 * (Math.PI / 180))];
  return alts.flatMap((alt) =>
    [-10, -5, 0, 5, 10].map((d) => {
      const a = az + d * (Math.PI / 180);
      return { x: Math.sin(a) * Math.cos(alt), y: Math.cos(a) * Math.cos(alt), z: Math.sin(alt) };
    }),
  );
}
export function glowMax(sunAltDeg: number): number {
  return SKY_MAX + (GLOW_MAX - SKY_MAX) * Math.min(1, Math.max(0, sunAltDeg / GLOW_SUN_DEG));
}
/**
 * `sunAltDeg`: the Sun's height (airless). `glowCdM2`: the brightest channel of the sky over skyGlowDirs. `atMoon`, when the Moon is up: its lit face as the air
 * passes it (`moonCdM2`) and the brightest channel of the sky where it stands (`skyCdM2`).
 */
export function groundDisplayScale(sunAltDeg: number, zenithCdM2: number, glowCdM2: number, atMoon?: { moonCdM2: number; skyCdM2: number }): number {
  let s = Math.min(SCALE_MAX, skyDisplayScale(zenithCdM2), glowMax(sunAltDeg) / Math.max(glowCdM2, 1e-9));
  if (atMoon && atMoon.moonCdM2 >= MOON_SHOWS * atMoon.skyCdM2) s = Math.min(s, SKY_MAX / Math.max(atMoon.skyCdM2, 1e-9));
  return s;
}
/**
 * The ceiling of the scale (U2-SCATTERING-AUDIT re-audit B2): the eye adapts no further than to a zenith of
 * SCALE_FLOOR_CD_M2, about the darkest moonless sky, so in a dark sky every drawn value stays finite.
 */
export const SCALE_FLOOR_CD_M2 = 1e-3;
export const SCALE_MAX = skyDisplayScale(SCALE_FLOOR_CD_M2);
/**
 * The Moon's lit face drawn on the ground view's scale, held to MOON_DRAWN_MAX: about what the low tier draws (colour
 * 0xbdbdbd, linear 0.51, under the ground light of 9, over π: 1.46). In a dark sky the eye cannot follow the Moon's
 * full brightness either; the bloom shows its glare. Still above twice SKY_MAX, so it shows against its sky.
 */
export const MOON_DRAWN_MAX = 1.5;
export function moonDisplay(scale: number, tint: readonly [number, number, number]): [number, number, number] {
  // The ceiling is on the brightness, not on each colour, so the air's tint survives it (U2-SCATTERING-AUDIT R4).
  const v = [0, 1, 2].map((c) => MOON_CD_M2 * Math.max(0, scale) * tint[c]!);
  const k = Math.min(1, MOON_DRAWN_MAX / Math.max(v[0]!, v[1]!, v[2]!, 1e-30));
  return [v[0]! * k, v[1]! * k, v[2]! * k];
}
/** The Moon's sunlit surface facing the Sun: geometric albedo (NSSDC, the body table) ÷ π × the sunlight. */
export const MOON_CD_M2 = ((BODY_TABLE.Moon.albedo ?? 0.12) / Math.PI) * SUN_LUX_1AU;
/** The Sun's disc: its lux over the solid angle it fills at 1 AU. */
export const SUN_CD_M2 = SUN_LUX_1AU / (Math.PI * (BODY_TABLE.Sun.radiusKm / AU_KM) ** 2);
/** The Sun's disc drawn on the ground view's scale; its glare is the bloom's work, so it is held to SUN_DRAWN_MAX. */
export const SUN_DRAWN_MAX = 64;
const SUN_WHITE = [1, 0.95, 0.85] as const;
export function sunDisplay(scale: number, tint: readonly [number, number, number]): [number, number, number] {
  return [0, 1, 2].map((c) => Math.min(SUN_DRAWN_MAX, SUN_CD_M2 * scale * tint[c]!) * SUN_WHITE[c]!) as [number, number, number];
}
