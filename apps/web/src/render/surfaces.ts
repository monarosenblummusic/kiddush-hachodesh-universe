/**
 * The worlds' surface maps (V1, docs/VISUAL-PLAN.md; ARCHITECTURE 9, 11): which map a body wears, at which size for
 * the tier and its size on screen, and the honesty item it adds (ARCHITECTURE 6.6, the surface rows). The pure rules
 * are exported for tests; the loader keeps the decoded maps, a few at full size, the rest dropped when unseen.
 */
import { Color, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, SRGBColorSpace, Texture, type MeshStandardMaterial, type WebGLRenderer } from "three";
import type { BodyId } from "@khu/ephemeris";
import type { Tier } from "./tier.ts";

export type SurfaceTag = "real" | "model" | "illustration";
export type SurfaceMap = { body: string; kind: "colour" | "night" | "water" | "clouds"; sizes: number[]; tag: "Real data" | "Model" | "Illustration"; why: string; mean: [number, number, number]; p99?: number; shown: boolean };
export type SurfaceIndex = { format: "khu-surfaces-1"; maps: Record<string, SurfaceMap> };

/** The colour map of each body that has one (data/build/textures.ts); the thirteen moons' maps are grey, tinted per body (lumaTarget). */
export const COLOUR_MAP: Partial<Record<BodyId, string>> = {
  Mercury: "mercury", Venus: "venus-clouds", Earth: "earth-day", Moon: "moon", Mars: "mars", Jupiter: "jupiter", Saturn: "saturn", Uranus: "uranus", Neptune: "neptune",
  // V3 D4: USGS global mosaics of thirteen moons (and Pluto), used grey and drawn in the body's chosen colour (lumaTarget).
  Io: "io", Europa: "europa", Ganymede: "ganymede", Callisto: "callisto", Enceladus: "enceladus", Tethys: "tethys", Dione: "dione", Rhea: "rhea", Iapetus: "iapetus",
  Phobos: "phobos", Triton: "triton", Pluto: "pluto", Charon: "charon",
};

/** The grey maps of V3 D4 (USGS mosaics): drawn by their brightness alone, in the colour chosen for the body (bodyColor), which is not measured. */
export const MOON_MOSAICS: ReadonlySet<string> = new Set(["io", "europa", "ganymede", "callisto", "enceladus", "tethys", "dione", "rhea", "iapetus", "phobos", "triton", "pluto", "charon"]);
/** Moon maps with ground never seen (or dark at the flyby) filled with the mean of the seen ground (data/build/textures.ts noData). */
export const FILLED_MOSAICS: ReadonlySet<string> = new Set(["europa", "ganymede", "callisto", "triton", "pluto", "charon"]);

/** Whether a map is drawn by its brightness alone, in one hue (render/surfaces.ts lumaTint): Neptune and the grey moon maps. */
export const isLumaMap = (map: string | undefined): boolean => map === "neptune" || (map !== undefined && MOON_MOSAICS.has(map));

/** The hue a luma map is drawn in: Neptune's NEPTUNE_MEAN; a grey moon map, the moon's plain colour (linear). */
export const lumaTarget = (map: string, plainLinear: readonly number[]): readonly number[] => (map === "neptune" ? NEPTUNE_MEAN : plainLinear);

/** The water mask only places the Sun's glint; 2k is enough for that, and spares some 64 MB on the high tier (V1A-AUDIT S8). */
export const WATER_MAX = 2048;
/** A map that failed to load is asked for again only after this long, ms (V1A-AUDIT B4). */
export const RETRY_MS = 30_000;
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
export function wantedSize(px: number, tier: Tier, sizes: readonly number[], minPx = MAP_MIN_PX, maxSize = Infinity): number | null {
  if (!(px >= minPx) || sizes.length === 0) return null;
  const sorted = [...sizes].sort((a, b) => a - b);
  if (px < FULL_SIZE_PX) return sorted[0]!;
  const fit = sorted.filter((s) => s <= Math.min(TIER_MAX[tier], maxSize));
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
  "earth-clouds": "surfaceClouds",
  // V3B-AUDIT B1: the light and dark are the mosaic's; the hue is a colour chosen for the body, not measured.
  ...Object.fromEntries([...MOON_MOSAICS].map((m) => [m, FILLED_MOSAICS.has(m) ? "surfaceMosaicFilled" : "surfaceMosaicTint"])),
  phobos: "surfaceMosaicPhobos",
  iapetus: "surfaceMosaicIapetus",
};

