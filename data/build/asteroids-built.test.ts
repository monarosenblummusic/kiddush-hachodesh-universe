/**
 * U5 (docs/U5-PLAN.md section 1): the built asteroid files hold what the manifest says; their orbits agree with the
 * body table's Ceres and Vesta; the gaps Jupiter clears are in the data; the belt is mostly empty.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANET_FACTS, SMALL_CLASSES, decodeSmallBodies, position, resonanceAu, smallBodyPlaces } from "../../packages/ephemeris/src/index.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
const binBuf = readFileSync(join(DATA, "smallbodies", "asteroids.bin"));
const jsonText = readFileSync(join(DATA, "smallbodies", "asteroids.json"), "utf8");
const F = decodeSmallBodies(binBuf.buffer.slice(binBuf.byteOffset, binBuf.byteOffset + binBuf.byteLength) as ArrayBuffer);
const info = JSON.parse(jsonText) as {
  counts: Record<string, number>;
  numberedMainBelt: number;
  spacing: { medianNearestKm: number; ofNumbered: number };
  gaps: { fromAu: number; binAu: number; counts: number[] };
  named: { index: number; name: string; cls: string }[];
};
const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: { path: string; sha256: string; bytes: number; count?: number }[] };
const sha = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
const AU_KM = 149_597_870.7;

describe("the asteroid files (U5)", () => {
  it("match the manifest", () => {
    const b = manifest.files.find((f) => f.path === "smallbodies/asteroids.bin")!;
    expect(b.sha256).toBe(sha(binBuf));
    expect(b.bytes).toBe(binBuf.length);
    expect(b.count).toBe(F.count);
    const j = manifest.files.find((f) => f.path === "smallbodies/asteroids.json")!;
    expect(j.sha256).toBe(sha(jsonText));
  });

  it("hold 50,000 bodies, each class in proportion in every tier's prefix", () => {
    expect(F.count).toBe(50_000);
    for (const n of [5_000, 20_000, 50_000]) {
      for (const [k, c] of SMALL_CLASSES.entries()) {
        let got = 0;
        for (let i = 0; i < n; i++) if (F.cls[i] === k) got++;
        const want = (info.counts[c]! * n) / F.count;
        expect(Math.abs(got - want), `${c} in ${n}`).toBeLessThanOrEqual(Math.max(2, want * 0.01));
      }
    }
  });

  it("place Ceres and Vesta where the body table does, within 0.001 AU", () => {
    const P = new Float64Array(F.count * 3);
    const jd = 2461390.5;
    smallBodyPlaces(F, jd, F.count, P);
    for (const id of ["Ceres", "Vesta"] as const) {
      const k = info.named.find((x) => x.name === id)!.index;
      const sun = position("Sun", jd);
      const b = position(id, jd);
      const d = Math.hypot(P[3 * k]! - (b.x - sun.x), P[3 * k + 1]! - (b.y - sun.y), P[3 * k + 2]! - (b.z - sun.z));
      expect(d, id).toBeLessThan(0.001);
    }
  });

  it("show the Kirkwood gaps: at the 3:1, 5:2, 7:3 and 2:1 resonances with Jupiter the count falls below a fifth of its neighbours' (the 7:3 gap, a weaker one, below two fifths)", () => {
    const aJ = (PLANET_FACTS.Jupiter.periKm! + PLANET_FACTS.Jupiter.aphKm!) / 2 / AU_KM;
    const g = info.gaps;
    const binAt = (a: number) => Math.floor((a - g.fromAu) / g.binAu);
    const near = [[3, 1], [5, 2], [7, 3], [2, 1]].map(([p, q]) => resonanceAu(p!, q!, aJ));
    [2.5, 2.825, 2.956, 3.278].forEach((a, i) => expect(near[i]!).toBeCloseTo(a, 2));
    for (const [n, a] of near.entries()) {
      const k = binAt(a);
      const low = Math.min(...g.counts.slice(k - 2, k + 3));
      const around = (g.counts.slice(k - 12, k - 6).reduce((s, x) => s + x, 0) + g.counts.slice(k + 7, k + 13).reduce((s, x) => s + x, 0)) / 12;
      expect(low / around, `gap at ${a.toFixed(2)} AU`).toBeLessThan(n === 2 ? 0.4 : 0.2);
    }
  });

  it("is mostly empty: among the 870,924 numbered main-belt asteroids the median nearest neighbour is millions of km away", () => {
    expect(info.numberedMainBelt).toBe(870_924);
    expect(info.spacing.medianNearestKm).toBeGreaterThan(2_000_000);
    expect(info.spacing.medianNearestKm).toBeLessThan(3_500_000);
  });
});
