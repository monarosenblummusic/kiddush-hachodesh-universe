/**
 * V3 D3 (docs/V3-DESIGN.md): the pure parts of the relief build. A reader for the uncompressed, striped GeoTIFFs and
 * ISIS TIFFs the height models come in; a box reduction by area that streams the source a row at a time (Mars's model
 * is 2 GB); and a 16-bit grey PNG writer. The app reads that PNG itself (apps/web/src/render/heightPng.ts), as a
 * browser's own decoder would cut it to 8 bits.
 */
import { closeSync, openSync, readSync } from "node:fs";
import { deflateSync } from "node:zlib";

export type TiffInfo = { width: number; height: number; bits: 16; signed: boolean; rowOffset: (y: number) => number };

/** The layout of an uncompressed, striped, one-band, 16-bit, little-endian classic TIFF. Throws on anything else. */
export function readTiffInfo(path: string): TiffInfo {
  const fd = openSync(path, "r");
  try {
    const read = (pos: number, len: number) => {
      const b = Buffer.alloc(len);
      readSync(fd, b, 0, len, pos);
      return b;
    };
    const head = read(0, 8);
    if (head.toString("latin1", 0, 2) !== "II" || head.readUInt16LE(2) !== 42) throw new Error(`${path}: not a little-endian classic TIFF`);
    const ifd = head.readUInt32LE(4);
    const n = read(ifd, 2).readUInt16LE(0);
    const entries = read(ifd + 2, n * 12);
    const tags = new Map<number, { type: number; count: number; value: Buffer }>();
    for (let i = 0; i < n; i++) {
      const tag = entries.readUInt16LE(i * 12);
      const type = entries.readUInt16LE(i * 12 + 2);
      const count = entries.readUInt32LE(i * 12 + 4);
      const size = ({ 3: 2, 4: 4, 16: 8 } as Record<number, number>)[type] ?? 1;
      const bytes = size * count;
      const value = bytes <= 4 ? entries.subarray(i * 12 + 8, i * 12 + 8 + bytes) : read(entries.readUInt32LE(i * 12 + 8), bytes);
      tags.set(tag, { type, count, value });
    }
    const one = (t: number, dflt?: number): number => {
      const e = tags.get(t);
      if (!e) {
        if (dflt === undefined) throw new Error(`${path}: TIFF tag ${t} missing`);
        return dflt;
      }
      return e.type === 3 ? e.value.readUInt16LE(0) : e.value.readUInt32LE(0);
    };
    const all = (t: number): number[] => {
      const e = tags.get(t)!;
      return Array.from({ length: e.count }, (_, i) => (e.type === 3 ? e.value.readUInt16LE(i * 2) : e.value.readUInt32LE(i * 4)));
    };
    const width = one(256);
    const height = one(257);
    if (one(258) !== 16) throw new Error(`${path}: not 16 bits a sample`);
    if (one(259, 1) !== 1) throw new Error(`${path}: compressed`);
    if (one(277, 1) !== 1) throw new Error(`${path}: more than one band`);
    if (tags.has(322)) throw new Error(`${path}: tiled`);
    const signed = one(339, 1) === 2;
    const rps = one(278, height);
    const offsets = all(273);
    return { width, height, bits: 16, signed, rowOffset: (y) => offsets[Math.floor(y / rps)]! + (y % rps) * width * 2 };
  } finally {
    closeSync(fd);
  }
}

/** The weights by which source cells [0, n) fall into `m` equal output cells: for each output cell, its first cell and weights summing to 1. */
export function boxWeights(n: number, m: number): { first: number; w: number[] }[] {
  const out: { first: number; w: number[] }[] = [];
  const k = n / m;
  for (let j = 0; j < m; j++) {
    const a = j * k;
    const b = (j + 1) * k;
    const first = Math.floor(a);
    const w: number[] = [];
    for (let i = first; i < Math.ceil(b - 1e-9); i++) w.push((Math.min(b, i + 1) - Math.max(a, i)) / k);
    out.push({ first, w });
  }
  return out;
}