const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/**
 * Neptune in the pale green-blue of the 2024 reprocessing of Voyager 2's images (Irwin et al. 2024, MNRAS 527, 11521;
 * owner's choice V-A5). The map's own mean is the deep blue of the contrast-stretched prints; its colour is moved to
 * this mean, set by eye near Uranus's and slightly bluer. Illustration, as the map is.
 */
export const NEPTUNE_MEAN: readonly [number, number, number] = [0.33, 0.58, 0.72];

/**
 * For a map drawn by its brightness alone (Neptune): the colour that multiplies each texel's luminance, so the map's
 * light and dark bands keep one hue, `target`, and the body keeps its plain colour's luminance (V1A-AUDIT B2). A
 * per-channel gain on the map itself would turn its latitude bands into different hues.
 */
export function lumaTint(mean: readonly number[], target: readonly number[], plainLinear: readonly number[]): [number, number, number] {
  const k = lum(plainLinear) / Math.max(lum(target), 1e-6) / Math.max(lum(mean), 1e-6);
  return [target[0]! * k, target[1]! * k, target[2]! * k];
}

/** The texel's colour after lumaTint, as the shader draws it: one hue, whatever the texel's own. */
export const lumaTinted = (texel: readonly number[], tint: readonly number[]): [number, number, number] => {
  const l = lum(texel);
  return [tint[0]! * l, tint[1]! * l, tint[2]! * l];
};

/**
 * Adds lumaTint to a material, after whatever it already does in onBeforeCompile (the eclipse chunk): with a map, the
 * diffuse colour becomes `khuTint` times the texel's luminance. Without a map nothing changes.
 */
export function withLumaTint(mat: MeshStandardMaterial): { khuTint: { value: Color } } {
  const u = { khuTint: { value: new Color(1, 1, 1) } };
  const before = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 khuTint;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n#ifdef USE_MAP\n  diffuseColor.rgb = khuTint * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\n#endif");
  };
  mat.customProgramCacheKey = () => `${key()}-luma`;
  mat.needsUpdate = true;
  return u;
}

/**
 * The material colour that multiplies a map so the body keeps the brightness it had in its plain colour (until V1b
 * puts every body on the one exposure): a grey scale, the old colour's luminance over the map's mean luminance, so
 * the map's own hues show. Neptune is also turned to NEPTUNE_MEAN (a scale per channel).
 */
export function mapTint(map: string, mean: readonly number[], plainLinear: readonly number[], targetLum?: number): [number, number, number] {
  if (MOON_MOSAICS.has(map)) {
    // A grey map in the moon's colour: the mean texel drawn at the plain colour's luminance and hue.
    const k = (targetLum ?? lum(plainLinear)) / lum(plainLinear);
    return [0, 1, 2].map((c) => (plainLinear[c]! * k) / Math.max(mean[c]!, 1e-6)) as [number, number, number];
  }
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
let indexDone = false;
/** The latest frame any layer asked for a map in: what dropUnseen compares against (V1A re-audit R2). */
let lastFrame = 0;
const failed = new Map<string, number>();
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
        indexDone = true;
        invalidate?.();
      })
      .catch(() => {
        indexDone = true;
      });
  }
  return index;
}

/** For tests: whether every map asked for so far has arrived (the canvas carries it as data-textures). */
export const surfacesSettled = (): boolean => (!indexAsked || indexDone) && pending.size === 0;

/**
 * The map `map` at `size`, if it has arrived; asks for it otherwise and returns the best one already held. A frame
 * counter marks it seen, so the least recently seen full-size maps can be dropped.
 */
