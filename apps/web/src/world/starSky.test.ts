/**
 * The star sky from any point (ARCHITECTURE 4.3 layer 4, 9.2; U3 item 4): which stars show, how bright and in which
 * direction, seen from the observer's true position; stars without a distance fading out; the Sun as a star from
 * outside its own system; the cap of ARCHITECTURE 11; picking a star; the star card's facts.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeTile, type Tile } from "@khu/catalog";
import { apparentMagnitude, bvToTemperature, starRadius, starRadiusTag, PC_LY } from "@khu/sky";
import journeys from "../../../../docs/reference/journeys-numbers.json";
import { decodeHome, unknownFade } from "../data/homeStars.ts";
import { starPoint } from "./sky.ts";
import { STAR_CAP, hiddenNoDistance, pickStar, starCard, tileSky, SUN_STAR } from "./starSky.ts";

const DATA = join(import.meta.dirname, "..", "..", "public", "data");
const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const index = JSON.parse(readFileSync(join(DATA, "stars", "index.json"), "utf8")) as { sources: Record<string, { dir: string; nodes: { key: string }[] }> };
const TILES: (Tile & { sourceName: string })[] = [];
for (const [name, src] of Object.entries(index.sources))
  for (const n of src.nodes) TILES.push({ ...decodeTile(ab(readFileSync(join(DATA, src.dir, `${n.key === "" ? "root" : n.key}.bin`)))), sourceName: name });
const NODIST = decodeHome(ab(readFileSync(join(DATA, "stars", "nodist.bin"))));
const J2000 = 2451545;
type Num = { id: string; value: unknown; tolerance: unknown };
const numbers = new Map((journeys as unknown as { numbers: Num[] }).numbers.map((n) => [n.id, n]));

describe("the star sky from any point", () => {
  it("from the Sun to 6.5: HYG's naked-eye sky, brightest first, Sirius first at −1.44", () => {
    const sky = tileSky(TILES, NODIST, [0, 0, 0], J2000, 6.5, STAR_CAP.high);
    expect(sky.count).toBeGreaterThan(8600);
    expect(sky.mag[0]).toBeCloseTo(-1.44, 2);
    for (let i = 1; i < sky.count; i++) if (sky.alpha[i] === 1 && sky.alpha[i - 1] === 1 && sky.ref[i] && sky.ref[i - 1]) expect(sky.mag[i]!).toBeGreaterThanOrEqual(sky.mag[i - 1]! - 1e-6);
  });
  it("from Alpha Centauri: the Sun is a star of magnitude 0.44 in the sky (STAR-02), Sirius −1.22 (STAR-05)", () => {
    const acen = [-0.495203, -0.414084, -1.156625] as const; // HYG's equatorial x, y, z of Rigil Kentaurus…
    // …in the tiles' ecliptic axes:
    const e = (23.4392911 * Math.PI) / 180;
    const obs: [number, number, number] = [acen[0], Math.cos(e) * acen[1] + Math.sin(e) * acen[2], -Math.sin(e) * acen[1] + Math.cos(e) * acen[2]];
    const off: [number, number, number] = [obs[0] + 1e-4, obs[1], obs[2]];
    const sky = tileSky(TILES, NODIST, off, J2000, 6.5, STAR_CAP.high);
    const sun = sky.ref.findIndex((r) => r?.source === "sun");
    expect(sun).toBeGreaterThanOrEqual(0);
    expect(sky.mag[sun]).toBeCloseTo(apparentMagnitude(4.83, [0, 0, 0], off), 3);
    expect(Math.abs(sky.mag[sun]! - 0.44)).toBeLessThan(0.02);
    const sirius = sky.ref.findIndex((r) => r?.source === "hyg" && r.id === 32263n);
    expect(Math.abs(sky.mag[sirius]! - -1.22)).toBeLessThan(0.03);
  });
  it("the Sun is not a star while you are inside its system (15,000 AU)", () => {
    const sky = tileSky(TILES, NODIST, [0.01, 0, 0], J2000, 6.5, STAR_CAP.high);
    expect(sky.ref.some((r) => r?.source === "sun")).toBe(false);
    expect(SUN_STAR.absMag).toBe(4.83);
    expect(SUN_STAR.bv).toBe(0.656);
  });
  it("never more stars than the tier allows (20,000, 60,000, 120,000), the brightest kept", () => {
    expect(STAR_CAP).toEqual({ low: 20000, mid: 60000, high: 120000 });
    const sky = tileSky(TILES, NODIST, [0, 0, 0], J2000, 12, STAR_CAP.low);
    expect(sky.count).toBeLessThanOrEqual(20000);
    const all = tileSky(TILES, NODIST, [0, 0, 0], J2000, 12, 10_000_000);
    const faintestKept = Math.max(...Array.from(sky.mag.subarray(0, sky.count)).filter((_, i) => sky.ref[i]));
    const brighterLeftOut = Array.from(all.mag.subarray(0, all.count)).filter((m, i) => all.ref[i] && m < faintestKept - 1e-6).length;
    expect(brighterLeftOut).toBeLessThanOrEqual(sky.count);
  });
  it("stars move with time: Barnard's Star 2,000 years on is brighter and has moved", () => {
    const now = tileSky(TILES, NODIST, [0, 0, 0], J2000, 10, STAR_CAP.high);
    const later = tileSky(TILES, NODIST, [0, 0, 0], J2000 + 2000 * 365.25, 10, STAR_CAP.high);
    const i = now.ref.findIndex((r) => r?.source === "hyg" && r.id === 87665n);
    const j = later.ref.findIndex((r) => r?.source === "hyg" && r.id === 87665n);
    expect(later.mag[j]!).toBeLessThan(now.mag[i]!);
    const dot = now.dir[3 * i]! * later.dir[3 * j]! + now.dir[3 * i + 1]! * later.dir[3 * j + 1]! + now.dir[3 * i + 2]! * later.dir[3 * j + 2]!;
    expect((Math.acos(Math.min(1, dot)) * 180) / Math.PI).toBeGreaterThan(5);
  });
});

describe("stars without a measured distance (ARCHITECTURE 9.2)", () => {
  it("drawn fully within 1 pc of the Sun, gone by 10 pc, and the HUD counts them while hidden", () => {
    const home = tileSky(TILES, NODIST, [0, 0, 0], J2000, 6.5, STAR_CAP.high);
    const k = home.ref.findIndex((r) => r === null);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(home.alpha[k]).toBe(1);
    expect(hiddenNoDistance(NODIST, [0, 0, 0], 6.5)).toBe(0);
    const far = tileSky(TILES, NODIST, [10, 0, 0], J2000, 6.5, STAR_CAP.high);
    expect(far.ref.some((r) => r === null)).toBe(false);
    // 206 of HYG's stars to 6.5 have no distance (ARCHITECTURE 9.2).
    expect(hiddenNoDistance(NODIST, [10, 0, 0], 6.5)).toBe(206);
    // Part way through the fade a star is hidden only once its faded light no longer shows (the layer's own
    // test: alpha above 0.02); bright ones still show at 3 pc, none is hidden at 1 pc.
    const at3 = hiddenNoDistance(NODIST, [3, 0, 0], 6.5);
    let brute = 0;
    const f3 = unknownFade(3);
    for (let j = 0; j < NODIST.nUnknown; j++) {
      const m = NODIST.unknown[j * 8 + 6]!;
      if (m <= 6.5 && starPoint(m, 6.5).alpha * f3 <= 0.02) brute++;
    }
    expect(at3).toBe(brute);
    expect(at3).toBeGreaterThan(0);
    expect(at3).toBeLessThan(206);
    expect(hiddenNoDistance(NODIST, [1, 0, 0], 6.5)).toBe(0);
  });
});

describe("picking a star", () => {
  it("a tap on Sirius's direction picks Sirius; a tap in empty sky picks nothing", () => {
    const sky = tileSky(TILES, NODIST, [0, 0, 0], J2000, 6.5, STAR_CAP.high);
    const i = sky.ref.findIndex((r) => r?.id === 32263n);
    const ray = { x: sky.dir[3 * i]!, y: sky.dir[3 * i + 1]!, z: sky.dir[3 * i + 2]! };
    expect(pickStar(sky, ray, 0.01)?.id).toBe(32263n);
    // A tap 0.3° off Sirius still picks it, being the brightest within reach.
    const off = { x: ray.x + 0.005, y: ray.y, z: ray.z };
    expect(pickStar(sky, off, 0.01)?.id).toBe(32263n);
    expect(pickStar(sky, { x: 0, y: 0, z: 1 }, 0.0001)).toBeNull();
  });
});

describe("the star card (JOURNEYS 'Star card')", () => {
  it("Sirius from home: 8.6 light-years; colour index 0.009; about 10,010 K; magnitude −1.44 [F7-sirius-card]", () => {
    const sky = tileSky(TILES, NODIST, [0, 0, 0], J2000, 6.5, STAR_CAP.high);
    const r = sky.ref.find((x) => x?.id === 32263n)!;
    const c = starCard(r, [0, 0, 0], J2000);
    const n = numbers.get("F7-sirius-card");
    expect(n, "F7-sirius-card in journeys-numbers.json").toBeDefined();
    expect(c.distanceLy).toBeCloseTo(2.6371 * PC_LY, 2);
    expect(Math.round(c.distanceLy * 10) / 10).toBe(8.6);
    expect(c.bv).toBeCloseTo(0.009, 3);
    expect(Math.round(c.temperatureK / 10) * 10).toBe(10010);
    expect(c.magHere).toBeCloseTo(-1.44, 2);
    expect(c.magHome).toBeCloseTo(-1.44, 2);
    expect(c.lightAgeYears).toBeCloseTo(c.distanceLy, 9);
    expect(c.radiusSun).toBeCloseTo(starRadius(1.454, 0.009), 3);
    expect(c.radiusTag).toBe(starRadiusTag(1.454, 0.009));
  });
  it("the Sun on the same card: colour index 0.656, about 5,757 K [F7-sun-card]", () => {
    const c = starCard(SUN_STAR, [-0.495, -0.84, -0.897], J2000);
    expect(numbers.get("F7-sun-card")).toBeDefined();
    expect(c.bv).toBe(0.656);
    expect(Math.round(c.temperatureK)).toBe(Math.round(bvToTemperature(0.656)));
    expect(Math.abs(c.temperatureK - 5757)).toBeLessThan(1);
    expect(c.magHome).toBeNull();
  });
});