/**
 * Reduces a TIFF of heights to `w × h` by area (a box filter; heights are averaged, not resampled), streaming one source
 * row at a time. `toMetres` turns a stored value into metres; `noData` values are left out of the means. Returns
 * metres, row 0 north.
 */
export function reduceHeights(path: string, info: TiffInfo, w: number, h: number, toMetres: (v: number) => number, noData?: number): Float64Array {
  const cols = boxWeights(info.width, w);
  const rows = boxWeights(info.height, h);
  const sum = new Float64Array(w * h);
  const wsum = new Float64Array(w * h);
  // For each source row, the output rows it feeds and with what weight.
  const feeds: { j: number; wt: number }[][] = Array.from({ length: info.height }, () => []);
  rows.forEach(({ first, w: ws }, j) => ws.forEach((wt, i) => feeds[first + i]!.push({ j, wt })));
  const fd = openSync(path, "r");
  const buf = Buffer.alloc(info.width * 2);
  const rowSum = new Float64Array(w);
  const rowW = new Float64Array(w);
  try {
    for (let y = 0; y < info.height; y++) {
      readSync(fd, buf, 0, buf.length, info.rowOffset(y));
      rowSum.fill(0);
      rowW.fill(0);
      for (let x = 0; x < w; x++) {
        const { first, w: ws } = cols[x]!;
        for (let i = 0; i < ws.length; i++) {
          const raw = info.signed ? buf.readInt16LE((first + i) * 2) : buf.readUInt16LE((first + i) * 2);
          if (raw === noData) continue;
          rowSum[x]! += ws[i]! * toMetres(raw);
          rowW[x]! += ws[i]!;
        }
      }
      for (const { j, wt } of feeds[y]!) {
        const o = j * w;
        for (let x = 0; x < w; x++) {
          sum[o + x]! += wt * rowSum[x]!;
          wsum[o + x]! += wt * rowW[x]!;
        }
      }
    }
  } finally {
    closeSync(fd);
  }
  const out = new Float64Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = wsum[i]! > 0 ? sum[i]! / wsum[i]! : NaN;
  return out;
}

/** Each row turned by half its width (a map centred on 180° to one centred on 0°). */
export function rollHalfF(a: Float64Array, w: number, h: number): Float64Array {
  const out = new Float64Array(a.length);
  const half = Math.floor(w / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + ((x + w - half) % w)] = a[y * w + x]!;
  return out;
}

/** Heights in metres as 16-bit steps: value = round((h − base) / step). Throws if any height falls outside 0…65535. */
export function quantise(m: Float64Array, base: number, step: number): Uint16Array {
  const q = new Uint16Array(m.length);
  for (let i = 0; i < m.length; i++) {
    const v = Math.round((m[i]! - base) / step);
    if (!(v >= 0 && v <= 65535)) throw new Error(`height ${m[i]} m outside the range from ${base} m in steps of ${step} m`);
    q[i] = v;
  }
  return q;
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (b: Uint8Array): number => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "latin1");
  out.set(data, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** A 16-bit grey PNG (colour type 0), rows filtered with Paeth, which suits smooth heights. */
export function encodeGrey16Png(q: Uint16Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 16;
  ihdr[9] = 0;
  const stride = w * 2;
  const raw = Buffer.alloc((stride + 1) * h);
  const row = Buffer.alloc(stride);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) row.writeUInt16BE(q[y * w + x]!, x * 2);
    const o = y * (stride + 1);
    raw[o] = 4;
    for (let i = 0; i < stride; i++) {
      const a = i >= 2 ? row[i - 2]! : 0;
      const b = prev[i]!;
      const c = i >= 2 ? prev[i - 2]! : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      raw[o + 1 + i] = (row[i]! - pred) & 0xff;
    }
    prev = Buffer.from(row);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", new Uint8Array(0))]);
}