export function surfaceTexture(map: string, size: number, frame: number, gl: WebGLRenderer | null, invalidate: () => void): Texture | null {
  onLoad = invalidate;
  lastFrame = Math.max(lastFrame, frame);
  const key = `${map}-${size / 1024}k`;
  const have = cache.get(key);
  if (have) {
    have.seen = frame;
    return have.tex;
  }
  const failedAt = failed.get(key);
  const waiting = failedAt !== undefined && performance.now() - failedAt < RETRY_MS;
  if (!pending.has(key) && !waiting && typeof createImageBitmap !== "undefined") {
    pending.add(key);
    const kind = index?.maps[map]?.kind ?? "colour";
    void fetch(`${import.meta.env.BASE_URL}data/textures/${key}.webp`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      // Decoded off the main thread. Not flipped there: some browsers ignore imageOrientation (Safari 15-16, older
      // Firefox; V1A-AUDIT S4), so the texture's own transform turns it as three's equirectangular maps expect.
      .then((b) => createImageBitmap(b, { colorSpaceConversion: "none" }))
      .then((bmp) => {
        const tex = new Texture(bmp);
        tex.repeat.set(1, -1);
        tex.offset.set(0, 1);
        // The water mask is data (255 is water); the colour and night maps are sRGB-encoded pictures.
        tex.colorSpace = kind === "water" ? NoColorSpace : SRGBColorSpace;
        tex.flipY = false;
        tex.generateMipmaps = true;
        tex.minFilter = LinearMipmapLinearFilter;
        tex.magFilter = LinearFilter;
        tex.anisotropy = gl ? Math.min(gl.capabilities.getMaxAnisotropy(), size >= 4096 ? 8 : size >= 2048 ? 4 : 2) : 1;
        tex.needsUpdate = true;
        cache.set(key, { tex, size, seen: frame });
        failed.delete(key);
        dropUnseen(lastFrame);
        pending.delete(key);
        onLoad?.();
      })
      .catch(() => {
        // Remembered, and no new frame asked for: a missing file is not fetched again every frame (V1A-AUDIT B4).
        pending.delete(key);
        failed.set(key, performance.now());
      });
  }
  // Meanwhile, the largest size of this map already held.
  let best: { tex: Texture; size: number; seen: number } | null = null;
  for (const [k, v] of cache) if (k.startsWith(`${map}-`) && (!best || v.size > best.size)) best = v;
  // On screen as a stand-in, so marked seen: dropUnseen will not take it away (V1A re-audit R2).
  if (best) best.seen = frame;
  return best?.tex ?? null;
}

/**
 * Keep at most MAX_FULL maps larger than 1k; drop the least recently seen, never one seen in the latest frame (it may
 * be on screen as the best held; V1A-AUDIT N10). The decoded picture is closed with it (S8).
 */
function dropUnseen(frame: number): void {
  const big = [...cache.entries()].filter(([, v]) => v.size > 1024).sort((a, b) => b[1].seen - a[1].seen);
  for (const [k, v] of big.slice(MAX_FULL)) {
    if (v.seen >= frame - 1) continue;
    v.tex.dispose();
    (v.tex.image as { close?: () => void } | null)?.close?.();
    cache.delete(k);
  }
}

/**
 * V3 (docs/V3-DESIGN.md D1): Saturn's ring profile, two 4096 × 1 PNGs (colour, and τ √-encoded), asked for once the
 * rings are wide enough to show it; counted with the maps in `surfacesSettled`. Null until both have arrived.
 */
let ringFiles: { tau: Texture; colour: Texture } | null = null;
const RING_KEY = "saturn-rings-profile";
export function ringProfileFiles(invalidate: () => void): { tau: Texture; colour: Texture } | null {
  if (ringFiles) return ringFiles;
  onLoad = invalidate;
  const failedAt = failed.get(RING_KEY);
  const waiting = failedAt !== undefined && performance.now() - failedAt < RETRY_MS;
  if (pending.has(RING_KEY) || waiting || typeof createImageBitmap === "undefined") return null;
  pending.add(RING_KEY);
  const one = (name: string, srgb: boolean) =>
    fetch(`${import.meta.env.BASE_URL}data/textures/${name}.png`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))
      .then((bmp) => {
        const tex = new Texture(bmp);
        tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
        tex.flipY = false;
        // Mipmapped, so a small Saturn's rings average their structure instead of shimmering.
        tex.generateMipmaps = true;
        tex.minFilter = LinearMipmapLinearFilter;
        tex.magFilter = LinearFilter;
        tex.needsUpdate = true;
        return tex;
      });
  void Promise.all([one("saturn-rings-tau", false), one("saturn-rings-colour", true)])
    .then(([tau, colour]) => {
      ringFiles = { tau, colour };
      failed.delete(RING_KEY);
      pending.delete(RING_KEY);
      onLoad?.();
    })
    .catch(() => {
      pending.delete(RING_KEY);
      failed.set(RING_KEY, performance.now());
    });
  return null;
}
