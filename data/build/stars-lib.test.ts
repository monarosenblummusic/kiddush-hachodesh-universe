import { describe, expect, it } from "vitest";
import { HOME_LIMIT_MAG, HOME_MAGIC, eqToEcl, encodeHome, parseHygCsv, selectHome, type HygStar } from "./stars-lib.ts";

const DEG = Math.PI / 180;
const HEADER =
  '"id","hip","hd","hr","gl","bf","proper","ra","dec","dist","pmra","pmdec","rv","mag","absmag","spect","ci","x","y","z","vx","vy","vz","rarad","decrad","pmrarad","pmdecrad","bayer","flam","con","comp","comp_primary","base","lum","var","var_min","var_max"';
// Three real rows of HYG v4.1 (the Sun, Sirius, a faint star) and one with no measured distance, shortened where unused.
const CSV = [
  HEADER,
  '0,,,,"","",Sol,0.0,0.0,0.0,0.0,0.0,0.0,-26.7,4.85,G2V,0.656,0.000005,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,"","","",1,0,"",1.0,"",,',
  '32263,32349,48915,2491,Gl 244A,9Alp CMa,Sirius,6.752481,-16.716116,2.6371,-546.01,-1223.07,-5.5,-1.44,1.454,A0m...,0.009,-0.494323,2.476731,-0.758485,0.00000953,-0.00000124,-0.00001207,1.7677953696021995,-0.291751258517685,-0.0000026471235,-0.0000059296368,Alp,9,CMa,1,32263,"",22.824433121735945,"",,',
  '1,1,224700,,"","","",0.00006,1.089009,219.7802,-5.2,-1.88,0.0,9.1,2.39,F5,0.482,219.740502,0.003449,4.177065,0.00000004,-0.00000554,-0.000002,0.0000156934097753,0.01900678824815125,-0.0000000252103114,-0.000000009114497,"","",Psc,1,1,"",9.638290236239703,"",,',
  '99,99,,,"","",Nodist,3.0,10.0,100000.0,0.0,0.0,0.0,6.2,-18.8,K0,1.1,-1.0,2.0,3.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,"","","",1,99,"",1.0,"",,',
].join("\n");

describe("the home star file's build (ARCHITECTURE 9.2)", () => {
  it("turns the J2000 equator into the J2000 ecliptic with astronomy-engine's obliquity", () => {
    const pole = eqToEcl({ x: 0, y: 0, z: 1 });
    expect(Math.asin(pole.z) / DEG).toBeCloseTo(90 - 23.4392911, 9);
    expect(eqToEcl({ x: 1, y: 0, z: 0 })).toEqual({ x: 1, y: 0, z: 0 });
  });

  it("reads HYG's columns, and knows a star without a measured distance", () => {
    const stars = parseHygCsv(CSV);
    expect(stars.map((s) => s.id)).toEqual([0, 32263, 1, 99]);
    const sirius = stars[1]!;
    expect(sirius.mag).toBe(-1.44);
    expect(sirius.ci).toBe(0.009);
    expect(sirius.hip).toBe(32349);
    expect(sirius.proper).toBe("Sirius");
    expect(sirius.distPc).toBeCloseTo(2.6371, 6);
    expect(stars[3]!.distPc).toBeNull();
  });

  it("keeps the stars of magnitude 6.5 or brighter, without the Sun, brightest first", () => {
    const home = selectHome(parseHygCsv(CSV));
    expect(HOME_LIMIT_MAG).toBe(6.5);
    expect(home.known.map((s: HygStar) => s.id)).toEqual([32263]);
    expect(home.unknown.map((s: HygStar) => s.id)).toEqual([99]);
  });

  it("writes a header and eight 32-bit floats a star", () => {
    const home = selectHome(parseHygCsv(CSV));
    const bytes = encodeHome(home);
    expect(bytes.byteLength).toBe(16 + 2 * 32);
    const u = new Uint32Array(bytes, 0, 4);
    expect([u[0], u[1], u[2], u[3]]).toEqual([HOME_MAGIC, 1, 1, 1]);
    const f = new Float32Array(bytes, 16);
    // Sirius: position in parsecs in the ecliptic, its distance kept.
    expect(Math.hypot(f[0]!, f[1]!, f[2]!)).toBeCloseTo(2.6371, 3); // HYG rounds x, y, z and dist separately
    // Ecliptic latitude of Sirius is about −39.6°.
    expect(Math.asin(f[2]! / 2.6371) / DEG).toBeCloseTo(-39.6, 1);
    expect(f[6]).toBeCloseTo(1.454, 5); // absolute magnitude
    expect(f[7]).toBeCloseTo(0.009, 5); // colour index
    // The star with no distance: a unit direction, no motion, and its apparent magnitude.
    expect(Math.hypot(f[8]!, f[9]!, f[10]!)).toBeCloseTo(1, 6);
    expect([f[11], f[12], f[13]]).toEqual([0, 0, 0]);
    expect(f[14]).toBeCloseTo(6.2, 5);
  });
});
