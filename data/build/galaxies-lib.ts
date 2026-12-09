/** Parsing the VizieR tables of the galaxy build (U4 step 4): 2MRS, Cosmicflows-4, the Local Group. */
import type { Cf4Row, LocalGroupRow, TwoMrsRow } from "../../packages/catalog/src/galaxies.ts";

/** The VizieR header lines start with '#' and hold the date of the request; the hash pins what follows. */
export const stripVizierHeader = (text: string): string =>
  text
    .split("\n")
    .filter((l) => !l.startsWith("#"))
    .join("\n")
    .replace(/^\n+/, "");

/** Rows of a VizieR asu-tsv table as objects keyed by column name (values trimmed). */
export function parseVizierTsv(text: string): Record<string, string>[] {
  const lines = stripVizierHeader(text)
    .split("\n")
    .filter((l) => l.trim() !== "");
  const head = lines[0]!.split("\t").map((h) => h.trim());
  return lines.slice(3).map((l) => {
    const cells = l.split("\t");
    return Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? "").trim()]));
  });
}

const num = (s: string | undefined): number | null => (s === undefined || s === "" ? null : Number(s));

export const parse2mrs = (text: string): TwoMrsRow[] =>
  parseVizierTsv(text).map((r) => ({ id: r.ID!, ra: Number(r.RAJ2000), dec: Number(r.DEJ2000), cz: num(r.cz), kmag: num(r.Ktmag), type: r.type ?? "" }));

export const parseCf4 = (text: string): Cf4Row[] =>
  parseVizierTsv(text).map((r) => ({ pgc: Number(r.PGC), ra: Number(r.RAJ2000), dec: Number(r.DEJ2000), dm: Number(r.DM), vcmb: Number(r.Vcmb) }));

/** "hh mm ss.s", "±dd mm ss" → degrees. */
export function sexagesimal(ra: string, dec: string): [number, number] {
  const [h, m, s] = ra.trim().split(/\s+/).map(Number);
  const neg = dec.trim().startsWith("-");
  const [d, dm, ds] = dec.trim().replace(/^[+-]/, "").split(/\s+/).map(Number);
  const deg = d! + dm! / 60 + ds! / 3600;
  return [(h! + m! / 60 + s! / 3600) * 15, neg ? -deg : deg];
}

export const parseLocalGroup = (text: string): LocalGroupRow[] =>
  parseVizierTsv(text).map((r) => {
    const [ra, dec] = sexagesimal(r.RAJ2000!, r.DEJ2000!);
    return {
      name: r.Name!,
      other: r.OName ?? "",
      subgroup: r.SubG ?? "",
      type: r.MType ?? "",
      ra,
      dec,
      dKpc: num(r.D) ?? 0,
      vmag: num(r.Vmag),
      r1Arcmin: num(r.R1),
      hrv: num(r.HRV),
    };
  });
