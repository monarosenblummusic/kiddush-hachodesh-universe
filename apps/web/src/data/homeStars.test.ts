import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decodeHome, homeSky } from "./homeStars.ts";

const DATA = new URL("../../public/data/", import.meta.url);
const file = readFileSync(new URL("stars/home.bin", DATA));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
const manifest = JSON.parse(readFileSync(new URL("manifest.json", DATA), "utf8")) as {
  files: { path: string; sha256: string; count: number; unknownDistance: number; source: { name: string; version: string; licence: string; sha256: string } }[];
};
const DEG = Math.PI / 180;

describe("the home star file, as built (ARCHITECTURE 9.2)", () => {
  const home = decodeHome(bytes);

  it("holds the 8,920 stars of HYG v4.1 at magnitude 6.5 or brighter, 206 of them without a distance, in 285 KB", () => {
    expect(home.nKnown + home.nUnknown).toBe(8920);
    expect(home.nUnknown).toBe(206);
    expect(file.byteLength).toBe(16 + 8920 * 32);
  });

  it("matches its manifest entry: hash, counts, source and licence", () => {
    const entry = manifest.files.find((f) => f.path === "stars/home.bin")!;
    expect(entry.sha256).toBe(createHash("sha256").update(file).digest("hex"));
    expect(entry.count).toBe(8920);
    expect(entry.unknownDistance).toBe(206);
    expect(entry.source.name).toBe("HYG database");
    expect(entry.source.version).toBe("4.1");
    expect(entry.source.licence).toBe("CC BY-SA 4.0");
  });

  it("from the Sun: Sirius first, at magnitude −1.44, ecliptic latitude −39.6°", () => {
    const sky = homeSky(home, { x: 0, y: 0, z: 0 });
    expect(sky.mag[0]).toBeCloseTo(-1.44, 2);
    expect(Math.asin(sky.dir[2]!) / DEG).toBeCloseTo(-39.6, 1);
  });

  it("from the Sun every star is magnitude 6.5 or brighter, brightest first within each part", () => {
    const sky = homeSky(home, { x: 0, y: 0, z: 0 });
    for (let i = 0; i < home.nKnown + home.nUnknown; i++) {
      expect(sky.mag[i]!).toBeLessThanOrEqual(6.5 + 0.005);
      const d = Math.hypot(sky.dir[3 * i]!, sky.dir[3 * i + 1]!, sky.dir[3 * i + 2]!);
      expect(Math.abs(d - 1)).toBeLessThan(1e-5);
    }
    for (let i = 1; i < home.nKnown; i++) expect(sky.mag[i]!).toBeGreaterThanOrEqual(sky.mag[i - 1]! - 0.005);
  });

  it("stars without a distance fade out between 1 and 10 parsecs from the Sun", () => {
    const at = (pc: number) => homeSky(home, { x: pc, y: 0, z: 0 }).alpha[home.nKnown]!;
    expect(at(0)).toBe(1);
    expect(at(1)).toBe(1);
    expect(at(5)).toBeGreaterThan(0);
    expect(at(5)).toBeLessThan(1);
    expect(at(10)).toBe(0);
  });

  it("seen from 2 parsecs toward Sirius, Sirius grows brighter by the inverse square", () => {
    const s0 = homeSky(home, { x: 0, y: 0, z: 0 });
    const d = [s0.dir[0]!, s0.dir[1]!, s0.dir[2]!];
    const s1 = homeSky(home, { x: 2 * d[0]!, y: 2 * d[1]!, z: 2 * d[2]! });
    expect(s1.mag[0]! - s0.mag[0]!).toBeCloseTo(5 * Math.log10(0.6371 / 2.6371), 2);
  });
});
