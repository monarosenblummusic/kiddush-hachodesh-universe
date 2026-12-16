/**
 * packages/ephemeris — the only place that calls astronomy-engine
 * (ARCHITECTURE 7.3). All times are Julian Dates in UT. Vectors are in the
 * J2000 ecliptic (x toward the J2000 equinox, z toward the ecliptic pole).
 *
 * crescent() carries Yallop's q-test. Its constants were checked against
 * NAO Technical Note 69 itself on 8 December 2026 (STATUS.md, Phase 3).
 */
import * as A from "astronomy-engine";
import { baryState } from "./memo.ts";
import {
  FrameTree,
  MPC_M,
  PC_M,
  AU_M,
  quatFromBasis,
  quatIdentity,
  quatMultiply,
  scale,
  vec3,
  type Quaternion,
  type Vec3,
} from "@khu/frames";
import { J2000 } from "@khu/time";

export * from "./bodies.ts";
export * from "./data/planetFacts.data.ts";
export * from "./smallBodyFile.ts";
export * from "./comets.ts";

export const BODIES = ["Sun", "Mercury", "Venus", "Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"] as const;
export type Body = (typeof BODIES)[number];
export const PLANETS = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"] as const;

/** Mean radii in kilometres. */
export const BODY_RADIUS_KM: Record<Body, number> = {
  Sun: 695_700,
  Mercury: 2_439.7,
  Venus: 6_051.8,
  Earth: 6_371.0,
  Moon: 1_737.4,
  Mars: 3_389.5,
  Jupiter: 69_911,
  Saturn: 58_232,
  Uranus: 25_362,
  Neptune: 24_622,
};

/** Sidereal orbital periods in days, for drawing orbit lines. */
export const ORBITAL_PERIOD_DAYS: Record<(typeof PLANETS)[number], number> = {
  Mercury: 87.969,
  Venus: 224.701,
  Earth: 365.256,
  Mars: 686.98,
  Jupiter: 4332.59,
  Saturn: 10759.22,
  Uranus: 30688.5,
  Neptune: 60182,
};

export type Site = { lat: number; lon: number; elevationM: number };
export const JERUSALEM: Site = { lat: 31.778, lon: 35.2354, elevationM: 750 };

export const KM_PER_AU = AU_M / 1000;
const DEG = Math.PI / 180;

const time = (jd: number) => A.MakeTime(jd - J2000);
const jdOf = (t: A.AstroTime) => t.ut + J2000;
const observer = (s: Site) => new A.Observer(s.lat, s.lon, s.elevationM);

const EQJ_TO_ECL = A.Rotation_EQJ_ECL();
function eqjToEcl(v: A.Vector, factor = 1): Vec3 {
  const r = A.RotateVector(EQJ_TO_ECL, v);
  return vec3(r.x * factor, r.y * factor, r.z * factor);
}

/** Position relative to the Solar System barycentre, SOLAR frame, astronomical units. */
export function bodyPosition(body: Body, jd: number): Vec3 {
  const s = baryState(body, jd);
  return eqjToEcl(new A.Vector(s.x, s.y, s.z, s.t));
}

/** The Moon relative to the Earth's centre, EARTH frame, kilometres. */
export function moonGeocentric(jd: number): Vec3 {
  return eqjToEcl(A.GeoMoon(time(jd)), KM_PER_AU);
}

/**
 * Rotation carrying Earth-fixed vectors (x toward Greenwich on the equator,
 * z toward the north pole) into the J2000 ecliptic. Includes precession,
 * nutation and sidereal time; ignores polar motion.
 */
