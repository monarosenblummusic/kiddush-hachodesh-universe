/**
 * NASA Exoplanet Archive planets (U3 item 6; ARCHITECTURE 9): the Planetary Systems Composite table, grouped by host
 * star and tied to the star in our catalogue: by Hipparcos number to HYG, else by Gaia DR3 id to the Gaia tiles
 * (GCNS source ids are EDR3's, the same as DR3's).
 */
import { splitCsv } from "./stars-lib.ts";

export type ExoRow = {
  name: string;
  host: string;
  hip: number | null;
  gaia: string | null;
  distPc: number | null;
  /** Semi-major axis, AU. */
  a: number | null;
  /** Orbital period, days. */
  period: number | null;
  e: number | null;
  /** Inclination to the plane of the sky seen from the Earth, degrees. */
  incl: number | null;
  /** Radius, Earth radii; mass (or minimum mass), Earth masses. */
  radius: number | null;
  mass: number | null;
  /** A time of transit (JD), when it transits. */
  tranmid: number | null;
  year: number | null;
  method: string;
};

const num = (s: string | undefined): number | null => {
  if (s === undefined || s.trim() === "") return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
};

export function parseExoCsv(text: string): ExoRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  const head = splitCsv(lines[0]!);
  const c = (n: string) => {
    const i = head.indexOf(n);
    if (i < 0) throw new Error(`no column ${n}`);
    return i;
  };
  const k = {
    name: c("pl_name"), host: c("hostname"), hip: c("hip_name"), gaia: c("gaia_dr3_id"), dist: c("sy_dist"), a: c("pl_orbsmax"), per: c("pl_orbper"),
    e: c("pl_orbeccen"), i: c("pl_orbincl"), r: c("pl_rade"), m: c("pl_bmasse"), t: c("pl_tranmid"), year: c("disc_year"), method: c("discoverymethod"),
  };
  return lines.slice(1).map((l) => {
    const f = splitCsv(l);
    const hip = /^HIP (\d+)/.exec(f[k.hip] ?? "");
    const gaia = /^Gaia DR3 (\d+)$/.exec(f[k.gaia] ?? "");
    return {
      name: f[k.name]!, host: f[k.host]!, hip: hip ? Number(hip[1]) : null, gaia: gaia ? gaia[1]! : null, distPc: num(f[k.dist]),
      a: num(f[k.a]), period: num(f[k.per]), e: num(f[k.e]), incl: num(f[k.i]), radius: num(f[k.r]), mass: num(f[k.m]), tranmid: num(f[k.t]),
      year: num(f[k.year]), method: f[k.method] ?? "",
    };
  });
}

export type Planet = Omit<ExoRow, "host" | "hip" | "gaia" | "distPc">;
export type Host = { star: string; name: string; planets: Planet[] };
export type ExoReport = { planets: number; hosts: number; matchedHosts: number; matchedPlanets: number; byHip: number; byGaia: number };

const inner = (x: Planet, y: Planet) => (x.a ?? Infinity) - (y.a ?? Infinity) || (x.period ?? Infinity) - (y.period ?? Infinity) || x.name.localeCompare(y.name);

/** Hosts found in our catalogue, as "hyg:<id>" or "gaia:<source id>", planets inner first (by a, then period). */
export function groupHosts(rows: readonly ExoRow[], hygByHip: ReadonlyMap<number, number>, gaiaIds: ReadonlySet<string>): { hosts: Host[]; report: ExoReport } {
  const byHost = new Map<string, ExoRow[]>();
  for (const r of rows) byHost.set(r.host, [...(byHost.get(r.host) ?? []), r]);
  const hosts: Host[] = [];
  let byHip = 0, byGaia = 0, matchedPlanets = 0;
  for (const [name, ps] of byHost) {
    const hip = ps.find((p) => p.hip !== null)?.hip ?? null;
    const gaia = ps.find((p) => p.gaia !== null)?.gaia ?? null;
    let star: string | null = null;
    if (hip !== null && hygByHip.has(hip)) {
      star = `hyg:${hygByHip.get(hip)}`;
      byHip++;
    } else if (gaia !== null && gaiaIds.has(gaia)) {
      star = `gaia:${gaia}`;
      byGaia++;
    }
    if (!star) continue;
    matchedPlanets += ps.length;
    const planets = ps
      .map(({ host: _h, hip: _p, gaia: _g, distPc: _d, ...p }) => p)
      .sort(inner);
    const same = hosts.find((h) => h.star === star);
    if (same) {
      // A pair the catalogue holds as one star: one host, both names.
      same.name = `${same.name}, ${name}`;
      same.planets = [...same.planets, ...planets].sort(inner);
    } else hosts.push({ star, name, planets });
  }
  return { hosts, report: { planets: rows.length, hosts: byHost.size, matchedHosts: hosts.length, matchedPlanets, byHip, byGaia } };
}
