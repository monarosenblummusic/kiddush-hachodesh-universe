/**
 * The star tile loader (ARCHITECTURE 9.2 "Loading", 11; U3 item 3). It asks for the tiles a view needs, at most
 * 4 at once, most-needed first; decodes them (in a Web Worker in the browser); keeps them within the tier's memory
 * budget, dropping the least-recently-wanted tile first and never one that is wanted now. Until every tile for the
 * present place has arrived it is not `ready()`, and the Stars layer keeps drawing the home file.
 */
import { decodeTile, wanted, type IndexNode, type Tile } from "@khu/catalog";
import type { Vec3 } from "@khu/sky";

export const TILE_BUDGET_BYTES = { low: 8 * 2 ** 20, mid: 16 * 2 ** 20, high: 32 * 2 ** 20 } as const;
export const MAX_IN_FLIGHT = 4;
export const INDEX_URL = "/data/stars/index.json";

export type StarIndex = {
  version: number;
  capacity: number;
  sources: Record<string, { dir: string; code: number; nonCommercial?: boolean; nodes: (IndexNode & { bytes: number; sha256: string })[] }>;
};

export type LoadedTile = Tile & { sourceName: string; bytes: number };

type Opts = {
  index: StarIndex;
  fetchBytes: (url: string) => Promise<ArrayBuffer>;
  decode?: (buf: ArrayBuffer) => Promise<Tile>;
  budgetBytes: number;
  maxInFlight?: number;
  base?: string;
  onChange?: () => void;
};

const fileOf = (key: string) => (key === "" ? "root" : key);

export class TileStore {
  private readonly loaded = new Map<string, LoadedTile>();
  private readonly lastWanted = new Map<string, number>();
  private readonly inFlight = new Set<string>();
  private queue: string[] = [];
  private current: string[] = [];
  /** Changes whenever the set of loaded tiles changes. */
  version = 0;

  constructor(private readonly o: Opts) {}

  /** The tiles a view at `observerPc` (LOCAL) to `limitMag` needs, from every catalogue in the index. */
  want(observerPc: Vec3, limitMag: number, nowMs: number): void {
    const keys: { id: string; need: number }[] = [];
    let order = 0;
    // Interleave the catalogues by need: each source's list is already most-needed first.
    const lists = Object.entries(this.o.index.sources).map(([name, src]) => wanted(src.nodes, observerPc, limitMag).map((k) => `${name}:${k}`));
    const longest = Math.max(0, ...lists.map((l) => l.length));
    for (let i = 0; i < longest; i++) for (const l of lists) if (l[i] !== undefined) keys.push({ id: l[i]!, need: order++ });
    this.current = keys.map((k) => k.id);
    for (const k of this.current) this.lastWanted.set(k, nowMs);
    this.queue = this.current.filter((k) => !this.loaded.has(k) && !this.inFlight.has(k));
    this.evict();
    this.pump();
  }

  private pump(): void {
    const max = this.o.maxInFlight ?? MAX_IN_FLIGHT;
    while (this.inFlight.size < max && this.queue.length) {
      const id = this.queue.shift()!;
      if (this.loaded.has(id) || this.inFlight.has(id)) continue;
      this.inFlight.add(id);
      const [source, key] = id.split(":") as [string, string];
      const src = this.o.index.sources[source]!;
      const url = `${this.o.base ?? "/data/"}${src.dir.replace(/^stars\//, "stars/")}/${fileOf(key)}.bin`;
      this.o
        .fetchBytes(url)
        .then(async (buf) => {
          const t = await (this.o.decode ?? (async (b: ArrayBuffer) => decodeTile(b)))(buf);
          this.loaded.set(id, { ...t, sourceName: source, bytes: buf.byteLength });
          this.version++;
          this.evict();
          this.o.onChange?.();
        })
        .catch(() => {
          // Left for the next want() to ask again.
        })
        .finally(() => {
          this.inFlight.delete(id);
          this.pump();
        });
    }
  }

  private evict(): void {
    const now = new Set(this.current);
    let bytes = this.loadedBytes();
    if (bytes <= this.o.budgetBytes) return;
    const old = [...this.loaded.keys()].filter((k) => !now.has(k)).sort((a, b) => (this.lastWanted.get(a) ?? 0) - (this.lastWanted.get(b) ?? 0));
    for (const k of old) {
      if (bytes <= this.o.budgetBytes) break;
      bytes -= this.loaded.get(k)!.bytes;
      this.loaded.delete(k);
      this.version++;
    }
  }

  /** Every wanted tile has arrived. */
  ready(): boolean {
    return this.current.length > 0 && this.current.every((k) => this.loaded.has(k));
  }
  /** Nothing in flight and nothing queued. */
  idle(): boolean {
    return this.inFlight.size === 0 && this.queue.length === 0;
  }
  /** The loaded tiles that are wanted now. */
  tiles(): LoadedTile[] {
    return this.current.map((k) => this.loaded.get(k)).filter((t): t is LoadedTile => t !== undefined);
  }
  loadedKeys(): string[] {
    return [...this.loaded.keys()];
  }
  wantedKeys(): string[] {
    return [...this.current];
  }
  loadedBytes(): number {
    let b = 0;
    for (const t of this.loaded.values()) b += t.bytes;
    return b;
  }
}

/** The browser's decoder: a Web Worker when there is one, else inline. */
export function workerDecoder(): (buf: ArrayBuffer) => Promise<Tile> {
  if (typeof Worker === "undefined") return async (b) => decodeTile(b);
  const worker = new Worker(new URL("./tileWorker.ts", import.meta.url), { type: "module" });
  let next = 0;
  const waiting = new Map<number, (t: Tile) => void>();
  worker.onmessage = (e: MessageEvent<{ n: number; tile: Omit<Tile, "id"> & { ids: Uint32Array } }>) => {
    const { n, tile } = e.data;
    const ids = tile.ids;
    waiting.get(n)?.({ ...tile, id: (i: number) => (BigInt(ids[2 * i + 1]!) << 32n) | BigInt(ids[2 * i]!) });
    waiting.delete(n);
  };
  return (buf) =>
    new Promise((resolve) => {
      const n = next++;
      waiting.set(n, resolve);
      worker.postMessage({ n, buf }, [buf]);
    });
}

let indexPromise: Promise<StarIndex> | null = null;
export function loadStarIndex(): Promise<StarIndex> {
  indexPromise ??= fetch(INDEX_URL).then((r) => {
    if (!r.ok) throw new Error(`star index: ${r.status}`);
    return r.json() as Promise<StarIndex>;
  });
  return indexPromise;
}
