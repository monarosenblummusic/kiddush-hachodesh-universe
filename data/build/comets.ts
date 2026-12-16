/**
 * Builds packages/ephemeris/src/data/comets.data.ts (U5, docs/U5-PLAN.md section 2): the orbits of the comets the app
 * teaches with, from the JPL Small-Body Database API (perihelion distance q, eccentricity e, the angles, the time of
 * perihelion tp, at each comet's own epoch), and the nucleus diameter where SBDB lists one.
 *
 *   node data/build/comets.ts      (needs the network; the output is committed, never edited by hand)
 *
 * What each comet is known for (the meteor shower it feeds, the spacecraft that visited it) is written here, by hand,
 * with its source: showers from the IAU Meteor Data Center's list of established showers and their parent bodies;
 * missions from NASA's and ESA's mission pages.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "packages", "ephemeris", "src", "data", "comets.data.ts");
const READ = "16 December 2026";

const COMETS = [
  { id: "Halley", sstr: "1P", shower: ["Orionids", "EtaAquariids"], visited: ["Giotto1986", "Vega1986"] },
  { id: "Encke", sstr: "2P", shower: ["Taurids"], visited: [] },
  { id: "Tempel1", sstr: "9P", shower: [], visited: ["DeepImpact2005", "StardustNExT2011"] },
  { id: "PonsBrooks", sstr: "12P", shower: [], visited: [] },
  { id: "GiacobiniZinner", sstr: "21P", shower: ["Draconids"], visited: ["ICE1985"] },
  { id: "TempelTuttle", sstr: "55P", shower: ["Leonids"], visited: [] },
  { id: "ChuryumovGerasimenko", sstr: "67P", shower: [], visited: ["Rosetta2014"] },
  { id: "Wild2", sstr: "81P", shower: [], visited: ["Stardust2004"] },
  { id: "Hartley2", sstr: "103P", shower: [], visited: ["Epoxi2010"] },
  { id: "SwiftTuttle", sstr: "109P", shower: ["Perseids"], visited: [] },
  { id: "HaleBopp", sstr: "C/1995 O1", shower: [], visited: [] },
  { id: "Hyakutake", sstr: "C/1996 B2", shower: [], visited: [] },
  { id: "Neowise", sstr: "C/2020 F3", shower: [], visited: [] },
  { id: "TsuchinshanAtlas", sstr: "C/2023 A3", shower: [], visited: [] },
] as const;

type Sbdb = { object: { fullname: string }; orbit: { epoch: string; equinox: string; elements: { name: string; value: string | null }[] }; phys_par?: { name: string; value: string }[] };

const rows: string[] = [];
for (const c of COMETS) {
  const res = await fetch(`https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(c.sstr)}&phys-par=1&full-prec=1`);
  if (!res.ok) throw new Error(`${c.sstr}: ${res.status}`);
  const d = (await res.json()) as Sbdb;
  if (d.orbit.equinox !== "J2000") throw new Error(`${c.id}: equinox ${d.orbit.equinox}`);
  const el = Object.fromEntries(d.orbit.elements.map((e) => [e.name, e.value === null ? NaN : Number(e.value)]));
  const ph = Object.fromEntries((d.phys_par ?? []).map((p) => [p.name, Number(p.value)]));
  const diameter = Number.isFinite(ph.diameter) ? ph.diameter : null;
  const periodDays = Number.isFinite(el.per!) && el.e! < 1 ? el.per! : null;
  rows.push(
    `  { id: "${c.id}", name: ${JSON.stringify(d.object.fullname.trim())}, epochJd: ${Number(d.orbit.epoch)}, qAu: ${el.q}, e: ${el.e}, iDeg: ${el.i}, nodeDeg: ${el.om}, periArgDeg: ${el.w}, tpJd: ${el.tp}, periodDays: ${periodDays}, diameterKm: ${diameter}, shower: ${JSON.stringify(c.shower)}, visited: ${JSON.stringify(c.visited)} },`,
  );
}

writeFileSync(
  OUT,
  `/**
 * Comet orbits (U5): JPL Small-Body Database API, osculating elements at each comet's epoch, J2000 ecliptic, read
 * ${READ}. Built by data/build/comets.ts; do not edit by hand. Showers: IAU Meteor Data Center; visits: NASA and ESA.
 */
export const COMET_ROWS = [
${rows.join("\n")}
] as const;
`,
);
console.log(rows.length, "comets");
