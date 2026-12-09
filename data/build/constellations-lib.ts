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

/** The star nearest each place within `maxDeg`; throws naming the place when none is near enough. */
export function matchPlaces(places: readonly LinePlace[], stars: readonly Candidate[], maxDeg: number): string[] {
  const cosMax = Math.cos(maxDeg * DEG);
  return places.map((p) => {
    const v = placeDir(p);
    let best: Candidate | null = null;
    let bestC = cosMax;
    for (const s of stars) {
      const c = v[0] * s.dir[0] + v[1] * s.dir[1] + v[2] * s.dir[2];
      if (c >= bestC) {
        bestC = c;
        best = s;
      }
    }
    if (!best) throw new Error(`no star within ${maxDeg}° of the line place ${p[0]}, ${p[1]}`);
    return best.id;
  });
}
