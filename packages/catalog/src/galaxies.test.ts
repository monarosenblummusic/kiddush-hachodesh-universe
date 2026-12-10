/**
 * U4 step 4: the galaxy catalogue (ARCHITECTURE 9): the merge of the 2MASS Redshift Survey, Cosmicflows-4 and the
 * Local Group table, the file format, and the counts Journey 7 asks for (JOURNEYS 7, `catalog.countInBand`).
 */
import { describe, expect, it } from "vitest";
import { eclToGalactic, galacticToEcl, radecToUnit, equToEcl } from "@khu/sky";
import {
  mergeGalaxies,
  encodeGalaxies,
  decodeGalaxies,
  countInBand,
  countInCone,
  H0_KM_S_MPC,
  GAL_PAIR_ARCSEC,
  GAL_PAIR_WIDE_ARCSEC,
  GAL_PAIR_DV,
  GAL_LG_ARCMIN,
  GAL_LG_V,
  type TwoMrsRow,
  type Cf4Row,
  type LocalGroupRow,
} from "./galaxies.ts";

const tm = (id: string, ra: number, dec: number, cz: number | null, k = 10): TwoMrsRow => ({ id, ra, dec, cz, kmag: k, type: "S" });
const cf = (pgc: number, ra: number, dec: number, dm: number, v: number): Cf4Row => ({ pgc, ra, dec, dm, vcmb: v });
const lg = (name: string, ra: number, dec: number, dKpc: number, v: number | null, r1 = 1): LocalGroupRow => ({
  name, other: "", subgroup: "Rest", type: "dIrr", ra, dec, dKpc, vmag: 12, r1Arcmin: r1, hrv: v,
});
const arcsec = (s: number) => s / 3600;

describe("merging the catalogues", () => {
  it("a 2MRS galaxy and a Cosmicflows-4 galaxy at one place are one galaxy, with Cosmicflows-4's distance", () => {
    const m = mergeGalaxies([tm("A", 150, 10, 3000)], [cf(7, 150 + arcsec(3), 10, 33, 3200)], []);
    expect(m.galaxies.length).toBe(1);
    const g = m.galaxies[0]!;
    expect(g.id).toBe("PGC 7");
    expect(g.distanceFrom).toBe("cf4");
    expect(g.dMpc).toBeCloseTo(10 ** ((33 - 25) / 5), 9);
    expect(g.kmag).toBe(10);
    expect(m.report.paired).toBe(1);
  });
  it(`within ${GAL_PAIR_ARCSEC}″ they pair whatever their speeds; out to ${GAL_PAIR_WIDE_ARCSEC}″ only if their speeds agree within ${GAL_PAIR_DV} km/s`, () => {
    const near = mergeGalaxies([tm("A", 150, 10, 3000)], [cf(7, 150, 10 + arcsec(GAL_PAIR_ARCSEC - 1), 33, 9000)], []);
    expect(near.report.paired).toBe(1);
    const wideSame = mergeGalaxies([tm("A", 150, 10, 3000)], [cf(7, 150, 10 + arcsec(GAL_PAIR_WIDE_ARCSEC - 5), 33, 3000 + GAL_PAIR_DV - 10)], []);
    expect(wideSame.report.paired).toBe(1);
    const wideOther = mergeGalaxies([tm("A", 150, 10, 3000)], [cf(7, 150, 10 + arcsec(GAL_PAIR_WIDE_ARCSEC - 5), 33, 3000 + GAL_PAIR_DV + 10)], []);
    expect(wideOther.report.paired).toBe(0);
    expect(wideOther.galaxies.length).toBe(2);
    const far = mergeGalaxies([tm("A", 150, 10, 3000)], [cf(7, 150, 10 + arcsec(GAL_PAIR_WIDE_ARCSEC + 5), 33, 3000)], []);
    expect(far.report.paired).toBe(0);
  });
  it("pairs are one to one, closest first", () => {
    const m = mergeGalaxies([tm("A", 150, 10, 3000), tm("B", 150, 10 + arcsec(4), 3000)], [cf(7, 150, 10 + arcsec(1), 33, 3000)], []);
    expect(m.report.paired).toBe(1);
    expect(m.galaxies.length).toBe(2);
    expect(m.galaxies.find((g) => g.id === "PGC 7")!.kmag).toBe(10);
    expect(m.galaxies.some((g) => g.id === "2MASX J" + "B")).toBe(true);
  });
  it(`a galaxy only in 2MRS is placed by its redshift at H0 = ${H0_KM_S_MPC}; one with no redshift, or none above zero, is left out and counted`, () => {
    const m = mergeGalaxies([tm("A", 10, 10, 7000), tm("B", 20, 20, null), tm("C", 30, 30, -50)], [], []);
    expect(m.galaxies.length).toBe(1);
    expect(m.galaxies[0]!.dMpc).toBeCloseTo(100, 9);
    expect(m.galaxies[0]!.distanceFrom).toBe("redshift");
    expect(m.report.noRedshift).toBe(1);
    expect(m.report.notReceding).toBe(1);
  });
  it(`a Local Group galaxy takes the place of catalogue rows within ${GAL_LG_ARCMIN}′ (or twice its half-light radius) moving under ${GAL_LG_V} km/s`, () => {
    const m = mergeGalaxies(
      [tm("M31", 10.68471, 41.26875, -300, 0.743), tm("behind", 10.68471, 41.26875 + 1 / 60, 9000)],
      [cf(2557, 10.6847, 41.2687, 24.366, -585)],
      [lg("Andromeda", 10.684708, 41.26875, 783, -300, 0)],
    );
    const names = m.galaxies.map((g) => g.name ?? g.id);
    expect(names).toContain("Andromeda");
    expect(names).not.toContain("PGC 2557");
    expect(names).toContain("2MASX Jbehind");
    const a = m.galaxies.find((g) => g.name === "Andromeda")!;
    expect(a.distanceFrom).toBe("localGroup");
    expect(a.dMpc).toBeCloseTo(0.783, 9);
    expect(m.report.replacedByLocalGroup).toBe(2);
  });
  it("the Milky Way itself is not a galaxy on the map", () => {
    const m = mergeGalaxies([], [], [lg("The Galaxy", 266.4, -29, 0, null), lg("LMC", 80.9, -69.75, 51, 262)]);
    expect(m.galaxies.map((g) => g.name)).toEqual(["LMC"]);
  });
  it("places are J2000 ecliptic, heliocentric, in megaparsecs", () => {
    const m = mergeGalaxies([tm("A", 150, 10, 7000)], [], []);
    const g = m.galaxies[0]!;
    const u = equToEcl(radecToUnit(150, 10));
    for (let i = 0; i < 3; i++) expect(g.pos[i]).toBeCloseTo(u[i]! * 100, 9);
  });
  it("is deterministic: the same rows in another order give the same galaxies", () => {
    const a = [tm("A", 150, 10, 3000), tm("B", 151, 10, 3000), tm("C", 152, 10, 4000)];
    const c = [cf(1, 150, 10, 33, 3000), cf(2, 153, 11, 34, 5000)];
    const one = mergeGalaxies(a, c, []);
    const two = mergeGalaxies([...a].reverse(), [...c].reverse(), []);
    expect(JSON.stringify(two.galaxies)).toBe(JSON.stringify(one.galaxies));
  });
});

