/** Loads data/constellations.json once (U3 item 5). */
import { parseConstellations, type Constellations } from "../world/constellationLines.ts";
import { useStarCatalogue } from "../world/starCatalogue.ts";

let p: Promise<Constellations | null> | null = null;
export function loadConstellations(): Promise<Constellations | null> {
  p ??= fetch("/data/constellations.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j) return null;
      const c = parseConstellations(j);
      useStarCatalogue(c); // the Journeys' named stars (U3)
      return c;
    })
    .catch(() => null);
  return p;
}
