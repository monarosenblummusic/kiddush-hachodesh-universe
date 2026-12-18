/**
 * V3 D3 (docs/V3-DESIGN.md): the height maps of the Moon and Mars, as the shader reads them. Each texel holds
 * the slope east and the slope north (metres a metre) and the height over the radius, computed here from the 16-bit
 * heights of data/build/relief.ts at true scale. The texture is half-float RGBA with its mip levels built here too
 * (a half-float texture cannot have them built on every GPU), so a small disc averages its slopes instead of shimmering.
 */
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Quaternion, RGBAFormat, RepeatWrapping, ClampToEdgeWrapping, type Object3D, type Texture } from "three";
import { BODY_TABLE, type BodyId } from "@khu/ephemeris";
import { decodeGrey16Png, type Inflate } from "./heightPng.ts";
import { RETRY_MS, wantedSize } from "./surfaces.ts";
import type { Tier } from "./tier.ts";
import type { ReliefUniforms } from "./materials/relief.ts";

/** The bodies with a height map, and its id in surfaces.json. */
// Not Mercury: its colour map has its own baked shading (V3B-AUDIT S1; data/build/relief.ts).
export const HEIGHT_MAP: Partial<Record<BodyId, string>> = { Moon: "moon-height", Mars: "mars-height" };
/** Relief is drawn from this disc radius, pixels (60 px across), at full strength from twice it. */
export const RELIEF_MIN_PX = 30;
/** The relief's strength on a disc of radius `px`: 0 under RELIEF_MIN_PX, rising to 1 at twice it (V3-DESIGN D3). */
export const reliefStrength = (px: number): number => Math.min(1, Math.max(0, (px - RELIEF_MIN_PX) / RELIEF_MIN_PX));
/**
 * localStorage khu.relief = "off" draws every body smooth, as before V3b: for the picture tests, which compare the
 * same view with relief and without (as khu.tier forces a tier).
 */
const RELIEF_SWITCH = typeof localStorage !== "undefined" ? (() => {
  try {
    return localStorage.getItem("khu.relief");
  } catch {
    return null;
  }
})() : null;
const RELIEF_OFF = RELIEF_SWITCH === "off";
/** khu.relief = "slopes": relief without the shadow march, so a picture test can see what the march alone adds. */
const MARCH_OFF = RELIEF_SWITCH === "slopes";
/** The steps of the shadow march (mid and high tiers). */
export const MARCH_STEPS = 12;

export type HeightField = { width: number; height: number; levels: { data: Float32Array; width: number; height: number }[]; maxH: number };

/**
 * The slopes and heights of a map of `w × h` heights (metres = base + value × step, row 0 north, east to the right) on a
 * sphere of radius `radiusM`: per texel (slope east, slope north, height ÷ radius, 0), from central differences across
 * neighbouring texels (wrapping in longitude). `maxH` is the highest height ÷ radius, where the shadow march stops.
 */
export function heightField(q: Uint16Array, w: number, h: number, baseM: number, stepM: number, radiusM: number): HeightField {
  const out = new Float32Array(w * h * 4);
  const dLon = (2 * Math.PI) / w;
  const dLat = Math.PI / h;
  const H = (x: number, y: number) => baseM + q[y * w + ((x + w) % w)]! * stepM;
  let maxH = -Infinity;
  for (let y = 0; y < h; y++) {
    const lat = Math.PI / 2 - (y + 0.5) * dLat;
    // Near the poles a texel is narrow; its east slope is read over no less than 5 % of the equator's width.
    const ew = 2 * radiusM * dLon * Math.max(Math.cos(lat), 0.05);
    const yn = Math.max(y - 1, 0);
    const ys = Math.min(y + 1, h - 1);
    const ns = radiusM * dLat * (ys - yn);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      out[i] = (H(x + 1, y) - H(x - 1, y)) / ew;
      out[i + 1] = (H(x, yn) - H(x, ys)) / ns;
      out[i + 2] = H(x, y) / radiusM;
      maxH = Math.max(maxH, out[i + 2]!);
    }
  }
  const levels = [{ data: out, width: w, height: h }];
  // Mip levels by 2 × 2 means, down to one texel (a WebGL texture is complete only with every level).
  while (levels[levels.length - 1]!.width > 1 || levels[levels.length - 1]!.height > 1) {
    const a = levels[levels.length - 1]!;
    const nw = Math.max(1, a.width >> 1);
    const nh = Math.max(1, a.height >> 1);
    const fx = a.width / nw;
    const fy = a.height / nh;
    const d = new Float32Array(nw * nh * 4);
    for (let y = 0; y < nh; y++)
      for (let x = 0; x < nw; x++)
        for (let c = 0; c < 4; c++) {
          let s = 0;
          for (let j = 0; j < fy; j++) for (let i = 0; i < fx; i++) s += a.data[((y * fy + j) * a.width + x * fx + i) * 4 + c]!;
          d[(y * nw + x) * 4 + c] = s / (fx * fy);
        }
    levels.push({ data: d, width: nw, height: nh });
  }
  return { width: w, height: h, levels, maxH };
}

