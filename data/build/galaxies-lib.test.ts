/** Parsing the three VizieR tables for the galaxy build (U4 step 4). */
import { describe, expect, it } from "vitest";
import { parseVizierTsv, parse2mrs, parseCf4, parseLocalGroup, sexagesimal, stripVizierHeader } from "./galaxies-lib.ts";

const T2 = `#
#   VizieR Astronomical Server vizier.cfa.harvard.edu
#    Date: 2026-12-09T17:45:18 [V7.6.1]
ID\tRAJ2000\tDEJ2000\tGLON\tGLAT\tKtmag\tcz\te_cz\ttype\tb/a
 \tdeg\tdeg\tdeg\tdeg\tmag\tkm/s\tkm/s\t \t
----------------\t---------\t---------\t---------\t---------\t------\t-----\t---\t-----\t------
00424433+4116074\t010.68471\t+41.26875\t121.17430\t-21.57319\t 0.743\t -300\t  4\t 3A2s\t 0.473
09553318+6903549\t148.88821\t+69.06528\t142.09178\t+40.90036\t 3.835\t     \t   \t 2A2s\t 0.524

`;
const CF = `ID\tx
PGC\t1PGC\tVcmb\tDM\te_DM\tRAJ2000\tDEJ2000\tGLON\tGLAT
 \t \tkm/s\tmag\tmag\tdeg\tdeg\tdeg\tdeg
-------\t-------\t-----\t------\t------\t--------\t--------\t--------\t--------
      2\t  73150\t 4726\t34.535\t 0.460\t000.0070\t+47.2745\t113.9553\t-14.6992
`;
const LG = `SubG\tn_Name\tName\tOName\tMType\tRAJ2000\tDEJ2000\tGLON\tGLAT\tD\t(m-M)\tVmag\tR1\tPA\tEll\tHRV
 \t \t \t \t \t"h:m:s"\t"d:m:s"\tdeg\tdeg\tkpc\tmag\tmag\tarcmin\tdeg\t \tkm/s
----\t---\t-----\t-----\t-----\t----------\t---------\t-----\t-----\t----\t-----\t----\t------\t---\t-----\t------
MW  \tG  \tThe Galaxy                   \tThe MW    \tS(B)bc   \t17 45 40.0\t-29 00 28\t     \t     \t    \t     \t    \t      \t   \t     \t
M31 \tA  \tAndromeda                    \tM31       \tSb       \t00 42 44.3\t+41 16 09\t121.2\t-21.6\t 783\t24.47\t 3.4\t      \t   \t     \t-300.0
MW  \tG  \tSculptor                     \t          \tdSph     \t01 00 09.4\t-33 42 33\t287.5\t-83.2\t  86\t19.67\t 8.6\t 11.30\t 99\t 0.32\t 111.4
`;

describe("VizieR tables", () => {
  it("drops the header lines (they carry the date of the request) so the hash pins the data alone", () => {
    expect(stripVizierHeader(T2).startsWith("ID\t")).toBe(true);
    expect(stripVizierHeader(T2)).not.toContain("2026-12-09");
  });
  it("reads columns by name, skipping the units and dashes lines and blank lines", () => {
    const rows = parseVizierTsv(T2);
    expect(rows.length).toBe(2);
    expect(rows[0]!.ID).toBe("00424433+4116074");
    expect(rows[1]!.cz).toBe("");
  });
  it("2MRS: place, Ks, redshift (none is null), type", () => {
    const r = parse2mrs(T2);
    expect(r[0]).toEqual({ id: "00424433+4116074", ra: 10.68471, dec: 41.26875, cz: -300, kmag: 0.743, type: "3A2s" });
    expect(r[1]!.cz).toBeNull();
  });
  it("Cosmicflows-4: PGC, place, distance modulus, CMB speed", () => {
    const r = parseCf4(CF.split("\n").slice(1).join("\n"));
    expect(r).toEqual([{ pgc: 2, ra: 0.007, dec: 47.2745, dm: 34.535, vcmb: 4726 }]);
  });
  it("sexagesimal places, the sign on the degrees", () => {
    expect(sexagesimal("00 42 44.3", "+41 16 09")).toEqual([(0 + 42 / 60 + 44.3 / 3600) * 15, 41 + 16 / 60 + 9 / 3600]);
    const [, d] = sexagesimal("01 00 09.4", "-00 42 33");
    expect(d).toBeCloseTo(-(42 / 60 + 33 / 3600), 12);
  });
  it("the Local Group table: names, distance in kpc, V, half-light radius, speed; rows with no distance are kept for the merge to drop", () => {
    const r = parseLocalGroup(LG);
    expect(r.map((x) => x.name)).toEqual(["The Galaxy", "Andromeda", "Sculptor"]);
    expect(r[1]).toMatchObject({ other: "M31", subgroup: "M31", type: "Sb", dKpc: 783, vmag: 3.4, r1Arcmin: null, hrv: -300 });
    expect(r[2]!.r1Arcmin).toBe(11.3);
  });
});
