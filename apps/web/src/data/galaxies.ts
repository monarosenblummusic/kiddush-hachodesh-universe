/** Loads data/galaxies/ (U4, ARCHITECTURE 9): the galaxy file whole when first wanted; names when a card asks. */
import { decodeGalaxies, type GalaxyFile } from "@khu/catalog";

let file: GalaxyFile | null = null;
let p: Promise<GalaxyFile | null> | null = null;
type Names = { ids: string[]; localGroup: Map<string, { other: string; type: string }> };
let names: Names | null = null;
let np: Promise<Names | null> | null = null;

/** The galaxy file, once loaded. */
export const galaxyFile = (): GalaxyFile | null => file;

let lg: string[] = [];
/** The Local Group table's names, which are the first rows of the galaxy file. */
export const localGroupNames = (): readonly string[] => lg;

export function loadGalaxies(onLoaded?: () => void): Promise<GalaxyFile | null> {
  p ??= Promise.all([
    fetch("/data/galaxies/galaxies.bin").then((r) => (r.ok ? r.arrayBuffer() : null)),
    fetch("/data/galaxies/local-group.json").then((r) => (r.ok ? (r.json() as Promise<{ galaxies: { name: string }[] }>) : null)),
  ])
    .then(([b, j]) => {
      if (j) lg = j.galaxies.map((g) => g.name);
      return b ? (file = decodeGalaxies(b)) : null;
    })
    .catch(() => null);
  if (onLoaded) void p.then((f) => f && onLoaded());
  return p;
}

/** A galaxy's catalogue name ("PGC 41361", "2MASX J…", or the Local Group table's name), once the names have come. */
export const galaxyName = (i: number): string | null => names?.ids[i] ?? lg[i] ?? null;

export function loadGalaxyNames(): Promise<Names | null> {
  np ??= Promise.all([fetch("/data/galaxies/ids.json").then((r) => r.json()), fetch("/data/galaxies/local-group.json").then((r) => r.json())])
    .then(([a, b]: [{ ids: string[] }, { galaxies: { name: string; other: string; type: string }[] }]): Names => {
      names = { ids: a.ids, localGroup: new Map(b.galaxies.map((g) => [g.name, { other: g.other, type: g.type }])) };
      return names;
    })
    .catch(() => null);
  return np;
}
