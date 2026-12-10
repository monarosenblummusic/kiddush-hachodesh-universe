/** U4 step 4: the built galaxy files hold what the manifest says, and well-known galaxies sit where they should. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { eclToGalactic, galacticToEcl, type Vec3 } from "../../packages/sky/src/index.ts";
import { countInBand, countInCone, decodeGalaxies } from "../../packages/catalog/src/galaxies.ts";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
const read = (p: string) => readFileSync(join(DATA, "galaxies", p));
const bin = read("galaxies.bin");
const G = decodeGalaxies(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer);
const ids = (JSON.parse(read("ids.json").toString("utf8")) as { ids: string[] }).ids;
const LG = JSON.parse(read("local-group.json").toString("utf8")) as { galaxies: { name: string; dKpc: number }[] };
type Entry = { path: string; sha256: string; bytes: number; count?: number; report?: { galaxies: number; localGroup: number; twoMrs: number; cf4: number; paired: number; replacedByLocalGroup: number; noRedshift: number; notReceding: number; withinTenDegreesOfTheGalacticPlane: number }; sources?: { sha256: string; credit: string; licence: string }[] };
const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: Entry[] };
const entry = (p: string) => manifest.files.find((f) => f.path === p)!;
const pos = (i: number): Vec3 => [G.pos[i * 3]!, G.pos[i * 3 + 1]!, G.pos[i * 3 + 2]!];
const dist = (i: number) => Math.hypot(...pos(i));
const at = (id: string) => {
  const i = ids.indexOf(id);
  expect(i, id).toBeGreaterThanOrEqual(0);
  return i;
};
const all = Array.from({ length: G.count }, (_, i) => ({ pos: pos(i) }));

describe("the galaxy files", () => {
  it("match their manifest entries: hashes, sizes, the count", () => {
    for (const p of ["galaxies.bin", "ids.json", "local-group.json"]) {
      const b = read(p);
      expect(entry(`galaxies/${p}`).sha256, p).toBe(createHash("sha256").update(b).digest("hex"));
      expect(entry(`galaxies/${p}`).bytes, p).toBe(b.byteLength);
    }
    expect(entry("galaxies/galaxies.bin").count).toBe(G.count);
    expect(ids.length).toBe(G.count);
  });
  it("name their three pinned tables, each with its authors' credit and VizieR's terms", () => {
    const s = entry("galaxies/galaxies.bin").sources!;
    expect(s.map((x) => x.sha256)).toEqual([
      "474aa3d18d143de86b5d98fa9243c5c108a361557ddd3dbdea7f8e59357467d8",
      "9c811652ce401f788bf920be137d4bef96365ceade574f881db2da442727908c",
      "9b333e76c681fb1988e79f81f3c944d3f3051acf23ead2e1e08e1546057fbbe7",
    ]);
    expect(s[0]!.credit).toContain("Huchra");
    expect(s[1]!.credit).toContain("Tully");
    expect(s[2]!.credit).toContain("McConnachie");
    for (const x of s) expect(x.licence).toContain("VizieR");
  });
  it("the merge report adds up: every row is a galaxy, part of a pair, replaced by the Local Group table, or has no distance", () => {
    const r = entry("galaxies/galaxies.bin").report!;
    expect(r.galaxies).toBe(G.count);
    expect(r.localGroup + r.twoMrs + r.cf4 - r.paired - r.replacedByLocalGroup - r.noRedshift - r.notReceding).toBe(r.galaxies);
    expect(r.twoMrs).toBe(44599);
    expect(r.cf4).toBe(55877);
  });
  it("hold no galaxy twice: fewer than 30 pairs closer than 10″ with distances within 20% (real close pairs, HIZSS 3A and 3B among them)", () => {
    const cell = new Map<string, number[]>();
    const unit = (i: number) => pos(i).map((x) => x / dist(i));
    for (let i = 0; i < G.count; i++) {
      const k = unit(i).map((x) => Math.floor(x * 300)).join(":");
      const c = cell.get(k);
      if (c) c.push(i);
      else cell.set(k, [i]);
    }
    let pairs = 0;
    for (const list of cell.values())
      for (let a = 0; a < list.length; a++)
        for (let b = a + 1; b < list.length; b++) {
          const ua = unit(list[a]!), ub = unit(list[b]!);
          const s = Math.acos(Math.min(1, ua[0]! * ub[0]! + ua[1]! * ub[1]! + ua[2]! * ub[2]!)) * 206264.8;
          const da = dist(list[a]!), db = dist(list[b]!);
          if (s < 10 && Math.abs(da - db) / Math.max(da, db) < 0.2) pairs++;
        }
    expect(pairs).toBeLessThan(30);
  });
});

describe("well-known galaxies", () => {
  it("Andromeda and Triangulum from the Local Group table, 783 and 809 kpc, each once", () => {
    expect(dist(at("Andromeda"))).toBeCloseTo(0.783, 4);
    expect(dist(at("Triangulum"))).toBeCloseTo(0.809, 4);
    expect(G.source(at("Andromeda"))).toBe("localGroup");
    expect(ids).not.toContain("PGC 2557");
    expect(ids).not.toContain("2MASX J00424433+4116074");
    expect(ids).not.toContain("PGC 5818");
  });
  it("the Magellanic Clouds, 51 and 64 kpc, in the far south", () => {
    expect(dist(at("LMC"))).toBeCloseTo(0.051, 4);
    expect(dist(at("SMC"))).toBeCloseTo(0.064, 4);
    expect(eclToGalactic(pos(at("LMC"))).b).toBeLessThan(-30);
  });
  it("the Local Group file names them in the order of the galaxy file, the Milky Way not among them", () => {
    expect(LG.galaxies.map((g) => g.name)).toEqual(ids.slice(0, LG.galaxies.length));
    expect(LG.galaxies.map((g) => g.name)).not.toContain("The Galaxy");
  });
  it("M87 (PGC 41361) at the heart of the Virgo cluster, 16.9 Mpc by Cosmicflows-4", () => {
    const i = at("PGC 41361");
    expect(G.source(i)).toBe("cf4");
    expect(dist(i)).toBeGreaterThan(15);
    expect(dist(i)).toBeLessThan(18.5);
  });
});

describe("the empty stripe (JOURNEYS 7)", () => {
  it("within 10° of the Milky Way's plane, 17% of the sky, lie under 5% of the galaxies", () => {
    const c = countInBand(all, 10);
    expect(c.inside / G.count).toBeLessThan(0.05);
    expect(c.inside).toBe(entry("galaxies/galaxies.bin").report!.withinTenDegreesOfTheGalacticPlane);
  });
  it("a field toward the Galaxy's pole holds many times more galaxies than a field of the same size on the plane", () => {
    const pole = countInCone(all, galacticToEcl(0, 90), 10);
    const plane = countInCone(all, galacticToEcl(30, 0), 10);
    expect(pole).toBeGreaterThan(10 * Math.max(plane, 1));
  });
});
