/**
 * Pure helpers for data/build/textures.ts (V0, docs/VISUAL-PLAN.md): the sizes each tier gets (ARCHITECTURE 11) and the
 * mean colour of a map in linear sRGB, each row weighted by the area it covers on the sphere.
 */

/** Widths of the equirectangular maps: low, mid and high tier (ARCHITECTURE 11, "Texture size 1k / 2k / 4k"). */
export const TEXTURE_SIZES = [1024, 2048, 4096] as const;

/** The tier sizes a source of this width can give without being enlarged. At least the smallest. */
export function sizesFor(sourceWidth: number): number[] {
  const s = TEXTURE_SIZES.filter((w) => w <= sourceWidth);
  return s.length > 0 ? s : [TEXTURE_SIZES[0]];
}

/** sRGB (0..1) to linear. */
export const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

/**
 * The mean of an equirectangular map in linear sRGB. Row y's centre lies at latitude 90° − (y + ½)·180°/h, and the
 * row covers area in proportion to the cosine of that latitude. Grey maps give three equal channels.
 */
export function meanLinear(px: Uint8Array, w: number, h: number, channels: number): [number, number, number] {
  const lut = Array.from({ length: 256 }, (_, i) => toLinear(i / 255));
  const sum = [0, 0, 0];
  let wsum = 0;
  for (let y = 0; y < h; y++) {
    const wt = Math.cos(((90 - ((y + 0.5) * 180) / h) * Math.PI) / 180);
    const row = [0, 0, 0];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * channels;
      for (let c = 0; c < 3; c++) row[c]! += lut[px[i + Math.min(c, channels - 1)]!]!;
    }
    for (let c = 0; c < 3; c++) sum[c]! += (wt * row[c]!) / w;
    wsum += wt;
  }
  return [sum[0]! / wsum, sum[1]! / wsum, sum[2]! / wsum];
}

/** One built map as the manifest records it (besides path, bytes, sha256). */
export type TextureEntry = {
  map: string;
  body: string;
  kind: "colour" | "night" | "water" | "rings";
  size: number;
  /** The honesty class this map earns when it shows (ARCHITECTURE 6.6, the surface row of VISUAL-PLAN). */
  tag: "Real data" | "Model" | "Illustration";
  why: string;
  /** Linear sRGB mean, area-weighted, of the map's largest size; the same for every size. */
  mean: [number, number, number];
  /** False for a map never drawn as a picture (the water mask: 255 is water): not an item of the honesty tag. */
  shown: boolean;
  /** The pixel values are sRGB-encoded (decode to linear before use). */
  encoding: "sRGB";
  /**
   * Longitude at the horizontal centre of the picture, degrees east, and whether east lies to the right of the
   * centre when the picture is viewed unmirrored with north up. Every map here is unmirrored with east to the right.
   */
  centreLonE: number;
  eastRight: boolean;
  lonNote?: string;
  page: string;
  /** Who made it and on what terms, as the credits page shows it (one line per source). */
  source: { name: string; version: string; licence: string; credit: string; url: string };
  /** The exact file this map was built from. */
  download: { url: string; sha256: string };
};
