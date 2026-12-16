/**
 * Works out the asteroids' places off the main thread (U5 audit S8: 50,000 Kepler solutions took about 14 ms a frame
 * there). Receives the file once, then a date, a row count and a buffer to fill; sends the buffer back.
 */
import { smallBodyPlaces, type SmallBodyFile } from "@khu/ephemeris";

let file: SmallBodyFile | null = null;

self.onmessage = (e: MessageEvent<{ kind: "file"; file: SmallBodyFile } | { kind: "at"; jd: number; n: number; buf: Float64Array }>) => {
  const m = e.data;
  if (m.kind === "file") {
    file = m.file;
    return;
  }
  if (!file) return;
  const out = m.buf.length >= file.count * 3 ? m.buf : new Float64Array(file.count * 3);
  smallBodyPlaces(file, m.jd, m.n, out);
  (self as unknown as Worker).postMessage({ jd: m.jd, n: m.n, buf: out }, [out.buffer]);
};
