/**
 * V3 D3: the built height maps are what the manifest says, within their own download budget, and put known places at
 * their known heights (so the reduction, the scale and the centring are right).
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { decodeGrey16Png } from "../../apps/web/src/render/heightPng.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
type Row = { path: string; bytes: number; sha256: string; map: string; body: string; kind: string; size: number; tag: string; stepM: number; baseM: number; source: { licence: string; credit: string } };
const rows = (JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: Row[] }).files.filter((f) => f.path.startsWith("relief/"));
const index = JSON.parse(readFileSync(join(DATA, "relief.json"), "utf8")) as { format: string; maps: Record<string, { body: string; sizes: number[]; stepM: number; baseM: number }> };

async function heightAt(map: string, latDeg: number, lonEDeg: number): Promise<number> {
  const r = index.maps[map]!;
  const { data, width: w, height: h } = await decodeGrey16Png(new Uint8Array(readFileSync(join(DATA, "relief", `${map}-1k.png`))), async (z) => new Uint8Array(inflateSync(z)));
  const x = Math.floor((0.5 + lonEDeg / 360) * w);
  const y = Math.floor((0.5 - latDeg / 180) * h);
  return r.baseM + data[y * w + x]! * r.stepM;
}

describe("height maps (V3 D3)", () => {
  it("every file on disk is in the manifest with its hash, and each of the Moon, Mars and Mercury has 1k and 2k", () => {
    expect(rows.map((r) => r.path.slice("relief/".length)).sort()).toEqual(readdirSync(join(DATA, "relief")).sort());
    for (const r of rows) {
      const b = readFileSync(join(DATA, r.path));
      expect(b.length, r.path).toBe(r.bytes);
      expect(createHash("sha256").update(b).digest("hex"), r.path).toBe(r.sha256);
      expect(r.kind).toBe("height");
      expect(r.tag).toBe("Real data");
      expect(r.source.licence, r.path).toMatch(/public domain/);
      expect(r.source.credit.length, r.path).toBeGreaterThan(20);
    }
    for (const m of ["moon-height", "mars-height", "mercury-height"]) {
      expect(index.format).toBe("khu-relief-1");
      expect(index.maps[m]!.body).toBe(m === "moon-height" ? "Moon" : m === "mars-height" ? "Mars" : "Mercury");
      for (const r of rows.filter((r) => r.map === m)) expect([r.stepM, r.baseM]).toEqual([index.maps[m]!.stepM, index.maps[m]!.baseM]);
      expect(index.maps[m]!.sizes).toEqual([1024, 2048]);
      expect(rows.filter((r) => r.map === m).map((r) => r.size).sort()).toEqual([1024, 2048]);
    }
  });
  it("stays within its own budget: 1k under 700 KB each, all under 8 MB", () => {
    for (const r of rows) if (r.size === 1024) expect(r.bytes, r.path).toBeLessThan(700 * 1024);
    expect(rows.reduce((a, r) => a + r.bytes, 0)).toBeLessThan(8e6);
  });
  it("puts known places at their known heights, within a 1k texel's averaging", async () => {
    // The Moon (LOLA, above 1,737.4 km): the Selenean summit near 5.4° N 158.6° W, about 10.8 km; South Pole–Aitken's floor, below −6 km.
    expect(await heightAt("moon-height", 5.4, -158.6)).toBeGreaterThan(8500);
    expect(await heightAt("moon-height", -53, -169)).toBeLessThan(-5000);
    // Mars (MOLA, above the areoid): Olympus Mons 18.65° N 226.2° E, 21.9 km at its summit; Hellas's floor 42.4° S 70.5° E, about −7 km.
    expect(await heightAt("mars-height", 18.65, -133.8)).toBeGreaterThan(17000);
    expect(await heightAt("mars-height", -42.4, 70.5)).toBeLessThan(-5000);
    // Mercury (MESSENGER, above 2,439.4 km; the source is centred on 180°): Rachmaninoff basin 27.6° N 57.6° E holds its
    // lowest ground, about −5.4 km. Read at 57.6° W it would be 0 to 2 km; so this checks the half turn too.
    expect(await heightAt("mercury-height", 27.6, 57.6)).toBeLessThan(-4500);
    expect(await heightAt("mercury-height", 27.6, -57.6)).toBeGreaterThan(-3000);
  });
});
