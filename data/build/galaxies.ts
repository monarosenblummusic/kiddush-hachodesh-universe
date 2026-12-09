/**
 * Builds apps/web/public/data/galaxies/ (U4 step 4; ARCHITECTURE 9): every galaxy of the 2MASS Redshift Survey,
 * Cosmicflows-4 and the Local Group table, merged once per galaxy (packages/catalog mergeGalaxies).
 *
 *   node data/build/galaxies.ts     (downloads into data/build/.cache)
 *
 * The tables come from VizieR's mirror at the Center for Astrophysics (flag U4-A2: CDS in Strasbourg is down). The
 * header lines VizieR adds carry the date of the request, so each download is pinned by the SHA-256 of the rest.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { countInBand, encodeGalaxies, mergeGalaxies } from "../../packages/catalog/src/galaxies.ts";
import { parse2mrs, parseCf4, parseLocalGroup, stripVizierHeader } from "./galaxies-lib.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "apps", "web", "public", "data");
const CACHE = join(HERE, ".cache");
const VIZIER = "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-out.max=unlimited&-oc.form=dec";
const VIZIER_TERMS =
  "VizieR (CDS): free for scientific and educational use; commercial use is subject to the rules of each catalogue's origin. Cite the authors and the publisher.";
const VIZIER_CREDIT = "This research has made use of the VizieR catalogue access tool, CDS, Strasbourg, France (DOI 10.26093/cds/vizier).";

export const TABLES = {
  twoMrs: {
    file: "2mrs.tsv",
    name: "2MASS Redshift Survey (Huchra et al. 2012, ApJS 199, 26), VizieR J/ApJS/199/26/table3",
    version: "VizieR, downloaded 9 December 2026",
    url: `${VIZIER}&-source=J/ApJS/199/26/table3&-out=ID,RAJ2000,DEJ2000,GLON,GLAT,Ktmag,cz,e_cz,type,b/a`,
    sha256: "474aa3d18d143de86b5d98fa9243c5c108a361557ddd3dbdea7f8e59357467d8",
    licence: VIZIER_TERMS,
    credit: `Huchra, J. P. et al. 2012, "The 2MASS Redshift Survey — Description and Data Release", ApJS 199, 26. ${VIZIER_CREDIT}`,
  },
  cf4: {
    file: "cf4.tsv",
    name: "Cosmicflows-4 (Tully et al. 2023, ApJ 944, 94), VizieR J/ApJ/944/94/table2",
    version: "VizieR, downloaded 9 December 2026",
    url: `${VIZIER}&-source=J/ApJ/944/94/table2&-out=PGC,1PGC,Vcmb,DM,e_DM,RAJ2000,DEJ2000,GLON,GLAT`,
    sha256: "9c811652ce401f788bf920be137d4bef96365ceade574f881db2da442727908c",
    licence: VIZIER_TERMS,
    credit: `Tully, R. B. et al. 2023, "Cosmicflows-4", ApJ 944, 94. ${VIZIER_CREDIT}`,
  },
  localGroup: {
    file: "lg.tsv",
    name: "Nearby dwarf galaxies of the Local Group and around it (McConnachie 2012, AJ 144, 4), VizieR J/AJ/144/4/catalog",
    version: "VizieR, downloaded 9 December 2026",
    url: `${VIZIER}&-source=J/AJ/144/4/catalog&-out=SubG,n_Name,Name,OName,MType,RAJ2000,DEJ2000,GLON,GLAT,D,(m-M),Vmag,R1,PA,Ell,HRV`,
    sha256: "9b333e76c681fb1988e79f81f3c944d3f3051acf23ead2e1e08e1546057fbbe7",
    licence: VIZIER_TERMS,
    credit: `McConnachie, A. W. 2012, "The observed properties of dwarf galaxies in and around the Local Group", AJ 144, 4 (each row's own sources are listed in the paper). ${VIZIER_CREDIT}`,
  },
} as const;

const sha256 = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");

async function table(t: (typeof TABLES)[keyof typeof TABLES]): Promise<string> {
  const p = join(CACHE, t.file);
  let raw: string;
  if (existsSync(p)) raw = readFileSync(p, "utf8");
  else {
    const res = await fetch(t.url);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${t.url}`);
    raw = await res.text();
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(p, raw);
  }
  const body = stripVizierHeader(raw);
  const h = sha256(body);
  if (h !== t.sha256) throw new Error(`${t.file} hash is ${h}, expected ${t.sha256}. Pin the new download deliberately.`);
  return body;
}

const twoMrs = parse2mrs(await table(TABLES.twoMrs));
const cf4 = parseCf4(await table(TABLES.cf4));
const lgRows = parseLocalGroup(await table(TABLES.localGroup));
const { galaxies, report } = mergeGalaxies(twoMrs, cf4, lgRows);

const dir = join(OUT, "galaxies");
mkdirSync(dir, { recursive: true });
const bin = new Uint8Array(encodeGalaxies(galaxies));
writeFileSync(join(dir, "galaxies.bin"), bin);
const ids = JSON.stringify({ format: "khu-galaxy-ids-1", ids: galaxies.map((g) => g.id) });
writeFileSync(join(dir, "ids.json"), ids);
const byName = new Map(lgRows.map((r) => [r.name, r]));
const lg = JSON.stringify({
  format: "khu-local-group-1",
  galaxies: galaxies
    .filter((g) => g.distanceFrom === "localGroup")
    .map((g) => {
      const r = byName.get(g.name!)!;
      return { name: r.name, other: r.other, subgroup: r.subgroup, type: r.type, dKpc: r.dKpc, vmag: r.vmag, r1Arcmin: r.r1Arcmin };
    }),
});
writeFileSync(join(dir, "local-group.json"), lg);

const band10 = countInBand(galaxies, 10);
const sources = [
  { ...TABLES.twoMrs, sha256: TABLES.twoMrs.sha256 },
  { ...TABLES.cf4, sha256: TABLES.cf4.sha256 },
  { ...TABLES.localGroup, sha256: TABLES.localGroup.sha256 },
].map(({ file: _f, ...s }) => s);
// The credits page reads one source per file (ui/credits.ts); the three tables are credited together, each in its own words.
const source = {
  name: "Galaxy catalogues: 2MASS Redshift Survey, Cosmicflows-4, Local Group (McConnachie 2012)",
  version: "VizieR, downloaded 9 December 2026",
  url: "https://vizier.cfa.harvard.edu/",
  licence: VIZIER_TERMS,
  credit: [TABLES.twoMrs, TABLES.cf4, TABLES.localGroup].map((t) => t.credit.replace(` ${VIZIER_CREDIT}`, "")).join(" ") + ` ${VIZIER_CREDIT}`,
};
const entries = [
  {
    path: "galaxies/galaxies.bin",
    description: `${report.galaxies} galaxies, J2000 ecliptic from the Sun in Mpc with 2MRS Ks (format in packages/catalog/src/galaxies.ts): ${report.localGroup} from the Local Group table, ${report.paired} in both 2MRS and Cosmicflows-4, distances from Cosmicflows-4 where it has one, else redshift at H0 = 70`,
    bytes: bin.byteLength,
    sha256: sha256(bin),
    count: report.galaxies,
    report: { ...report, withinTenDegreesOfTheGalacticPlane: band10.inside },
    source,
    sources,
    builtBy: "data/build/galaxies.ts",
  },
  { path: "galaxies/ids.json", description: "Each galaxy's catalogue name, in the order of galaxies.bin", bytes: Buffer.byteLength(ids), sha256: sha256(ids), source, builtBy: "data/build/galaxies.ts" },
  { path: "galaxies/local-group.json", description: "The Local Group galaxies' names, types, distances and sizes (McConnachie 2012), the first rows of galaxies.bin", bytes: Buffer.byteLength(lg), sha256: sha256(lg), source, builtBy: "data/build/galaxies.ts" },
];
const manifestPath = join(OUT, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { files: { path: string }[] };
manifest.files = [...manifest.files.filter((f) => !entries.some((e) => e.path === f.path)), ...entries];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify(entries[0]!.report), bin.byteLength, "bytes");