export function earthOrientation(jd: number): Quaternion {
  const t = time(jd);
  const gast = A.SiderealTime(t) * 15 * DEG;
  const eqdToEqj = A.Rotation_EQD_EQJ(t);
  const image = (x: number, y: number, z: number): Vec3 => {
    // Earth-fixed → equator of date: rotate by +GAST about the pole.
    const c = Math.cos(gast);
    const s = Math.sin(gast);
    const eqd = new A.Vector(c * x - s * y, s * x + c * y, z, t);
    return eqjToEcl(A.RotateVector(eqdToEqj, eqd));
  };
  return quatFromBasis(image(1, 0, 0), image(0, 1, 0), image(0, 0, 1));
}

/**
 * The Earth's north pole of date (precession and nutation), a unit vector in the J2000 ecliptic. In our time it
 * points toward ecliptic longitude 90°, 66.56° above the ecliptic; precession carries it round in about 25,800 years.
 */
export function earthPole(jd: number): Vec3 {
  const t = time(jd);
  return eqjToEcl(A.RotateVector(A.Rotation_EQD_EQJ(t), new A.Vector(0, 0, 1, t)));
}

/** The observer's position relative to the Earth's centre, EARTH frame, kilometres. */
export function observerPosition(jd: number, site: Site): Vec3 {
  return eqjToEcl(A.ObserverVector(time(jd), observer(site), false), KM_PER_AU);
}

/** Rotation carrying the observer's east-north-up axes into the J2000 ecliptic. */
export function topoRotation(jd: number, site: Site): Quaternion {
  const φ = site.lat * DEG;
  const λ = site.lon * DEG;
  const east = vec3(-Math.sin(λ), Math.cos(λ), 0);
  const north = vec3(-Math.sin(φ) * Math.cos(λ), -Math.sin(φ) * Math.sin(λ), Math.cos(φ));
  const up = vec3(Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ));
  return quatMultiply(earthOrientation(jd), quatFromBasis(east, north, up));
}

/**
 * Apparent geocentric longitude and latitude on the true ecliptic of date,
 * in degrees. This is what the Rambam's numbers are compared with (ARCHITECTURE 8).
 */
export function eclipticOfDate(body: Exclude<Body, "Earth">, jd: number): { lon: number; lat: number } {
  const t = time(jd);
  if (body === "Sun") {
    const s = A.SunPosition(t);
    return { lon: s.elon, lat: s.elat };
  }
  if (body === "Moon") {
    const m = A.EclipticGeoMoon(t);
    return { lon: m.lon, lat: m.lat };
  }
  const e = A.Ecliptic(A.GeoVector(body as A.Body, t, true));
  return { lon: e.elon, lat: e.elat };
}

/** Topocentric altitude and azimuth (from north, through east) in degrees, with standard refraction by default. */
export function horizontal(body: Exclude<Body, "Earth">, jd: number, site: Site, refraction = true): { alt: number; az: number } {
  const t = time(jd);
  const o = observer(site);
  const eq = A.Equator(body as A.Body, t, o, true, true);
  const h = A.Horizon(t, o, eq.ra, eq.dec, refraction ? "normal" : undefined);
  return { alt: h.altitude, az: h.azimuth };
}

function nextEvent(body: A.Body, direction: 1 | -1, jd: number, site: Site): number | null {
  const r = A.SearchRiseSet(body, observer(site), direction, time(jd), 2);
  return r ? jdOf(r) : null;
}

/** The first sunset after jd, or null if the Sun does not set within two days. */
export const sunset = (jd: number, site: Site) => nextEvent(A.Body.Sun, -1, jd, site);
/** The first sunrise after jd, or null if the Sun does not rise within two days. */
export const sunrise = (jd: number, site: Site) => nextEvent(A.Body.Sun, 1, jd, site);
/** The first moonset after jd, or null if the Moon does not set within two days. */
export const moonset = (jd: number, site: Site) => nextEvent(A.Body.Moon, -1, jd, site);
/** The first true (astronomical) new moon after jd. */
export function nextNewMoon(jd: number): number {
  const r = A.SearchMoonPhase(0, time(jd), 40);
  if (!r) throw new Error("no new moon found within 40 days");
  return jdOf(r);
}

