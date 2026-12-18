/** V0 (docs/VISUAL-PLAN.md): the tier sizes and the area-weighted mean colour of a map. */
import { describe, expect, it } from "vitest";
import { TEXTURE_SIZES, lumQuantileLinear, meanLinear, sizesFor, toLinear, toSrgb } from "./textures-lib.ts";
import { rollHalf } from "./textures.ts";

describe("textures-lib", () => {
  it("gives 1k, 2k and 4k, never enlarging a source, and at least 1k", () => {
    expect(TEXTURE_SIZES).toEqual([1024, 2048, 4096]);
    expect(sizesFor(23059)).toEqual([1024, 2048, 4096]);
    expect(sizesFor(3601)).toEqual([1024, 2048]);
    expect(sizesFor(2048)).toEqual([1024, 2048]);
    expect(sizesFor(800)).toEqual([1024]);
  });
  it("converts sRGB to linear at the ends and at mid grey", () => {
    expect(toLinear(0)).toBe(0);
    expect(toLinear(1)).toBeCloseTo(1, 12);
    expect(toLinear(0.5)).toBeCloseTo(0.214, 3);
  });
  it("weights each row by the area it covers: a bright polar row counts for little, an equatorial row for much", () => {
    const h = 90, w = 4;
    const map = (row: number) => {
      const px = new Uint8Array(w * h);
      for (let x = 0; x < w; x++) px[row * w + x] = 255;
      return meanLinear(px, w, h, 1)[0];
    };
    const pole = map(0), equator = map(44);
    expect(equator / pole).toBeGreaterThan(50);
    // All rows white: exactly 1. A uniform map gives its own value.
    expect(meanLinear(new Uint8Array(w * h * 3).fill(255), w, h, 3)).toEqual([1, 1, 1].map(() => expect.closeTo(1, 12)));
    expect(meanLinear(new Uint8Array(w * h * 3).fill(128), w, h, 3)[1]).toBeCloseTo(toLinear(128 / 255), 12);
  });
  it("finds a luminance percentile by area (V1B-AUDIT B2): a white polar cap counts for little", () => {
    const w = 4, h = 90;
    const px = new Uint8Array(w * h * 3).fill(64);
    // The top two rows white: about 0.03 % of the sphere's area, so under the 99th percentile.
    px.fill(255, 0, 2 * w * 3);
    const grey = toLinear(64 / 255);
    expect(lumQuantileLinear(px, w, h, 3, 0.99)).toBeCloseTo(grey, 3);
    expect(lumQuantileLinear(px, w, h, 3, 1)).toBe(1);
  });
});

describe("V3 D4: the moon maps' build helpers", () => {
  it("toSrgb undoes toLinear on every 8-bit value", () => {
    for (let i = 0; i < 256; i++) expect(Math.round(255 * toSrgb(toLinear(i / 255)))).toBe(i);
  });
  it("rollHalf turns each row by half its width, so the source's 180° lands on the edges and its 0° in the centre", () => {
    // Two rows of four pixels, two channels: longitudes −180, −90, 0, 90 become 0, 90, −180, −90.
    const src = Uint8Array.from([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8]);
    expect([...rollHalf(src, 4, 2, 2)]).toEqual([3, 3, 4, 4, 1, 1, 2, 2, 7, 7, 8, 8, 5, 5, 6, 6]);
    expect([...rollHalf(rollHalf(src, 4, 2, 2), 4, 2, 2)]).toEqual([...src]);
  });
});
