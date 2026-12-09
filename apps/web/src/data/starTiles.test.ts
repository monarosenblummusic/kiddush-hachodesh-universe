/**
 * The tile loader (ARCHITECTURE 9.2 "Loading", 11; U3 item 3): at most 4 requests at once, most-needed tile first,
 * within the tier's memory budget, least-recently-wanted tile dropped first, and the home file until the tiles for
 * the present place have arrived.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeTile, wanted } from "@khu/catalog";
import { TILE_BUDGET_BYTES, TileStore, type StarIndex } from "./starTiles.ts";

const DATA = join(import.meta.dirname, "..", "..", "public", "data");
const index = JSON.parse(readFileSync(join(DATA, "stars", "index.json"), "utf8")) as StarIndex;
const disk = (url: string): ArrayBuffer => {
  const b = readFileSync(join(DATA, url.replace(/^\/data\//, "")));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/** A fetch that holds every request until the test lets it go, and records them. */
function heldFetch() {
  const pending: { url: string; resolve: () => void }[] = [];
  const asked: string[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const fetchBytes = (url: string) =>
    new Promise<ArrayBuffer>((resolve) => {
      asked.push(url);
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      pending.push({
        url,
        resolve: () => {
          inFlight--;
          resolve(disk(url));
        },
      });
    });
  const releaseAll = async () => {
    while (pending.length) {
      pending.shift()!.resolve();
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  return { fetchBytes, asked, pending, releaseAll, max: () => maxInFlight };
}

const decode = async (b: ArrayBuffer) => decodeTile(b);

describe("the tile store", () => {
  it("the memory budgets of ARCHITECTURE 11: 8, 16 and 32 MB", () => {
    expect(TILE_BUDGET_BYTES).toEqual({ low: 8 * 2 ** 20, mid: 16 * 2 ** 20, high: 32 * 2 ** 20 });
  });

  it("never more than 4 requests in flight, the most-needed tile asked first", async () => {
    const f = heldFetch();
    const s = new TileStore({ index, fetchBytes: f.fetchBytes, decode, budgetBytes: TILE_BUDGET_BYTES.high });
    s.want([0, 0, 0], 6.5, 0);
    expect(f.asked.length).toBe(4);
    expect(f.asked[0]).toBe("/data/stars/hyg/root.bin");
    await f.releaseAll();
    expect(f.max()).toBeLessThanOrEqual(4);
    const need = wanted(index.sources.hyg!.nodes, [0, 0, 0], 6.5).length + wanted(index.sources.gaia!.nodes, [0, 0, 0], 6.5).length;
    expect(f.asked.length).toBe(need);
    expect(s.ready()).toBe(true);
  });

  it("the stars it hands over are those of the wanted tiles of both catalogues", async () => {
    const f = heldFetch();
    const s = new TileStore({ index, fetchBytes: f.fetchBytes, decode, budgetBytes: TILE_BUDGET_BYTES.high });
    s.want([0, 0, 0], 6.5, 0);
    await f.releaseAll();
    const keys = new Set(s.tiles().map((t) => `${t.sourceName}:${t.key}`));
    for (const k of wanted(index.sources.hyg!.nodes, [0, 0, 0], 6.5)) expect(keys.has(`hyg:${k}`)).toBe(true);
    for (const k of wanted(index.sources.gaia!.nodes, [0, 0, 0], 6.5)) expect(keys.has(`gaia:${k}`)).toBe(true);
  });

  it("not ready while the tiles for the present place are on their way (the home file shows meanwhile)", () => {
    const f = heldFetch();
    const s = new TileStore({ index, fetchBytes: f.fetchBytes, decode, budgetBytes: TILE_BUDGET_BYTES.high });
    s.want([0, 0, 0], 6.5, 0);
    expect(s.ready()).toBe(false);
  });

  it("stays within its budget, dropping the least recently wanted tile first, never a wanted one", async () => {
    const f = heldFetch();
    const budget = 2 * 2 ** 20;
    const s = new TileStore({ index, fetchBytes: f.fetchBytes, decode, budgetBytes: budget });
    s.want([0, 0, 0], 6.5, 0);
    await f.releaseAll();
    const first = new Set(s.loadedKeys());
    // Fly 300 parsecs away: other tiles are wanted, and the oldest unwanted ones go.
    s.want([300, 0, 0], 6.5, 1000);
    await f.releaseAll();
    const wantedNow = new Set(s.wantedKeys());
    for (const k of wantedNow) expect(s.loadedKeys()).toContain(k);
    const bytes = s.loadedBytes();
    // Over the budget only by what is wanted right now.
    expect(bytes <= budget || [...s.loadedKeys()].every((k) => wantedNow.has(k))).toBe(true);
    expect([...first].some((k) => !s.loadedKeys().includes(k))).toBe(true);
  });

  it("a tile that fails to load is asked again on the next want, and does not block the others", async () => {
    let fail = true;
    const asked: string[] = [];
    const s = new TileStore({
      index,
      fetchBytes: async (url) => {
        asked.push(url);
        if (fail && url.endsWith("hyg/root.bin")) throw new Error("network");
        return disk(url);
      },
      decode,
      budgetBytes: TILE_BUDGET_BYTES.high,
    });
    s.want([0, 0, 0], 6.5, 0);
    for (let i = 0; i < 200 && !s.idle(); i++) await new Promise((r) => setTimeout(r, 0));
    expect(s.ready()).toBe(false);
    fail = false;
    s.want([0, 0, 0], 6.5, 100);
    for (let i = 0; i < 200 && !s.idle(); i++) await new Promise((r) => setTimeout(r, 0));
    expect(s.ready()).toBe(true);
    expect(asked.filter((u) => u.endsWith("hyg/root.bin")).length).toBe(2);
  });

  it("without the Gaia catalogue in the index (a paid build), it loads HYG alone", async () => {
    const hygOnly: StarIndex = { ...index, sources: { hyg: index.sources.hyg! } };
    const f = heldFetch();
    const s = new TileStore({ index: hygOnly, fetchBytes: f.fetchBytes, decode, budgetBytes: TILE_BUDGET_BYTES.high });
    s.want([0, 0, 0], 6.5, 0);
    await f.releaseAll();
    expect(f.asked.every((u) => u.includes("/hyg/"))).toBe(true);
    expect(s.ready()).toBe(true);
  });
});
