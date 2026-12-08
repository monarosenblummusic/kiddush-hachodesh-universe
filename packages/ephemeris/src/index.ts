/**
 * packages/ephemeris — the only place that calls astronomy-engine
 * (ARCHITECTURE 7.3). All times are Julian Dates in UT. Vectors are in the
 * J2000 ecliptic (x toward the J2000 equinox, z toward the ecliptic pole).
 *
 * Not here yet: crescent() and the Yallop test. They wait for Phase 3 and for
 * the constants to be checked against NAO Technical Note 69 (STATUS.md).
 */
import * as A from "astronomy-engine";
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
  const s = A.BaryState(body as A.Body, time(jd));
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
/** The first moonset after jd, or null if the Moon does not set within two days. */
export const moonset = (jd: number, site: Site) => nextEvent(A.Body.Moon, -1, jd, site);
/** The first true (astronomical) new moon after jd. */
export function nextNewMoon(jd: number): number {
  const r = A.SearchMoonPhase(0, time(jd), 40);
  if (!r) throw new Error("no new moon found within 40 days");
  return jdOf(r);
}

export type Season = "march" | "june" | "september" | "december";
/** Equinox or solstice of a Gregorian year. */
export function equinox(year: number, which: Season): number {
  const s = A.Seasons(year);
  const t = { march: s.mar_equinox, june: s.jun_solstice, september: s.sep_equinox, december: s.dec_solstice }[which];
  return jdOf(t);
}

/* ---------- the real frame tree (ARCHITECTURE 4.1) ---------- */

/** Distance of the Sun from the galactic centre, parsecs (model; ARCHITECTURE 9). */
export const SUN_GALACTOCENTRIC_PC = 8200;

/** Direction to the galactic centre in the J2000 ecliptic (Sgr A*: RA 266.40499°, Dec −28.93617°). */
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