/** The field as a half-float texture, sampled at the colour map's coordinates (row 0 north at t = 0, as the maps are drawn). */
export function heightTexture(f: HeightField): DataTexture {
  const half = (a: Float32Array) => {
    const o = new Uint16Array(a.length);
    for (let i = 0; i < a.length; i++) o[i] = DataUtils.toHalfFloat(a[i]!);
    return o;
  };
  const tex = new DataTexture(half(f.levels[0]!.data), f.width, f.height, RGBAFormat, HalfFloatType);
  tex.mipmaps = f.levels.map((l) => ({ data: half(l.data), width: l.width, height: l.height })) as never;
  tex.colorSpace = NoColorSpace;
  tex.flipY = false;
  tex.generateMipmaps = false;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

type Row = { sizes: number[]; stepM: number; baseM: number };
export type ReliefIndex = { format: "khu-relief-1"; maps: Record<string, Row & { body: string }> };

let index: ReliefIndex | null = null;
let indexAsked = false;
let indexDone = false;
/** The index of height maps (data/relief.json), once fetched; asks for it on the first call. */
export function reliefIndex(invalidate?: () => void): ReliefIndex | null {
  if (!index && !indexAsked && typeof fetch !== "undefined") {
    indexAsked = true;
    void fetch(`${import.meta.env.BASE_URL}data/relief.json`)
      .then((r) => (r.ok ? (r.json() as Promise<ReliefIndex>) : null))
      .then((j) => {
        if (j && j.format === "khu-relief-1") index = j;
        indexDone = true;
        invalidate?.();
      })
      .catch(() => {
        indexDone = true;
      });
  }
  return index;
}

const cache = new Map<string, { tex: Texture; maxH: number; size: number }>();
const pending = new Set<string>();
const failed = new Map<string, number>();

/** For tests: whether every height map asked for has arrived (with the surface maps, the canvas's data-textures). */
export const reliefSettled = (): boolean => (!indexAsked || indexDone) && pending.size === 0;

/**
 * The height map `map` at `size` for a body of radius `radiusM`, if it has arrived; asks for it otherwise and returns
 * the largest already held. `row` is the map's entry in relief.json.
 */
export function reliefTexture(map: string, size: number, row: Row, radiusM: number, invalidate: () => void, inflate?: Inflate): { tex: Texture; maxH: number } | null {
  const key = `${map}-${size / 1024}k`;
  const have = cache.get(key);
  if (have) return have;
  // V3B re-check R2: a larger size already held serves a smaller disc; the smaller one is not fetched again.
  for (const [k, v] of cache) if (k.startsWith(`${map}-`) && v.size > size) return v;
  const failedAt = failed.get(key);
  const waiting = failedAt !== undefined && performance.now() - failedAt < RETRY_MS;
  if (!pending.has(key) && !waiting && typeof fetch !== "undefined") {
    pending.add(key);
    void fetch(`${import.meta.env.BASE_URL}data/relief/${key}.png`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => decodeGrey16Png(new Uint8Array(b), inflate))
      .then(({ data, width, height }) => {
        const f = heightField(data, width, height, row.baseM, row.stepM, radiusM);
        cache.set(key, { tex: heightTexture(f), maxH: f.maxH, size });
        // V3B-AUDIT S3: a larger size replaces the smaller ones of the same map (about 5 MB at 1k on the GPU, and its arrays).
        for (const [k, v] of cache)
          if (k.startsWith(`${map}-`) && v.size < size) {
            v.tex.dispose();
            cache.delete(k);
          }
        failed.delete(key);
        pending.delete(key);
        invalidate();
      })
      .catch(() => {
        pending.delete(key);
        failed.set(key, performance.now());
      });
  }
  let best: { tex: Texture; maxH: number; size: number } | null = null;
  for (const [k, v] of cache) if (k.startsWith(`${map}-`) && (!best || v.size > best.size)) best = v;
  return best;
}

/**
 * Per frame, for one body: its height map at the size its disc wants, and the relief's uniforms. Off (khuReliefOn 0)
 * without a height map, without the colour map (the relief reads its coordinates), or on a disc under RELIEF_MIN_PX.
 */
export function dressRelief(
  u: ReliefUniforms, b: BodyId, mesh: Object3D, px: number, hasColourMap: boolean,
  s: { tier: Tier; invalidate: () => void } | undefined, sunDistKm: number,
): void {
  const id = HEIGHT_MAP[b];
  const on = RELIEF_OFF ? 0 : reliefStrength(px);
  // The index is asked for only once some disc is large enough to show relief.
  const row = id && s && hasColourMap && on > 0 ? reliefIndex(s.invalidate)?.maps[id] : undefined;
  const size = row && s ? wantedSize(px, s.tier, row.sizes, 0) : null;
  const got = size !== null && row && s ? reliefTexture(id!, size, row, BODY_TABLE[b].radiusKm * 1000, s.invalidate) : null;
  if (!got || !s) {
    u.khuReliefOn.value = 0;
    return;
  }
  u.khuRelief.value = got.tex;
  u.khuReliefMax.value = got.maxH;
  u.khuReliefOn.value = on;
  u.khuReliefMarch.value = s.tier === "low" || MARCH_OFF ? 0 : 1;
  mesh.getWorldQuaternion(Q);
  u.khuReliefPole.value.set(0, 1, 0).applyQuaternion(Q);
  u.khuSunRadius.value = BODY_TABLE.Sun.radiusKm / Math.max(sunDistKm, 1);
}
const Q = new Quaternion();
