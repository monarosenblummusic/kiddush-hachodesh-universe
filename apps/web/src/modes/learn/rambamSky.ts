/**
 * The Rambam's quantities where they live on the sky (ARCHITECTURE 8, "Drawing"; PHASE3-AUDIT S2): mean and true
 * Sun and Moon as marks on the ecliptic, the head (node) as a marker, the latitude as a short arc at right angles,
 * and the first longitude as an arc from the true Sun to the true Moon. They light up with the stations of
 * Lesson 3 (STORYBOARDS 3, Lesson 3, beat 5). His longitudes are of date; the app draws the J2000 ecliptic, so
 * each is carried across by the precession between the two at that moment.
 */
import { visibility } from "@khu/calendar";
import { bodyPosition, eclipticOfDate } from "@khu/ephemeris";

const ARCSEC = 3600;

export type RambamMark = { id: "meanSun" | "trueSun" | "meanMoon" | "trueMoon" | "head" | "moonLat"; lonDeg: number; latDeg: number };
export type RambamArc = { id: "latitude" | "long1"; fromLonDeg: number; fromLatDeg: number; toLonDeg: number; toLatDeg: number };
export type RambamSky = { marks: RambamMark[]; arcs: RambamArc[] };

/** What the first `stage` stations of the Rambam's calculation for Hebrew date (y, m, d) put on the sky; longitudes of date, degrees. */
export function rambamSky(y: number, m: number, d: number, stage: number): RambamSky {
  const r = visibility(y, m, d);
  const marks: RambamMark[] = [];
  const arcs: RambamArc[] = [];
  if (stage >= 1) marks.push({ id: "meanSun", lonDeg: r.meanSun / ARCSEC, latDeg: 0 }, { id: "trueSun", lonDeg: r.trueSun / ARCSEC, latDeg: 0 });
  if (stage >= 2) marks.push({ id: "meanMoon", lonDeg: r.meanMoon / ARCSEC, latDeg: 0 });
  if (stage >= 3 && r.trueMoon !== undefined) marks.push({ id: "trueMoon", lonDeg: r.trueMoon / ARCSEC, latDeg: 0 });
  if (stage >= 4 && r.trueMoon !== undefined && r.node !== undefined && r.lat1 !== undefined) {
    const moon = r.trueMoon / ARCSEC;
    const lat = r.lat1 / ARCSEC;
    marks.push({ id: "head", lonDeg: r.node / ARCSEC, latDeg: 0 }, { id: "moonLat", lonDeg: moon, latDeg: lat });
    arcs.push({ id: "latitude", fromLonDeg: moon, fromLatDeg: 0, toLonDeg: moon, toLatDeg: lat });
  }
  if (stage >= 5 && r.trueMoon !== undefined) {
    arcs.push({ id: "long1", fromLonDeg: r.trueSun / ARCSEC, fromLatDeg: 0, toLonDeg: r.trueMoon / ARCSEC, toLatDeg: 0 });
  }
  return { marks, arcs };
}

/** A longitude on the ecliptic of date at `jd`, carried to the J2000 ecliptic the app draws (by the Sun's two longitudes). */
export function j2000LonOf(lonOfDateDeg: number, jd: number): number {
  const sun = bodyPosition("Sun", jd);
  const earth = bodyPosition("Earth", jd);
  const sunJ2000 = (Math.atan2(sun.y - earth.y, sun.x - earth.x) * 180) / Math.PI;
  const shift = ((sunJ2000 - eclipticOfDate("Sun", jd).lon + 540) % 360) - 180;
  return lonOfDateDeg + shift;
}
