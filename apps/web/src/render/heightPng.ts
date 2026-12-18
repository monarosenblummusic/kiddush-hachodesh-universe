/**
 * V3 D3: reads the 16-bit grey PNGs of data/build/relief.ts. A browser's image decoder hands back 8 bits a channel,
 * which would turn heights into terraces, so the file is unpacked here: zlib inflate, then the five PNG row filters.
 * Only what the build writes is read (colour type 0, 16 bits, no interlace); anything else throws.
 */

/** Inflates zlib data: the browser's DecompressionStream, or a test's own. */
export type Inflate = (z: Uint8Array) => Promise<Uint8Array>;

export const browserInflate: Inflate = async (z) => {
  const ds = new DecompressionStream("deflate");
  const out = new Response(new Blob([z as BlobPart]).stream().pipeThrough(ds));
  return new Uint8Array(await out.arrayBuffer());
};

/** The heights as stored (row 0 north), with the image's size. */
export async function decodeGrey16Png(bytes: Uint8Array, inflate: Inflate = browserInflate): Promise<{ data: Uint16Array; width: number; height: number }> {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) if (bytes[i] !== sig[i]) throw new Error("not a PNG");
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 8;
  let width = 0;
  let height = 0;
  const idat: Uint8Array[] = [];
  while (p < bytes.length) {
    const len = dv.getUint32(p);
    const type = String.fromCharCode(bytes[p + 4]!, bytes[p + 5]!, bytes[p + 6]!, bytes[p + 7]!);
    const body = bytes.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") {
      width = dv.getUint32(p + 8);
      height = dv.getUint32(p + 12);
      if (body[8] !== 16 || body[9] !== 0 || body[12] !== 0) throw new Error("not a 16-bit grey PNG without interlace");
    } else if (type === "IDAT") idat.push(body);
    else if (type === "IEND") break;
    p += 12 + len;
  }
  const z = new Uint8Array(idat.reduce((a, b) => a + b.length, 0));
  let o = 0;
  for (const b of idat) {
    z.set(b, o);
    o += b.length;
  }
  const raw = await inflate(z);
  const stride = width * 2;
  if (raw.length < (stride + 1) * height) throw new Error("PNG data too short");
  const cur = new Uint8Array(stride);
  let prev = new Uint8Array(stride);
  const data = new Uint16Array(width * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]!;
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= 2 ? cur[i - 2]! : 0;
      const b = prev[i]!;
      const c = i >= 2 ? prev[i - 2]! : 0;
      let pred = 0;
      if (f === 1) pred = a;
      else if (f === 2) pred = b;
      else if (f === 3) pred = (a + b) >> 1;
      else if (f === 4) {
        const q = a + b - c;
        const pa = Math.abs(q - a);
        const pb = Math.abs(q - b);
        const pc = Math.abs(q - c);
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (f !== 0) throw new Error(`PNG row filter ${f}`);
      cur[i] = (row[i]! + pred) & 0xff;
    }
    for (let x = 0; x < width; x++) data[y * width + x] = (cur[x * 2]! << 8) | cur[x * 2 + 1]!;
    prev = cur.slice();
  }
  return { data, width, height };
}
