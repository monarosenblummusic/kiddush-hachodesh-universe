/** V3 D3: the relief build's pure parts, and the app's reader of what it writes. */
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { boxWeights, encodeGrey16Png, quantise, rollHalfF } from "./relief-lib.ts";
import { decodeGrey16Png } from "../../apps/web/src/render/heightPng.ts";

const inflate = async (z: Uint8Array) => new Uint8Array(inflateSync(z));

describe("relief-lib (V3 D3)", () => {
  it("boxWeights splits n cells into m by area: each output's weights sum to 1, and every source cell is used whole", () => {
    for (const [n, m] of [[5760, 2048], [46080, 1024], [10, 3], [8, 8]] as const) {
      const ws = boxWeights(n, m);
      const used = new Float64Array(n);
      for (const { first, w } of ws) {
        expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
        w.forEach((x, i) => (used[first + i]! += (x * n) / m));
      }
      for (const u of used) expect(u).toBeCloseTo(1, 9);
    }
  });
  it("writes a 16-bit grey PNG that the app's reader returns exactly, every value", async () => {
    const w = 37;
    const h = 11;
    const q = new Uint16Array(w * h).map((_, i) => (i * 7919 + (i % 5) * 40000) % 65536);
    const back = await decodeGrey16Png(encodeGrey16Png(q, w, h), inflate);
    expect([back.width, back.height]).toEqual([w, h]);
    expect([...back.data]).toEqual([...q]);
  });
  it("quantises heights to whole steps above a base, and refuses one out of range", () => {
    expect([...quantise(Float64Array.from([-100, -92, 0, 15.9]), -100, 8)]).toEqual([0, 1, 13, 14]);
    expect(() => quantise(Float64Array.from([-120]), -100, 8)).toThrow();
  });
  it("rollHalfF turns each row by half its width (a map centred on 180° to one on 0°)", () => {
    expect([...rollHalfF(Float64Array.from([1, 2, 3, 4, 5, 6, 7, 8]), 4, 2)]).toEqual([3, 4, 1, 2, 7, 8, 5, 6]);
  });
});
