/**
 * The pure parts of the U3 catalogue build (ARCHITECTURE 9.1, 9.2): Gaia nearby-star rows (GCNS) to stars at
 * J2000.0, HYG rows to tile stars, and HYG's names. No network, no files: catalog.ts does that.
 */
import type { CatStar } from "../../packages/catalog/src/index.ts";
import {
  DEFAULT_BV,
  absoluteMagnitude,
  gaiaBpRpFromBv,
  gaiaToJohnson,
  starPosition,
  starState,
  vNorm,
  type Vec3,
} from "../../packages/sky/src/index.ts";
import { eqToEcl, splitCsv, type HygStar } from "./stars-lib.ts";

/** Gaia EDR3's reference epoch. */
export const GAIA_EPOCH = 2016;

export type GcnsRow = {
  sourceId: bigint;
  ra: number;
  dec: number;
  parallax: number;
  pmra: number;
  pmdec: number;
  rv: number;
  g: number;
  bp: number;
  rp: number;
  hip: number | null;
};

export function parseGcnsCsv(text: string): GcnsRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const head = lines[0]!.split(",");
  const col = (n: string) => {
    const i = head.indexOf(n);
    if (i < 0) throw new Error(`GCNS column ${n} is missing`);
    return i;
  };
  const c = {
    id: col("source_id"), ra: col("ra"), dec: col("dec"), plx: col("parallax"), pmra: col("pmra"), pmdec: col("pmdec"),
    rv: col("adoptedrv"), g: col("phot_g_mean_mag"), bp: col("phot_bp_mean_mag"), rp: col("phot_rp_mean_mag"), hip: col("hip"),
  };
  const num = (s: string | undefined) => (s === undefined || s === "" ? Number.NaN : Number(s));
  return lines.slice(1).map((line) => {
    const f = line.split(",");
    const rv = num(f[c.rv]);
    const hip = num(f[c.hip]);
    return {
      sourceId: BigInt(f[c.id]!),
      ra: num(f[c.ra]), dec: num(f[c.dec]), parallax: num(f[c.plx]), pmra: num(f[c.pmra]), pmdec: num(f[c.pmdec]),
      rv: Number.isFinite(rv) ? rv : 0,
      g: num(f[c.g]), bp: num(f[c.bp]), rp: num(f[c.rp]),
      hip: Number.isFinite(hip) ? hip : null,
    };
  });
}

/** SPEC-SKY 3.1 and 3.6 at Gaia's epoch, then carried back to J2000.0 along the star's straight line (3.2). */
export function gaiaRowToStar(r: GcnsRow): { star: CatStar & { id: bigint }; noColour: boolean; colourFlagged: boolean } {
  const st = starState(r.ra, r.dec, r.parallax, Number.isFinite(r.pmra) ? r.pmra : 0, Number.isFinite(r.pmdec) ? r.pmdec : 0, r.rv);
  const pos: Vec3 = starPosition(st.r0, st.v, GAIA_EPOCH, 2000);
  const noColour = !(Number.isFinite(r.bp) && Number.isFinite(r.rp));
  const bpRp = noColour ? gaiaBpRpFromBv(DEFAULT_BV) : r.bp - r.rp;
  const j = gaiaToJohnson(r.g, bpRp);
  return {
    star: { id: r.sourceId, pos, vel: st.v, absMag: absoluteMagnitude(j.v, vNorm(st.r0)), bv: j.bv },
    noColour,
    colourFlagged: j.flagged,
  };
}

export function hygToCatStar(s: HygStar): CatStar {
  const p = eqToEcl(s.pos);
  const v = eqToEcl(s.vel);
  return { id: s.id, pos: [p.x, p.y, p.z], vel: [v.x, v.y, v.z], absMag: s.absmag, bv: s.ci };
}

export type StarNames = { proper?: string; bf?: string; con?: string; hip?: number; hd?: number; hr?: number; gl?: string };

/** HYG's names and catalogue numbers, by HYG id; stars with none are left out. */
export function hygNames(text: string): Map<number, StarNames> {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const head = splitCsv(lines[0]!);
  const ix = (n: string) => head.indexOf(n);
  const c = { id: ix("id"), proper: ix("proper"), bf: ix("bf"), con: ix("con"), hip: ix("hip"), hd: ix("hd"), hr: ix("hr"), gl: ix("gl") };
  const out = new Map<number, StarNames>();
  for (const line of lines.slice(1)) {
    const f = splitCsv(line);
    const id = Number(f[c.id]);
    if (id === 0) continue;
    const n: StarNames = {};
    const str = (i: number) => (f[i] ?? "").trim();
    const int = (i: number) => (str(i) === "" ? undefined : Number(str(i)));
    if (str(c.proper)) n.proper = str(c.proper);
    if (str(c.bf)) n.bf = str(c.bf);
    if (str(c.con)) n.con = str(c.con);
    const hip = int(c.hip);
    const hd = int(c.hd);
    const hr = int(c.hr);
    if (hip !== undefined) n.hip = hip;
    if (hd !== undefined) n.hd = hd;
    if (hr !== undefined) n.hr = hr;
    if (str(c.gl)) n.gl = str(c.gl);
    if (Object.keys(n).length) out.set(id, n);
  }
  return out;
}
