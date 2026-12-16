/**
 * The worlds' surface maps (V1, docs/VISUAL-PLAN.md; ARCHITECTURE 9, 11): which map a body wears, at which size for
 * the tier and its size on screen, and the honesty item it adds (ARCHITECTURE 6.6, the surface rows). The pure rules
 * are exported for tests; the loader keeps the decoded maps, a few at full size, the rest dropped when unseen.
 */
import { Color, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace, Texture, type WebGLRenderer } from "three";
import type { BodyId } from "@khu/ephemeris";
import type { Tier } from "./tier.ts";

export type SurfaceTag = "real" | "model" | "illustration";
export type SurfaceMap = { body: string; kind: "colour" | "night" | "water"; sizes: number[]; tag: "Real data" | "Model" | "Illustration"; why: string; mean: [number, number, number]; shown: boolean };
export type SurfaceIndex = { format: "khu-surfaces-1"; maps: Record<string, SurfaceMap> };

/** The colour map of each body that has one (data/build/textures.ts). */
export const COLOUR_MAP: Partial<Record<BodyId, string>> = {
  Mercury: "mercury", Venus: "venus-clouds", Earth: "earth-day", Moon: "moon", Mars: "mars", Jupiter: "jupiter", Saturn: "saturn", Uranus: "uranus", Neptune: "neptune",
};

/** The largest map each tier loads (ARCHITECTURE 11: 1k, 2k, 4k). */
export const TIER_MAX: Record<Tier, number> = { low: 1024, mid: 2048, high: 4096 };
/** A map is worth loading from this disc radius, pixels; below it the body is drawn in its mean colour. */
export const MAP_MIN_PX = 8;
/** The Moon's surface shows only from this radius: smaller, its maria would break up the thin crescent's arc. */
export const MOON_MAP_MIN_PX = 15;
/** Above this radius, pixels, the tier's full size is loaded; below it the 1k map is enough. */
export const FULL_SIZE_PX = 100;
/** How many maps larger than 1k are held at once (the Earth alone has three); the least recently seen are dropped back to 1k. */
export const MAX_FULL = 6;

/** The size of `sizes` to draw a body of radius `px` with on `tier`, or null to draw it in its mean colour. */
export function wantedSize(px: number, tier: Tier, sizes: readonly number[], minPx = MAP_MIN_PX): number | null {
  if (!(px >= minPx) || sizes.length === 0) return null;
  const sorted = [...sizes].sort((a, b) => a - b);
  if (px < FULL_SIZE_PX) return sorted[0]!;
  const fit = sorted.filter((s) => s <= TIER_MAX[tier]);
  return fit.length ? fit[fit.length - 1]! : sorted[0]!;
}

/** The manifest's class as the HUD's tag. */
export const surfaceTag = (t: SurfaceMap["tag"]): SurfaceTag => (t === "Real data" ? "real" : t === "Model" ? "model" : "illustration");

/** Why a map earns its class, as an i18n key under hud.why (one sentence per kind of map). */
export const SURFACE_WHY: Record<string, string> = {
  "earth-day": "surfaceComposite",
  "earth-night": "surfaceComposite",
  moon: "surfaceMosaic",
  mars: "surfaceMosaic",
  jupiter: "surfaceOtherDate",
  mercury: "surfaceTint",
  "venus-clouds": "surfaceArtist",
  saturn: "surfaceArtist",
  uranus: "surfaceArtist",
  neptune: "surfaceArtist",
};

const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/**
 * Neptune in the pale green-blue of the 2024 reprocessing of Voyager 2's images (Irwin et al. 2024, MNRAS 527, 11521;
 * owner's choice V-A5). The map's own mean is the deep blue of the contrast-stretched prints; its colour is moved to
 * this mean, set by eye near Uranus's and slightly bluer. Illustration, as the map is.
 */
export const NEPTUNE_MEAN: readonly [number, number, number] = [0.33, 0.58, 0.72];

/**
 * The material colour that multiplies a map so the body keeps the brightness it had in its plain colour (until V1b
 * puts every body on the one exposure): a grey scale, the old colour's luminance over the map's mean luminance, so
 * the map's own hues show. Neptune is also turned to NEPTUNE_MEAN (a scale per channel).
 */
