import { describe, expect, it } from "vitest";
import { gaiaRowToStar, hygToCatStar, parseGcnsCsv, hygNames, GAIA_EPOCH } from "./catalog-lib.ts";
import { parseHygCsv } from "./stars-lib.ts";
import { starState, starPosition, gaiaToJohnson, absoluteMagnitude, vNorm } from "../../packages/sky/src/index.ts";

const GCNS_HEAD = "source_id,ra,dec,parallax,pmra,pmdec,adoptedrv,phot_g_mean_mag,phot_bp_mean_mag,phot_rp_mean_mag,hip";
// Two real GCNS rows (the first two by source_id, 9 December 2026) and an invented one with no BP/RP and a HIP number.
const GCNS = [
  GCNS_HEAD,
  "41888816866304,45.351115801831824,0.4734134932925721,11.028523,62.067772,-7.733394,,16.459179,18.203323,15.207612,",
  "74698071455360,44.726458253515965,0.5112728869230602,14.86312,-77.83268,15.265021,,18.841656,19.198263,18.469217,",
  "6917528443525529728,10.0,-20.0,50.0,100.0,-50.0,12.5,9.5,,,1234",
].join("\n");

describe("the Gaia nearby-star rows (GCNS)", () => {
  const rows = parseGcnsCsv(GCNS);
  it("reads the columns, keeping the 64-bit source id exact", () => {
    expect(rows.length).toBe(3);
    expect(rows[2]!.sourceId).toBe(6917528443525529728n);
    expect(rows[2]!.hip).toBe(1234);
    expect(rows[0]!.hip).toBeNull();
    expect(rows[0]!.rv).toBe(0);
    expect(rows[2]!.rv).toBe(12.5);
  });
  it("a row becomes a star at J2000.0: SPEC-SKY 3.1 at Gaia's epoch 2016.0, carried back along its line", () => {
    expect(GAIA_EPOCH).toBe(2016);
    const r = rows[0]!;
    const s = gaiaRowToStar(r);
    const st = starState(r.ra, r.dec, r.parallax, r.pmra, r.pmdec, r.rv);
    const back = starPosition(st.r0, st.v, 2016, 2000);
    for (let k = 0; k < 3; k++) expect(s.star.pos[k]).toBeCloseTo(back[k]!, 12);
    const j = gaiaToJohnson(r.g, r.bp - r.rp);
    expect(s.star.bv).toBeCloseTo(j.bv, 12);
    expect(s.star.absMag).toBeCloseTo(absoluteMagnitude(j.v, vNorm(st.r0)), 12);
    expect(s.noColour).toBe(false);
  });
  it("a row without BP and RP gets the Sun-like colour and is counted", () => {
    const s = gaiaRowToStar(rows[2]!);
    expect(s.noColour).toBe(true);
    expect(s.star.bv).toBeCloseTo(0.65, 3);
  });
});

const HYG = [
  '"id","hip","hd","hr","gl","bf","proper","ra","dec","dist","pmra","pmdec","rv","mag","absmag","spect","ci","x","y","z","vx","vy","vz","rarad","decrad","pmrarad","pmdecrad","bayer","flam","con","comp","comp_primary","base","lum","var","var_min","var_max"',
  '32263,32349,48915,2491,Gl 244A,9Alp CMa,Sirius,6.752481,-16.716116,2.6371,-546.01,-1223.07,-5.5,-1.44,1.454,A0m...,0.009,-0.494323,2.476731,-0.758485,0.00000953,-0.00000124,-0.00001207,1.7677953696021995,-0.291751258517685,-0.0000026471235,-0.0000059296368,Alp,9,CMa,1,32263,"",22.824433121735945,"",,',
].join("\n");

describe("HYG rows for the tiles", () => {
  it("a HYG star keeps its HYG id, ecliptic position and velocity, absolute magnitude and colour", () => {
    const [sirius] = parseHygCsv(HYG);
    const c = hygToCatStar(sirius!);
    expect(c.id).toBe(32263);
    expect(vNorm(c.pos)).toBeCloseTo(2.6371, 3);
    expect(c.absMag).toBe(1.454);
    expect(c.bv).toBe(0.009);
  });
  it("names: proper name, Bayer–Flamsteed, constellation and catalogue numbers", () => {
    const names = hygNames(HYG);
    expect(names.get(32263)).toEqual({ proper: "Sirius", bf: "9Alp CMa", con: "CMa", hip: 32349, hd: 48915, hr: 2491, gl: "Gl 244A" });
  });
});