/**
 * The Sun's transit (local noon) on the civil day that begins at jd (00:00 UT), seen from a site: its moment and
 * its geometric altitude, degrees (Phase 4, Lesson 5).
 */
export function sunNoon(jd: number, site: Site): { jd: number; altDeg: number } {
  const start = jd - site.lon / 360; // local midnight, near enough to find that day's transit
  const r = A.SearchHourAngle(A.Body.Sun, observer(site), 0, time(start));
  return { jd: jdOf(r.time), altDeg: r.hor.altitude };
}

/** Sunrise to sunset on the civil day that begins at jd (00:00 UT), hours, with standard refraction. */
export function dayLengthHours(jd: number, site: Site): number {
  const noon = sunNoon(jd, site).jd;
  const rise = A.SearchRiseSet(A.Body.Sun, observer(site), +1, time(noon - 0.5), 0.5);
  const set = A.SearchRiseSet(A.Body.Sun, observer(site), -1, time(noon), 0.5);
  if (!rise || !set) throw new Error("the Sun does not rise and set that day");
  return (jdOf(set) - jdOf(rise)) * 24;
}

/** The Earth's perihelion in a Gregorian year (JD, UT). */
export function perihelion(year: number): number {
  let a = A.SearchPlanetApsis(A.Body.Earth, time(jdOfCivilStart(year) - 200));
  for (let i = 0; i < 4 && (a.kind !== 0 || jdOf(a.time) < jdOfCivilStart(year)); i++) a = A.NextPlanetApsis(A.Body.Earth, a);
  return jdOf(a.time);
}
/**
 * 00:00 UT on 1 January of a proleptic Gregorian year, as a JD. Built from the year's number, not from Date.UTC,
 * which reads the years 0 to 99 as 1900 to 1999 (U6-AUDIT B2).
 */