export function mapTint(map: string, mean: readonly number[], plainLinear: readonly number[], targetLum?: number): [number, number, number] {
  if (map === "neptune") {
    const k = (targetLum ?? lum(plainLinear)) / lum(NEPTUNE_MEAN);
    return [0, 1, 2].map((c) => (NEPTUNE_MEAN[c]! * k) / Math.max(mean[c]!, 1e-6)) as [number, number, number];
  }
  const k = (targetLum ?? lum(plainLinear)) / Math.max(lum(mean), 1e-6);
  return [k, k, k];
}

/** The plain colour a body is drawn in before its map arrives: the map's mean, at the old colour's luminance. */
export function meanColour(map: string, mean: readonly number[], plainLinear: readonly number[], targetLum?: number): Color {
  const t = mapTint(map, mean, plainLinear, targetLum);
  return new Color(mean[0]! * t[0], mean[1]! * t[1], mean[2]! * t[2]);
}

// ---- Loading ----

let index: SurfaceIndex | null = null;
let indexAsked = false;
const cache = new Map<string, { tex: Texture; size: number; seen: number }>();
const pending = new Set<string>();
let onLoad: (() => void) | null = null;

/** The index of maps, once fetched; asks for it on the first call. */
export function surfaceIndex(invalidate?: () => void): SurfaceIndex | null {
  if (!index && !indexAsked && typeof fetch !== "undefined") {
    indexAsked = true;
    void fetch(`${import.meta.env.BASE_URL}data/surfaces.json`)
      .then((r) => (r.ok ? (r.json() as Promise<SurfaceIndex>) : null))
      .then((j) => {
        if (j && j.format === "khu-surfaces-1") index = j;
        invalidate?.();
      })
      .catch(() => undefined);
  }
  return index;
}

/** For tests: whether every map asked for so far has arrived (the canvas carries it as data-textures). */
export const surfacesSettled = (): boolean => pending.size === 0;

/**
 * The map `map` at `size`, if it has arrived; asks for it otherwise and returns the best one already held. A frame
 * counter marks it seen, so the least recently seen full-size maps can be dropped.
 */
export function surfaceTexture(map: string, size: number, frame: number, gl: WebGLRenderer | null, invalidate: () => void): Texture | null {
  onLoad = invalidate;
  const key = `${map}-${size / 1024}k`;
  const have = cache.get(key);
  if (have) {
    have.seen = frame;
    return have.tex;
  }
  if (!pending.has(key) && typeof createImageBitmap !== "undefined") {
    pending.add(key);
    const kind = index?.maps[map]?.kind ?? "colour";
    void fetch(`${import.meta.env.BASE_URL}data/textures/${key}.webp`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      // Decoded off the main thread, flipped as three's equirectangular maps expect.
      .then((b) => createImageBitmap(b, { imageOrientation: "flipY", colorSpaceConversion: "none" }))
      .then((bmp) => {
        const tex = new Texture(bmp);
        // The water mask is data (255 is water); the colour and night maps are sRGB-encoded pictures.
        tex.colorSpace = kind === "water" ? NoColorSpace : SRGBColorSpace;
        tex.flipY = false;
        tex.generateMipmaps = true;
        tex.minFilter = LinearMipmapLinearFilter;
        tex.magFilter = LinearFilter;
        tex.anisotropy = gl ? Math.min(gl.capabilities.getMaxAnisotropy(), size >= 4096 ? 8 : size >= 2048 ? 4 : 2) : 1;
        tex.needsUpdate = true;
        cache.set(key, { tex, size, seen: frame });
        dropUnseen();
      })
      .catch(() => undefined)
      .finally(() => {
        pending.delete(key);
        onLoad?.();
      });
  }
  // Meanwhile, the largest size of this map already held.
  let best: { tex: Texture; size: number } | null = null;
  for (const [k, v] of cache) if (k.startsWith(`${map}-`) && (!best || v.size > best.size)) best = v;
  return best?.tex ?? null;
}

/** Keep at most MAX_FULL maps larger than 1k; drop the least recently seen. */
function dropUnseen(): void {
  const big = [...cache.entries()].filter(([, v]) => v.size > 1024).sort((a, b) => b[1].seen - a[1].seen);
  for (const [k, v] of big.slice(MAX_FULL)) {
    v.tex.dispose();
    cache.delete(k);
  }
}
