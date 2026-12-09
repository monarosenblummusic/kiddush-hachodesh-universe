/**
 * packages/catalog (ARCHITECTURE 9.2, 12.5 U3 item 2): the octree, the "wanted" rule, the tile format and the
 * duplicate match. Pure: no network, no files.
 */
import { describe, expect, it } from "vitest";
import {
  ROOT_SIZE_PC,
  FAR_KEY,
  SOURCE_GAIA,
  SOURCE_HYG,
  buildOctree,
  childKey,
  decodeTile,
  encodeTile,
  matchDuplicates,
  nodeBox,
  nodeNeed,
  minDistanceToBox,
  wanted,
  type CatStar,
  type IndexNode,
} from "./index.ts";
import { apparentMagnitude, type Vec3 } from "@khu/sky";

/** A small seeded generator so every run builds the same sky. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function fakeSky(n: number, seed = 1): CatStar[] {
  const r = rng(seed);
  const out: CatStar[] = [];
  for (let i = 0; i < n; i++) {
    // Denser near the Sun, as the real catalogue is; a few beyond the root cube.
    const d = i % 500 === 0 ? 1500 + 3000 * r() : 900 * r() ** 2;
    const u = 2 * r() - 1;
    const ph = 2 * Math.PI * r();
    const s = Math.sqrt(1 - u * u);
    out.push({
      id: i + 1,
      pos: [d * s * Math.cos(ph), d * s * Math.sin(ph), d * u],
      vel: [(r() - 0.5) * 1e-4, (r() - 0.5) * 1e-4, (r() - 0.5) * 1e-4],
      absMag: -6 + 22 * r(),
      bv: -0.3 + 2.2 * r(),
    });
  }
  return out;
}

function indexOf(stars: CatStar[], capacity: number): { nodes: IndexNode[]; tiles: Map<string, CatStar[]> } {
  const tree = buildOctree(stars, capacity);
  const nodes: IndexNode[] = [];
  const tiles = new Map<string, CatStar[]>();
  for (const n of tree) {
    const list = n.stars;
    tiles.set(n.key, list);
    nodes.push({ key: n.key, count: list.length, brightest: list[0]!.absMag, faintest: list[list.length - 1]!.absMag });
  }
  return { nodes, tiles };
}

describe("the octree", () => {
  it("the root is a cube 2,048 parsecs wide centred on the Sun; children halve it", () => {
    expect(ROOT_SIZE_PC).toBe(2048);
    expect(nodeBox("")).toEqual({ centre: [0, 0, 0], half: 1024 });
    expect(nodeBox("7")).toEqual({ centre: [512, 512, 512], half: 512 });
    expect(nodeBox("0")).toEqual({ centre: [-512, -512, -512], half: 512 });
    expect(nodeBox("70")).toEqual({ centre: [256, 256, 256], half: 256 });
    expect(childKey("", [1, -1, 1])).toBe("5");
  });
  it("every star lands in exactly one node, each node holds at most `capacity`, brightest in itself first", () => {
    const stars = fakeSky(20_000);
    const tree = buildOctree(stars, 512);
    const seen = new Set<number | bigint>();
    for (const n of tree) {
      if (n.key !== FAR_KEY) expect(n.stars.length).toBeLessThanOrEqual(512);
      for (let i = 1; i < n.stars.length; i++) expect(n.stars[i]!.absMag).toBeGreaterThanOrEqual(n.stars[i - 1]!.absMag);
      for (const s of n.stars) {
        expect(seen.has(s.id)).toBe(false);
        seen.add(s.id);
      }
    }
    expect(seen.size).toBe(stars.length);
  });
  it("a node's stars are inside its cube; stars beyond the root cube go to the far node", () => {
    const tree = buildOctree(fakeSky(20_000), 512);
    const far = tree.find((n) => n.key === FAR_KEY)!;
    const outside = (s: CatStar) => Math.max(...s.pos.map(Math.abs)) > 1024;
    expect(far.stars.length).toBeGreaterThan(10);
    for (const s of far.stars) expect(outside(s)).toBe(true);
    for (const n of tree) if (n.key !== FAR_KEY) for (const s of n.stars) expect(outside(s)).toBe(false);
    for (const n of tree) {
      if (n.key === FAR_KEY) continue;
      const { centre, half } = nodeBox(n.key);
      for (const s of n.stars) for (let k = 0; k < 3; k++) expect(Math.abs(s.pos[k]! - centre[k]!)).toBeLessThanOrEqual(half + 1e-9);
    }
  });
  it("no child holds a star brighter in itself than the faintest of its parent", () => {
    const tree = buildOctree(fakeSky(20_000), 512);
    const byKey = new Map(tree.map((n) => [n.key, n]));
    for (const n of tree) {
      if (n.key === "" || n.key === FAR_KEY) continue;
      const parent = byKey.get(n.key.slice(0, -1))!;
      expect(parent.stars.length).toBeGreaterThanOrEqual(512);
      expect(n.stars[0]!.absMag).toBeGreaterThanOrEqual(parent.stars[parent.stars.length - 1]!.absMag);
    }
  });
});

describe("bad rows", () => {
  it("a star without a magnitude or a position stops the build (a NaN would break the brightness order)", () => {
    expect(() => buildOctree([{ id: 1, pos: [0, 0, 0], vel: [0, 0, 0], absMag: Number.NaN, bv: 0 }], 4)).toThrow();
    expect(() => buildOctree([{ id: 1, pos: [Number.NaN, 0, 0], vel: [0, 0, 0], absMag: 1, bv: 0 }], 4)).toThrow();
  });
});

describe("which tiles a view needs (the wanted rule)", () => {
  it("nearest distance to a box is 0 inside and the straight gap outside", () => {
    expect(minDistanceToBox([1, 2, 3], [0, 0, 0], 10)).toBe(0);
    expect(minDistanceToBox([13, 0, 0], [0, 0, 0], 10)).toBe(3);
    expect(minDistanceToBox([13, 14, 0], [0, 0, 0], 10)).toBe(5);
  });
  const stars = fakeSky(30_000, 7);
  const { nodes, tiles } = indexOf(stars, 512);
  const views: [Vec3, number][] = [
    [[0, 0, 0], 6.5],
    [[1.3, -0.5, 0.2], 6.5],
    [[100, 0, 0], 6.5],
    [[0, -400, 300], 8],
    [[900, 900, 900], 6.5],
    [[3000, 0, 0], 6.5],
    [[0, 0, 0], 12],
  ];
  for (const [obs, limit] of views) {
    it(`loads every star a brute-force search finds, from (${obs.join(", ")}) to magnitude ${limit}`, () => {
      const keys = new Set(wanted(nodes, obs, limit));
      const loaded = new Set<number | bigint>();
      for (const k of keys) for (const s of tiles.get(k)!) loaded.add(s.id);
      for (const s of stars) if (apparentMagnitude(s.absMag, s.pos, obs) <= limit) expect(loaded.has(s.id), `star ${s.id}`).toBe(true);
    });
  }
  it("the root and the node holding the observer are always wanted; a child only if its parent is", () => {
    const obs: Vec3 = [10, 10, 10];
    const keys = wanted(nodes, obs, -30);
    expect(keys).toContain("");
    expect(keys).toContain(FAR_KEY);
    const set = new Set(keys);
    for (const k of keys) if (k !== "" && k !== FAR_KEY) expect(set.has(k.slice(0, -1))).toBe(true);
    for (const n of nodes) {
      if (n.key === FAR_KEY) continue;
      const { centre, half } = nodeBox(n.key);
      if (minDistanceToBox(obs, centre, half) === 0) expect(set.has(n.key)).toBe(true);
    }
  });
  it("most-needed first: the order follows nodeNeed", () => {
    const obs: Vec3 = [50, 0, 0];
    const keys = wanted(nodes, obs, 7);
    const byKey = new Map(nodes.map((n) => [n.key, n]));
    const needs = keys.map((k) => nodeNeed(byKey.get(k)!, obs));
    for (let i = 1; i < needs.length; i++) expect(needs[i]!).toBeGreaterThanOrEqual(needs[i - 1]!);
  });
});

describe("tiles", () => {
  it("encode and decode round trip: positions to a millimetre in float32 from the tile centre, ids exact", () => {
    const stars = fakeSky(3000, 3);
    const tree = buildOctree(stars, 256);
    for (const n of [...tree.slice(0, 20), tree.find((x) => x.key === FAR_KEY)!]) {
      const buf = encodeTile(n.key, SOURCE_HYG, n.stars);
      const t = decodeTile(buf);
      expect(t.key).toBe(n.key);
      expect(t.source).toBe(SOURCE_HYG);
      expect(t.count).toBe(n.stars.length);
      const half = n.key === FAR_KEY ? 0 : nodeBox(n.key).half;
      n.stars.forEach((s, i) => {
        // float32 has 24 bits: the step is half × 2⁻²³ in a cube; the far node stores positions from the Sun.
        const r = n.key === FAR_KEY ? Math.hypot(...s.pos) : half;
        for (let k = 0; k < 3; k++) expect(Math.abs(t.pos[3 * i + k]! - s.pos[k]!)).toBeLessThanOrEqual(r * 2 ** -22);
        for (let k = 0; k < 3; k++) expect(Math.abs(t.vel[3 * i + k]! - s.vel[k]!)).toBeLessThanOrEqual(1e-10);
        expect(t.absMag[i]).toBeCloseTo(s.absMag, 5);
        expect(t.bv[i]).toBeCloseTo(s.bv, 5);
        expect(t.id(i)).toBe(BigInt(s.id));
      });
    }
  });
  it("a Gaia source id (64 bits) survives the round trip exactly", () => {
    const big = 6917528443525529728n;
    const s: CatStar = { id: big, pos: [1, 2, 3], vel: [0, 0, 0], absMag: 10, bv: 1 };
    const t = decodeTile(encodeTile("", SOURCE_GAIA, [s]));
    expect(t.source).toBe(SOURCE_GAIA);
    expect(t.id(0)).toBe(big);
  });
  it("refuses a file that is not a tile", () => {
    expect(() => decodeTile(new ArrayBuffer(64))).toThrow();
  });
});

describe("duplicates: a star in both catalogues is kept once, from HYG", () => {
  const hyg = [
    { id: 1, hip: 71683, pos: [-0.5, -0.84, -0.9] as Vec3 },
    { id: 2, hip: null, pos: [3, 4, 0] as Vec3 },
    { id: 3, hip: 87937, pos: [-0.0174, -1.612, 0.862] as Vec3 },
  ];
  it("matches by Hipparcos number first, then by place, and counts each", () => {
    const gaia = [
      { sourceId: 10n, hip: 71683, pos: [-0.5, -0.84, -0.9] as Vec3 }, // by number
      { sourceId: 11n, hip: null, pos: [3.0000001, 4.0000002, 0] as Vec3 }, // by place: 0.01″ and the same distance
      { sourceId: 12n, hip: null, pos: [30, 40, 0] as Vec3 }, // same direction, ten times farther: not the same star
      { sourceId: 13n, hip: null, pos: [0, 0, 5] as Vec3 }, // new
    ];
    const m = matchDuplicates(hyg, gaia);
    expect(m.byHip).toBe(1);
    expect(m.byPlace).toBe(1);
    expect(m.keep.map((g) => g.sourceId)).toEqual([12n, 13n]);
  });
  it("a place match needs the direction within 3″ and the distance within 20%", () => {
    const arcsec = Math.PI / 648000;
    const d = 5;
    const g = (ang: number, dd: number) => ({ sourceId: 1n, hip: null, pos: [dd * Math.cos(ang) * 0.6, dd * Math.cos(ang) * 0.8, dd * Math.sin(ang)] as Vec3 });
    expect(matchDuplicates(hyg, [g(2 * arcsec, d)]).byPlace).toBe(1);
    expect(matchDuplicates(hyg, [g(4 * arcsec, d)]).byPlace).toBe(0);
    expect(matchDuplicates(hyg, [g(0, d * 1.19)]).byPlace).toBe(1);
    expect(matchDuplicates(hyg, [g(0, d * 1.25)]).byPlace).toBe(0);
  });
});