export function jdOfCivilStart(year: number): number {
  const y = year + 4799; // the Fliegel–Van Flandern count from March of the year before, for 1 January
  return 1 + Math.floor((153 * 10 + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045 - 0.5;
}
const SEASON_LONGITUDE = { march: 0, june: 90, september: 180, december: 270 } as const;

export type Season = "march" | "june" | "september" | "december";
/** Equinox or solstice of a Gregorian year. */
export function equinox(year: number, which: Season): number {
  // A.Seasons(year) builds its start from Date.UTC, which reads the years 0 to 99 as 1900 to 1999 (U6-AUDIT B2).
  const t = A.SearchSunLongitude(SEASON_LONGITUDE[which], time(jdOfCivilStart(year)), 366);
  if (!t) throw new Error(`no ${which} season found in ${year}`);
  return jdOf(t);
}

/* ---------- the real frame tree (ARCHITECTURE 4.1) ---------- */

/** Distance of the Sun from the galactic centre, parsecs (model; ARCHITECTURE 9). */
export const SUN_GALACTOCENTRIC_PC = 8200;

/**
 * Direction to the galactic centre in the J2000 ecliptic: the zero of galactic coordinates, l = 0, b = 0
 * (RA 266.40499°, Dec −28.93617°; SPEC-SKY 17, GAL-03). Sgr A* itself is 0.07° from it (GAL-04).
 */
const GALACTIC_CENTRE_DIR: Vec3 = (() => {
  const ra = 266.40499 * DEG;
  const dec = -28.93617 * DEG;
  return eqjToEcl(new A.Vector(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec), time(J2000)));
})();

/**
 * COSMOS (Mpc) → GALAXY (pc) → SOLAR (AU) → EARTH (km) → TOPO (m, east-north-up at `site`).
 * The Sun's place in the galaxy is fixed for now (its galactic orbit is ignored).
 */
export function realFrameTree(site: Site): FrameTree {
  const sunInGalaxy = scale(GALACTIC_CENTRE_DIR, -SUN_GALACTOCENTRIC_PC);
  return new FrameTree([
    { id: "COSMOS", parent: null, unitMeters: MPC_M, originInParent: () => vec3(0, 0, 0), rotationToParent: quatIdentity },
    { id: "GALAXY", parent: "COSMOS", unitMeters: PC_M, originInParent: () => vec3(0, 0, 0), rotationToParent: quatIdentity },
    { id: "SOLAR", parent: "GALAXY", unitMeters: AU_M, originInParent: () => sunInGalaxy, rotationToParent: quatIdentity },
    // LOCAL: SOLAR in parsecs, the home of every star (ARCHITECTURE 4.1). A child of SOLAR, so no other path changes.
    { id: "LOCAL", parent: "SOLAR", unitMeters: PC_M, originInParent: () => vec3(0, 0, 0), rotationToParent: quatIdentity },
    { id: "EARTH", parent: "SOLAR", unitMeters: 1000, originInParent: (jd) => bodyPosition("Earth", jd), rotationToParent: quatIdentity },
    {
      id: "TOPO",
      parent: "EARTH",
      unitMeters: 1,
      originInParent: (jd) => observerPosition(jd, site),
      rotationToParent: (jd) => topoRotation(jd, site),
    },
  ]);
}

/* ---------- refraction and the young crescent (ARCHITECTURE 5.6, 7.3) ---------- */

/**
 * How much the air lifts a body whose airless altitude is `altDeg`, in degrees.
 * It is the correction horizontal() applies ("normal" refraction in astronomy-engine),
 * so a picture lifted by it agrees with the numbers (ARCHITECTURE 5.6).
 */
export function refraction(altDeg: number): number {
  return A.Refraction("normal", altDeg);
}

/** Yallop's bands (NAO Technical Note 69, Table 5). */
export type YallopBand = "A" | "B" | "C" | "D" | "E" | "F";

export type CrescentReport = {
  /** The sunset the report is for (JD, UT). */
  sunset: number;
  /** The moonset nearest that sunset (JD, UT), or null if there is none within a day. */
  moonset: number | null;
  /** Moonset minus sunset, minutes. Negative when the Moon set first. */
  lagMin: number | null;
  /** Hours since the last true new moon, at sunset. */
  ageH: number;
  /** The Moon's apparent ecliptic longitude minus the Sun's, at sunset, degrees (−180..180). STORYBOARDS' "from the Sun". */
  deltaLonDeg: number;
  /** The angle between the Moon and the Sun on the sky, from the site, airless, at sunset, degrees. */
  elongationDeg: number;
  /** The same angle from the Earth's centre, degrees (Yallop's ARCL, at sunset). */
  arclDeg: number;
  /** The Moon's altitude at sunset, from the site, with refraction, degrees. */
  moonAltDeg: number;
  /** The Moon's azimuth at sunset (from north, through east), degrees. */
  moonAzDeg: number;
  /** The Sun's azimuth at sunset, degrees. */
  sunAzDeg: number;
  /** Yallop's best time, sunset plus 4/9 of the lag (JD, UT); null when the Moon sets first. */
  bestTime: number | null;
  /** At the best time: the Moon's geocentric airless altitude minus the Sun's, degrees. */
  arcvDeg: number | null;
  /** At the best time: the Sun's azimuth minus the Moon's, degrees. */
  dazDeg: number | null;
  /** At the best time: the crescent's topocentric width W′, arcminutes. */
  widthArcmin: number | null;
  /** At the best time: Yallop's q. */
  q: number | null;
  band: YallopBand | null;
  /**
   * Which way the bright edge faces, at sunset: the Sun's direction from the Moon on the
   * sky, from straight down, positive toward the right as you face the Moon. At 0 the
   * horns point straight up.
   */
  brightLimbDeg: number;
};

/** Equation 6.1's limit: the arc of vision at which q = 0, for a width W′ in arcminutes. */
export function yallopArcv(widthArcmin: number): number {
  const W = widthArcmin;
  return 11.8371 - 6.3226 * W + 0.7319 * W ** 2 - 0.1018 * W ** 3;
}

/** q = (ARCV − (11.8371 − 6.3226 W′ + 0.7319 W′² − 0.1018 W′³)) / 10 (equation 6.1). */
export function yallopQ(arcvDeg: number, widthArcmin: number): number {
  return (arcvDeg - yallopArcv(widthArcmin)) / 10;
}

/** The band for a value of q (Table 5). A limit value belongs to the band below it. */
export function yallopBand(q: number): YallopBand {
  if (q > 0.216) return "A";
  if (q > -0.014) return "B";
  if (q > -0.16) return "C";
  if (q > -0.232) return "D";
  if (q > -0.293) return "E";
  return "F";
}

const EARTH_EQ_RADIUS_KM = 6378.137;

/** A body's airless altitude and azimuth as seen from the Earth's centre, along the site's vertical. */
function geocentricHorizontal(body: A.Body, t: A.AstroTime, site: Site): { alt: number; az: number } {
  const eqd = A.RotateVector(A.Rotation_EQJ_EQD(t), A.GeoVector(body, t, true));
  const sph = A.EquatorFromVector(eqd);
  const h = A.Horizon(t, observer(site), sph.ra, sph.dec);
  return { alt: h.altitude, az: h.azimuth };
}

function nearestMoonset(ss: number, site: Site): number | null {
  const after = A.SearchRiseSet(A.Body.Moon, observer(site), -1, time(ss), 1);
  const before = A.SearchRiseSet(A.Body.Moon, observer(site), -1, time(ss), -1);
  const a = after ? jdOf(after) : null;
  const b = before ? jdOf(before) : null;
  if (a === null) return b;
  if (b === null) return a;
  return a - ss <= ss - b ? a : b;
}

/** The last true new moon at or before jd. */
export function previousNewMoon(jd: number): number {
  let t = nextNewMoon(jd - 31);
  for (;;) {
    const n = nextNewMoon(t + 1);
    if (n > jd) return t;
    t = n;
  }
}

const unitHorizon = (h: { alt: number; az: number }): Vec3 =>
  vec3(Math.cos(h.alt * DEG) * Math.sin(h.az * DEG), Math.cos(h.alt * DEG) * Math.cos(h.az * DEG), Math.sin(h.alt * DEG));
const dot3 = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;

/**
 * The bright edge's direction for a Moon and a Sun given in altitude and azimuth:
 * the Sun's direction from the Moon on the sky, from straight down, positive to the right.
 */
export function brightLimbAngle(moon: { alt: number; az: number }, sun: { alt: number; az: number }): number {
  const m = unitHorizon(moon);
  const s = unitHorizon(sun);
  const k = m.z; // up · m
  const down = vec3(k * m.x, k * m.y, k * m.z - 1); // −(up − k m)
  const right = vec3(m.y, -m.x, 0); // m × up
  const ks = dot3(s, m);
  const toSun = vec3(s.x - ks * m.x, s.y - ks * m.y, s.z - ks * m.z);
  return Math.atan2(dot3(toSun, right), dot3(toSun, down)) / DEG;
}

/**
 * The crescent on the evening that begins at the first sunset after `from` (JD, UT),
 * seen from `site`. At sunset: the Moon's place, age and lag. At Yallop's best time:
 * his q and band (NAO Technical Note 69, equations 4.1, 3.8–3.10 and 6.1, Table 5).
 */
export function crescent(from: number, site: Site): CrescentReport {
  const ss = sunset(from, site);
  if (ss === null) throw new Error("no sunset within two days");
  const tss = time(ss);
  const ms = nearestMoonset(ss, site);
  const moon = horizontal("Moon", ss, site);
  const sun = horizontal("Sun", ss, site);
  const topo = (b: A.Body) => {
    const e = A.Equator(b, tss, observer(site), true, true);
    return A.VectorFromSphere(new A.Spherical(e.dec, e.ra * 15, 1), tss);
  };
  const dl = eclipticOfDate("Moon", ss).lon - eclipticOfDate("Sun", ss).lon;

  let bestTime: number | null = null;
  let arcvDeg: number | null = null;
  let dazDeg: number | null = null;
  let widthArcmin: number | null = null;
  let q: number | null = null;
  let band: YallopBand | null = null;
  if (ms !== null && ms > ss) {
    bestTime = ss + (4 / 9) * (ms - ss);
    const tb = time(bestTime);
    const gm = geocentricHorizontal(A.Body.Moon, tb, site);
    const gs = geocentricHorizontal(A.Body.Sun, tb, site);
    arcvDeg = gm.alt - gs.alt;
    dazDeg = ((gs.az - gm.az + 540) % 360) - 180;
    const arcl = A.AngleFromSun(A.Body.Moon, tb);
    const parallax = Math.asin(EARTH_EQ_RADIUS_KM / (A.GeoMoon(tb).Length() * KM_PER_AU)); // radians
    const sd = 0.27245 * (parallax / DEG) * 60; // arcminutes (3.8)
    const sdTopo = sd * (1 + Math.sin(gm.alt * DEG) * Math.sin(parallax)); // (3.9)
    widthArcmin = sdTopo * (1 - Math.cos(arcl * DEG)); // (3.10)
    q = yallopQ(arcvDeg, widthArcmin);
    band = yallopBand(q);
  }
  return {
    sunset: ss,
    moonset: ms,
    lagMin: ms === null ? null : (ms - ss) * 1440,
    ageH: (ss - previousNewMoon(ss)) * 24,
    deltaLonDeg: ((dl + 540) % 360) - 180,
    elongationDeg: A.AngleBetween(topo(A.Body.Moon), topo(A.Body.Sun)),
    arclDeg: A.AngleFromSun(A.Body.Moon, tss),
    moonAltDeg: moon.alt,
    moonAzDeg: moon.az,
    sunAzDeg: sun.az,
    bestTime,
    arcvDeg,
    dazDeg,
    widthArcmin,
    q,
    band,
    brightLimbDeg: brightLimbAngle(moon, sun),
  };
}
export * from "./worlds.ts";

/** The Moon's libration (astronomy-engine): where the Earth stands in the Moon's sky, as ecliptic longitude and latitude offsets, degrees. */
export function libration(jd: number): { lonDeg: number; latDeg: number } {
  const l = A.Libration(time(jd));
  return { lonDeg: l.elon, latDeg: l.elat };
}
export * from "./constellation.ts";

/** The galactic centre's direction (l = 0, b = 0) in the J2000 ecliptic, as the frame tree uses it (U4, Journey 6). */
export const galacticCentreDir = (): Vec3 => GALACTIC_CENTRE_DIR;

/**
 * The instant the Sun's apparent longitude, from the true equinox of the date, reaches the longitude of date of a
 * J2000 direction given by right ascension and declination (degrees), searching `days` from `fromJd`. The direction is
 * carried to the equinox of the date at `refJd` (journeys_numbers.py journey_6_7, J6-sun-at-centre). U4.
 */
export function sunReachesLongitudeOf(raDeg: number, decDeg: number, refJd: number, fromJd: number, days: number): { jd: number; lonDateDeg: number } {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  const t0 = time(refJd);
  const v = A.RotateVector(A.Rotation_EQJ_ECT(t0), new A.Vector(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec), t0));
  const lonDateDeg = ((((Math.atan2(v.y, v.x) / DEG) % 360) + 360) % 360);
  const t = A.SearchSunLongitude(lonDateDeg, time(fromJd), days);
  if (!t) throw new Error("the Sun does not reach that longitude in the search");
  return { jd: t.ut + 2451545, lonDateDeg };
}

export { baryState } from "./memo.ts";
