import { describe, expect, it } from "vitest";
import { groupHosts, parseExoCsv } from "./exoplanets-lib.ts";

const CSV = `pl_name,hostname,hip_name,gaia_dr3_id,sy_dist,ra,dec,pl_orbsmax,pl_orbper,pl_orbeccen,pl_orbincl,pl_rade,pl_bmasse,pl_tranmid,disc_year,discoverymethod,sy_pnum
"Proxima Cen b","Proxima Cen","HIP 70890","Gaia DR3 5853498713190525696",1.30119000,217.3934657,-62.6761821,0.04856,11.18427,0.02,,1.07,1.07,,2016,"Radial Velocity",2
"Proxima Cen d","Proxima Cen","HIP 70890","Gaia DR3 5853498713190525696",1.30119000,217.3934657,-62.6761821,0.02885,5.12338,0.04,,0.81,0.26,,2022,"Radial Velocity",2
"Far b","Far",,"Gaia DR3 123",900,10,20,,3.5,,88.5,1.2,,2455000.5,2020,"Transit",1
"Nowhere b","Nowhere",,,,,,1.0,365,,,,,,2001,"Imaging",1`;

describe("NASA Exoplanet Archive rows", () => {
  it("parses quoted fields, numbers and blanks", () => {
    const r = parseExoCsv(CSV);
    expect(r.length).toBe(4);
    expect(r[0]).toMatchObject({ name: "Proxima Cen b", host: "Proxima Cen", hip: 70890, gaia: "5853498713190525696", a: 0.04856, period: 11.18427, e: 0.02, incl: null, method: "Radial Velocity", year: 2016 });
    expect(r[2]).toMatchObject({ hip: null, gaia: "123", a: null, incl: 88.5, tranmid: 2455000.5 });
    expect(r[3]!.gaia).toBeNull();
  });
  it("groups planets by host, inner first, and matches hosts by HIP to HYG, then by Gaia id", () => {
    const hygByHip = new Map([[70890, 70667]]);
    const gaiaIds = new Set(["123"]);
    const { hosts, report } = groupHosts(parseExoCsv(CSV), hygByHip, gaiaIds);
    expect(hosts.map((h) => h.star)).toEqual(["hyg:70667", "gaia:123"]);
    expect(hosts[0]!.planets.map((p) => p.name)).toEqual(["Proxima Cen d", "Proxima Cen b"]);
    expect(report).toEqual({ planets: 4, hosts: 3, matchedHosts: 2, matchedPlanets: 3, byHip: 1, byGaia: 1 });
  });
  it("two hosts on one catalogue star (a pair HIP does not split) become one host with both names", () => {
    const pair = parseExoCsv(`pl_name,hostname,hip_name,gaia_dr3_id,sy_dist,ra,dec,pl_orbsmax,pl_orbper,pl_orbeccen,pl_orbincl,pl_rade,pl_bmasse,pl_tranmid,disc_year,discoverymethod,sy_pnum
"HD 1 A b","HD 1 A","HIP 5",,10,0,0,2,,,,,,,2010,"Radial Velocity",1
"HD 1 B b","HD 1 B","HIP 5",,10,0,0,1,,,,,,,2011,"Radial Velocity",1`);
    const { hosts, report } = groupHosts(pair, new Map([[5, 9]]), new Set());
    expect(hosts).toHaveLength(1);
    expect(hosts[0]!.name).toBe("HD 1 A, HD 1 B");
    expect(hosts[0]!.planets.map((p) => p.name)).toEqual(["HD 1 B b", "HD 1 A b"]);
    expect(report.matchedHosts).toBe(1);
  });
});
