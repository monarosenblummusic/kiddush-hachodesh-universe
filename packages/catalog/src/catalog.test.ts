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
  sunBounds,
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
  describe("with each node's brightest-from-the-Sun and nearest-to-the-Sun (Fable's U3 audit, S2)", () => {
    const b = sunBounds(buildOctree(stars, 512));
    const withSun = nodes.map((n) => ({ ...n, ...b.get(n.key) }));
    for (const [obs, limit] of [...views, [[0.02, 0, 0], 6.5] as [Vec3, number], [[2, 1, 0], 9] as [Vec3, number]]) {
      it(`still loads every star a brute-force search finds, from (${obs.join(", ")}) to magnitude ${limit}`, () => {
        const keys = new Set(wanted(withSun, obs, limit));
        const loaded = new Set<number | bigint>();
        for (const k of keys) for (const s of tiles.get(k)!) loaded.add(s.id);
        for (const s of stars) if (apparentMagnitude(s.absMag, s.pos, obs) <= limit) expect(loaded.has(s.id), `star ${s.id}`).toBe(true);
        // …and never more tiles than without them, with the node holding the observer always among them.
        expect(keys.size).toBeLessThanOrEqual(wanted(nodes, obs, limit).length);
      });
    }
    it("a node's bounds hold every star below it", () => {
      const tree = buildOctree(stars, 512);
      for (const n of tree) {
        if (n.key === FAR_KEY) continue;
        const { sunMag, sunR } = b.get(n.key)!;
        for (const m of tree) {
          if (m.key === FAR_KEY || !m.key.startsWith(n.key)) continue;
          for (const s of m.stars) {
            expect(apparentMagnitude(s.absMag, s.pos, [0, 0, 0])).toBeGreaterThanOrEqual(sunMag);
            expect(Math.hypot(...s.pos)).toBeGreaterThanOrEqual(sunR);
          }
        }
      }
    });
    it("from the Sun, a node whose stars all look fainter than the limit is not wanted, even at the corner it touches", () => {
      const keys = new Set(wanted(withSun, [0, 0, 0], 6.5));
      for (const n of withSun) if (n.key !== FAR_KEY && n.sunMag! > 6.5) expect(keys.has(n.key), n.key).toBe(false);
    });
    it("away from the Sun, a node holding the observer is wanted whatever its stars look like (they may be the nearest)", () => {
      const obs: Vec3 = [40, 30, 20];
      const keys = new Set(wanted(withSun, obs, -30));
      for (const n of withSun) {
        if (n.key === FAR_KEY) continue;
        const { centre, half } = nodeBox(n.key);
        if (minDistanceToBox(obs, centre, half) === 0) expect(keys.has(n.key), n.key).toBe(true);
      }
    });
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

describe("duplicates, widened after Fable's U3 audit (B1)", () => {
  const arcsec = Math.PI / 648000;
  // A direction a little off the unit vector (0.6, 0.8, 0), at distance d.
  const at = (ang: number, d: number): Vec3 => [d * Math.cos(ang) * 0.6, d * Math.cos(ang) * 0.8, d * Math.sin(ang)];
  const mag = (M: number, d: number) => M + 5 * Math.log10(d / 10);
  it("the same place within 2″ and the same brightness from the Sun is one star, whatever the two distances say", () => {
    // HYG says 50 pc, Gaia 80 pc; seen from the Sun both are magnitude 7.0 (fainter than the naked-eye rule).
    const hyg = [{ id: 1, hip: 1234, pos: at(0, 50), absMag: 7 - 5 * Math.log10(5) }];
    const g = (ang: number, m: number) => ({ sourceId: 1n, hip: null, pos: at(ang, 80), absMag: m - 5 * Math.log10(8) });
    expect(mag(hyg[0]!.absMag, 50)).toBeCloseTo(7, 9);
    const m = matchDuplicates(hyg, [g(1.5 * arcsec, 7.2)]);
    expect(m.keep).toEqual([]);
    expect(m.byBrightness).toBe(1);
    expect(matchDuplicates(hyg, [g(2.5 * arcsec, 7.2)]).keep).toHaveLength(1); // farther than 2″
    expect(matchDuplicates(hyg, [g(1.5 * arcsec, 8.0)]).keep).toHaveLength(1); // a magnitude fainter: another star
  });
  it("an HYG star not yet matched matches within 60″ when distance (15%) and brightness (0.6 mag) agree", () => {
    // Wolf 359: HYG 2.391 pc, Gaia 2.408 pc, about 20″ apart in HYG's rough place.
    const hyg = [{ id: 118720, hip: null, pos: at(0, 2.391), absMag: 16.6 }];
    const g = (ang: number, d: number, dm = 0) => ({ sourceId: 7n, hip: null, pos: at(ang, d), absMag: 16.6 + dm });
    expect(matchDuplicates(hyg, [g(20 * arcsec, 2.408, 0.2)]).keep).toEqual([]);
    expect(matchDuplicates(hyg, [g(20 * arcsec, 2.408, 0.2)]).byNearby).toBe(1);
    expect(matchDuplicates(hyg, [g(70 * arcsec, 2.408)]).keep).toHaveLength(1); // too far on the sky
    expect(matchDuplicates(hyg, [g(20 * arcsec, 2.9)]).keep).toHaveLength(1); // 21% farther
    expect(matchDuplicates(hyg, [g(20 * arcsec, 2.408, 1.0)]).keep).toHaveLength(1); // a magnitude fainter
    // An HYG star already matched (here by its Hipparcos number) stands for one Gaia star only: a second is kept.
    const twin = { sourceId: 8n, hip: 99, pos: at(0, 2.391), absMag: 16.6 };
    expect(matchDuplicates([{ ...hyg[0]!, hip: 99 }], [twin, g(20 * arcsec, 2.408)]).keep.map((k) => k.sourceId)).toEqual([7n]);
    // With a Hipparcos number but no match of its own, the wide rule applies too (Hipparcos and Gaia disagree).
    expect(matchDuplicates([{ ...hyg[0]!, hip: 99 }], [g(20 * arcsec, 2.408)]).keep).toEqual([]);
  });
  it("the wide match takes one Gaia star per HYG star, the closest, so the other star of a pair is kept", () => {
    const hyg = [{ id: 5, hip: null, pos: at(0, 4), absMag: 12 }];
    const a = { sourceId: 1n, hip: null, pos: at(25 * arcsec, 4.05), absMag: 12.1 };
    const b = { sourceId: 2n, hip: null, pos: at(10 * arcsec, 4.02), absMag: 12.2 };
    const m = matchDuplicates(hyg, [a, b]);
    expect(m.keep.map((k) => k.sourceId)).toEqual([1n]);
    expect(m.byPlace).toBe(1);
  });
  it("closest counts brightness too: two HYG rows 16″ apart each keep their own Gaia star", () => {
    // HYG 119566 (11.87) and 119567 (12.44); Gaia 11.92 lies 17″ from 119567 but matches 119566 in brightness.
    const hyg = [
      { id: 119566, hip: null, pos: at(0, 14.88), absMag: 11.87 - 5 * Math.log10(1.488) },
      { id: 119567, hip: null, pos: at(16.5 * arcsec, 14.81), absMag: 12.44 - 5 * Math.log10(1.481) },
    ];
    const bright = { sourceId: 1n, hip: null, pos: at(-1 * arcsec, 14.94), absMag: 11.92 - 5 * Math.log10(1.494) };
    const faint = { sourceId: 2n, hip: null, pos: at(37.5 * arcsec, 15.05), absMag: 12.57 - 5 * Math.log10(1.505) };
    expect(matchDuplicates(hyg, [bright, faint]).keep).toEqual([]);
  });
  it("a Gaia star brighter than 6.5 from the Sun is taken as in HYG: Hipparcos is complete there, Gaia unreliable", () => {
    const hyg = [{ id: 1, hip: 1234, pos: at(0, 120), absMag: 2.1 - 5 * Math.log10(12) }];
    // γ And B: 9.9″ from the HYG row that holds the pair's light, 1.8 mag fainter, at another Gaia distance.
    const companion = { sourceId: 1n, hip: null, pos: at(9.9 * arcsec, 83), absMag: 4.9 - 5 * Math.log10(8.3) };
    const faint = { sourceId: 2n, hip: null, pos: at(9.9 * arcsec, 83), absMag: 6.6 - 5 * Math.log10(8.3) };
    const m = matchDuplicates(hyg, [companion, faint]);
    expect(m.keep.map((k) => k.sourceId)).toEqual([2n]);
    expect(m.byNakedEye).toBe(1);
  });
  it("the wide matches count in byPlace, so the report still adds up", () => {
    const hyg = [
      { id: 1, hip: 1234, pos: at(0, 50), absMag: 1.5 },
      { id: 2, hip: null, pos: [0, 0, 3] as Vec3, absMag: 14 },
    ];
    const gaia = [
      { sourceId: 1n, hip: null, pos: at(arcsec, 70), absMag: 1.5 - 5 * Math.log10(1.4) },
      { sourceId: 2n, hip: null, pos: [3 * Math.sin(15 * arcsec), 0, 3 * Math.cos(15 * arcsec)] as Vec3, absMag: 14.1 },
      { sourceId: 3n, hip: null, pos: [0, 0, -5] as Vec3, absMag: 10 },
    ];
    const m = matchDuplicates(hyg, gaia);
    expect([m.byBrightness, m.byNearby, m.byNakedEye, m.byPlace, m.keep.length]).toEqual([1, 1, 0, 2, 1]);
  });
});

describe("duplicates, finished in U4 (Fable's U3 re-audit, R1 and R4)", () => {
  const arcsec = Math.PI / 648000;
  const at = (ang: number, d: number): Vec3 => [d * Math.cos(ang) * 0.6, d * Math.cos(ang) * 0.8, d * Math.sin(ang)];
  const absAt = (m: number, d: number) => m - 5 * Math.log10(d / 10);
  it("R1: within 5″ and 0.15 magnitude from the Sun it is one star, whatever the distances; one Gaia star per HYG star", () => {
    const hyg = [{ id: 1, hip: null, pos: at(0, 40), absMag: absAt(11.4, 40) }];
    const g = (id: bigint, ang: number, m: number, d = 90) => ({ sourceId: id, hip: null, pos: at(ang, d), absMag: absAt(m, d) });
    const m = matchDuplicates(hyg, [g(1n, 4 * arcsec, 11.45)]);
    expect(m.keep).toEqual([]);
    expect(m.byNearby).toBe(1);
    expect(matchDuplicates(hyg, [g(1n, 6 * arcsec, 11.45)]).keep).toHaveLength(1); // farther than 5″
    expect(matchDuplicates(hyg, [g(1n, 4 * arcsec, 11.7)]).keep).toHaveLength(1); // 0.3 mag apart
    // Two Gaia stars of that brightness by one HYG row: the closer is the HYG star, the other stays.
    expect(matchDuplicates(hyg, [g(1n, 4 * arcsec, 11.45), g(2n, 1 * arcsec, 11.42)]).keep.map((k) => k.sourceId)).toEqual([1n]);
  });
  it("R1: within 60″ a distance up to 20% off matches when the brightness agrees to 0.3 magnitude", () => {
    const hyg = [{ id: 2, hip: null, pos: at(0, 10), absMag: absAt(12, 10) }];
    const g = (ang: number, d: number, m: number) => ({ sourceId: 3n, hip: null, pos: at(ang, d), absMag: absAt(m, d) });
    expect(matchDuplicates(hyg, [g(40 * arcsec, 11.8, 12.1)]).keep).toEqual([]); // 18% farther, 0.1 mag
    expect(matchDuplicates(hyg, [g(40 * arcsec, 11.8, 12.5)]).keep).toHaveLength(1); // 18% and 0.5 mag
    expect(matchDuplicates(hyg, [g(40 * arcsec, 12.2, 12.1)]).keep).toHaveLength(1); // 22% farther
  });
  it("R4: a Hipparcos match whose distances differ more than 1.5 times keeps Gaia's measurement and drops HYG's row", () => {
    // HYG 82472 (HIP 82724): 3.70 pc in HYG, 62.8 pc in Gaia, magnitude 11.85 from the Sun.
    const hyg = [{ id: 82472, hip: 82724, pos: at(0, 3.6964), absMag: absAt(11.85, 3.6964) }];
    const gaia = [{ sourceId: 9n, hip: 82724, pos: at(0.1 * arcsec, 62.8), absMag: absAt(11.7, 62.8) }];
    const m = matchDuplicates(hyg, gaia);
    expect(m.keep.map((k) => k.sourceId)).toEqual([9n]);
    expect(m.dropHyg).toEqual([82472]);
    expect(m.byHip).toBe(0);
    expect(m.byHipparcosDistance).toBe(1);
    // Within 1.5 times, Hipparcos's number holds as before.
    expect(matchDuplicates(hyg, [{ ...gaia[0]!, pos: at(0, 5.2) }]).dropHyg).toEqual([]);
    // A naked-eye star stays HYG's (the home sky is HYG's, and Hipparcos is complete there).
    const bright = [{ id: 5, hip: 7, pos: at(0, 150), absMag: absAt(6.4, 150) }];
    expect(matchDuplicates(bright, [{ sourceId: 1n, hip: 7, pos: at(0, 90), absMag: absAt(6.4, 90) }]).keep).toEqual([]);
  });
});

describe("duplicates: a place match must agree in brightness too (U4, R1)", () => {
  const arcsec = Math.PI / 648000;
  const at = (ang: number, d: number): Vec3 => [d * Math.cos(ang) * 0.6, d * Math.cos(ang) * 0.8, d * Math.sin(ang)];
  const absAt = (m: number, d: number) => m - 5 * Math.log10(d / 10);
  it("a faint companion 2″ from an HYG star does not take its row; the bright Gaia star 4″ away does", () => {
    // HYG 118518: 18.87 pc, m 9.66. Gaia: 21.158 pc m 9.63 at 4.3″, and 21.151 pc m 13.06 at 2.2″.
    const hyg = [{ id: 118518, hip: null, pos: at(0, 18.868), absMag: absAt(9.66, 18.868) }];
    const bright = { sourceId: 1n, hip: null, pos: at(4.3 * arcsec, 21.158), absMag: absAt(9.63, 21.158) };
    const faint = { sourceId: 2n, hip: null, pos: at(2.2 * arcsec, 21.151), absMag: absAt(13.06, 21.151) };
    expect(matchDuplicates(hyg, [bright, faint]).keep.map((k) => k.sourceId)).toEqual([2n]);
    expect(matchDuplicates(hyg, [faint, bright]).keep.map((k) => k.sourceId)).toEqual([2n]);
  });
});
