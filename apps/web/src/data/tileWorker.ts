/** Decodes star tiles off the main thread (ARCHITECTURE 9.2). The ids travel as a Uint32Array of low and high halves. */
import { decodeTile } from "@khu/catalog";

self.onmessage = (e: MessageEvent<{ n: number; buf: ArrayBuffer }>) => {
  const { n, buf } = e.data;
  const t = decodeTile(buf);
  const ids = new Uint32Array(buf, 64 + t.count * 32, t.count * 2).slice();
  const { id: _id, ...rest } = t;
  (self as unknown as Worker).postMessage({ n, tile: { ...rest, ids } }, [rest.pos.buffer, rest.vel.buffer, rest.absMag.buffer, rest.bv.buffer, ids.buffer]);
};
