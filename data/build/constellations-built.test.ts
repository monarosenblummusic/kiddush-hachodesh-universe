/** U3 item 5: the built constellation lines hold what the manifest says, and their ends are the right stars. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONSTELLATION_IDS } from "../../packages/ephemeris/src/constellation.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
const raw = readFileSync(join(DATA, "constellations.json"), "utf8");
const C = JSON.parse(raw) as { format: string; lines: Record<string, number[][]>; stars: (string | number | null)[][] };
const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: { path: string; sha256?: string; bytes?: number; source?: { licence: string; sha256: string } }[] };
const proper = JSON.parse(readFileSync(join(DATA, "names", "proper.json"), "utf8")) as [number, string, string][];
const idOf = (name: string) => String(proper.find((p) => p[1] === name)![0]);

describe("constellations.json", () => {
  it("matches its manifest entry, with the d3-celestial licence and pin", () => {
    const e = manifest.files.find((f) => f.path === "constellations.json")!;
    expect(e.sha256).toBe(createHash("sha256").update(raw).digest("hex"));
    expect(e.bytes).toBe(Buffer.byteLength(raw));
    expect(e.source?.licence).toBe("BSD 3-Clause");
    expect(e.source?.sha256).toBe("294f66bef5d5cf50b1e17f16d2efa1d97a15131612c68dd935adef6e7373e13c");
  });
  it("has the 88 constellations, every line at least two stars, every index a star", () => {
    expect(C.format).toBe("khu-constellations-1");
    expect(Object.keys(C.lines).sort()).toEqual([...CONSTELLATION_IDS].sort());
    for (const polys of Object.values(C.lines))
      for (const l of polys) {
        expect(l.length).toBeGreaterThanOrEqual(2);
        for (const k of l) expect(C.stars[k]).toBeDefined();
      }
  });
  it.each([
    ["Betelgeuse", "Ori"],
    ["Rigel", "Ori"],
    ["Dubhe", "UMa"],
    ["Alkaid", "UMa"],
    ["Polaris", "UMi"],
    ["Vega", "Lyr"],
  ])("%s is on %s's lines", (name, con) => {
    const k = C.stars.findIndex((s) => s[0] === idOf(name));
    expect(k).toBeGreaterThanOrEqual(0);
    expect(C.lines[con]!.some((l) => l.includes(k))).toBe(true);
  });
  it("a star with no distance is kept as a unit direction that does not move", () => {
    const nd = C.stars.filter((s) => s[1] === null);
    expect(nd.length).toBeGreaterThan(0);
    for (const s of nd) {
      expect(Math.hypot(s[2] as number, s[3] as number, s[4] as number)).toBeCloseTo(1, 6);
      expect([s[5], s[6], s[7], s[8]]).toEqual([0, 0, 0, null]);
    }
  });
});
