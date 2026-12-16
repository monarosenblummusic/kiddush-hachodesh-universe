/** Loads data/smallbodies/ (U5): the asteroid file and its names, the gap histogram and the counts, when first wanted. */
import { decodeSmallBodies, type SmallBodyFile, type SmallClass } from "@khu/ephemeris";

export type AsteroidNamed = { index: number; name: string; designation: string; H: number; diameterKm: number | null; cls: SmallClass };
export type AsteroidInfo = {
  read: string;
  counts: Record<SmallClass, number>;
  numberedMainBelt: number;
  spacing: { medianNearestKm: number; sample: number; ofNumbered: number; atJd: number };
  gaps: { fromAu: number; binAu: number; counts: number[] };
  named: AsteroidNamed[];
};

let file: SmallBodyFile | null = null;
let info: AsteroidInfo | null = null;
let p: Promise<SmallBodyFile | null> | null = null;

export const asteroidFile = (): SmallBodyFile | null => file;
export const asteroidInfo = (): AsteroidInfo | null => info;

export function loadAsteroids(onLoaded?: () => void): Promise<SmallBodyFile | null> {
  p ??= Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/smallbodies/asteroids.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)),
    fetch(`${import.meta.env.BASE_URL}data/smallbodies/asteroids.json`).then((r) => (r.ok ? (r.json() as Promise<AsteroidInfo>) : null)),
  ])
    .then(([b, j]) => {
      info = j;
      return b ? (file = decodeSmallBodies(b)) : null;
    })
    .catch(() => null);
  if (onLoaded) void p.then((f) => f && onLoaded());
  return p;
}
