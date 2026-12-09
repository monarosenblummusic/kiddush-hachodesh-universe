/**
 * Constellation lines tied to stars (U3 item 5): d3-celestial's lines are drawn between J2000 places; each place is
 * matched to the HYG star there, so the lines can follow the stars when you move or when deep time runs.
 */

export type LinePlace = [lonDeg: number, latDeg: number];
/** A star that a line may end on: its J2000 direction (unit vector, equatorial axes) and apparent magnitude from the Sun. */
export type Candidate = { id: string; dir: [number, number, number]; mag: number };

const DEG = Math.PI / 180;
/** A place's unit vector, equatorial J2000: d3-celestial writes right ascension as longitude in −180…180°. */
export function placeDir([lon, lat]: LinePlace): [number, number, number] {
  const a = (((lon % 360) + 360) % 360) * DEG;
  const d = lat * DEG;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

/** A brighter star this close to the nearest match is taken instead (degrees): catalogue places of a close pair can be off by a minute. */
export const PAIR_DEG = 0.05;

/** The star nearest each place within `maxDeg`; throws naming the place when none is near enough. */
export function matchPlaces(places: readonly LinePlace[], stars: readonly Candidate[], maxDeg: number): string[] {
  const cosMax = Math.cos(maxDeg * DEG);
  return places.map((p) => {
    const v = placeDir(p);
    const near: { s: Candidate; deg: number }[] = [];
    for (const s of stars) {
      const c = v[0] * s.dir[0] + v[1] * s.dir[1] + v[2] * s.dir[2];
      if (c >= cosMax) near.push({ s, deg: Math.acos(Math.min(1, c)) / DEG });
    }
    if (near.length === 0) throw new Error(`no star within ${maxDeg}° of the line place ${p[0]}, ${p[1]}`);
    // The nearest, unless a brighter star sits within PAIR_DEG of it: a close pair is drawn to its brighter star.
    const nearest = Math.min(...near.map((n) => n.deg));
    const pair = near.filter((n) => n.deg <= nearest + PAIR_DEG);
    pair.sort((a, b) => a.s.mag - b.s.mag || a.deg - b.deg);
    return pair[0]!.s.id;
  });
}
