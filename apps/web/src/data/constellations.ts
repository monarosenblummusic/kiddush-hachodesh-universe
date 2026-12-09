/** Loads data/constellations.json once (U3 item 5). */
import { parseConstellations, type Constellations } from "../world/constellationLines.ts";

let p: Promise<Constellations | null> | null = null;
export function loadConstellations(): Promise<Constellations | null> {
  p ??= fetch("/data/constellations.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (j ? parseConstellations(j) : null))
    .catch(() => null);
  return p;
}