describe("the galaxy file", () => {
  it("round-trips places to float32, magnitudes and the distance source", () => {
    const m = mergeGalaxies([tm("A", 150, 10, 7000, 9.5), tm("B", 10, -40, 2000, 11)], [cf(3, 200, 30, 35, 9000)], []);
    const back = decodeGalaxies(encodeGalaxies(m.galaxies));
    expect(back.count).toBe(3);
    for (let i = 0; i < 3; i++) {
      const g = m.galaxies[i]!;
      for (let k = 0; k < 3; k++) expect(back.pos[i * 3 + k]).toBeCloseTo(g.pos[k]!, 3);
      if (g.kmag === null) expect(Number.isNaN(back.kmag[i])).toBe(true);
      else expect(back.kmag[i]).toBeCloseTo(g.kmag, 5);
      expect(back.source(i)).toBe(g.distanceFrom);
    }
  });
  it("refuses a file of another format", () => {
    expect(() => decodeGalaxies(new ArrayBuffer(16))).toThrow();
  });
});

describe("counting galaxies (Journey 7)", () => {
  const ring = () => {
    const out: { pos: [number, number, number] }[] = [];
    for (let b = -85; b <= 85; b += 10) for (let l = 0; l < 360; l += 10) {
      const u = galacticToEcl(l, b);
      out.push({ pos: [u[0] * 50, u[1] * 50, u[2] * 50] });
    }
    return out;
  };
  it("countInBand counts the galaxies within so many degrees of the galactic plane, and the rest", () => {
    const r = ring();
    const c = countInBand(r, 10);
    expect(c.inside).toBe(36 * 2);
    expect(c.outside).toBe(r.length - 72);
  });
  it("countInCone counts the galaxies within a radius of a direction", () => {
    const r = ring();
    const pole = galacticToEcl(0, 90);
    expect(countInCone(r, pole, 6)).toBe(36);
    expect(countInCone(r, galacticToEcl(0, 5), 1)).toBe(1);
  });
  it("the latitude it uses is the one sky gives (SPEC-SKY 17)", () => {
    const u = galacticToEcl(123, 4.5);
    expect(eclToGalactic(u).b).toBeCloseTo(4.5, 10);
    expect(countInBand([{ pos: [u[0], u[1], u[2]] }], 4.6).inside).toBe(1);
    expect(countInBand([{ pos: [u[0], u[1], u[2]] }], 4.4).inside).toBe(0);
  });
});
