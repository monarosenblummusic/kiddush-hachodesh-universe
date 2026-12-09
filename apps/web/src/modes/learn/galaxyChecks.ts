/**
 * The check functions of Journeys 6 and 7 (JOURNEYS 6; docs/reference/journeys_numbers.py journey_6_7, journey_5's
 * J6-eye numbers). They read the files the app draws: the home star file (data/stars/home.bin) and the galaxy file
 * (data/galaxies/galaxies.bin), handed in by whoever loaded them (tests/setup-stars.ts in the unit tests).
 */
import type { GalaxyFile } from "@khu/catalog";
import { constellationInfo, galacticCentreDir, SUN_GALACTOCENTRIC_PC, sunReachesLongitudeOf } from "@khu/ephemeris";
import { edayToHebrew } from "@khu/calendar";
import { GAL_OMEGA_SUN, PC_LY, galacticAxesEcl, galacticPlaneTiltDeg, galacticCrossingsEcl, galacticToEcl, lapYears, sunPathInYears } from "@khu/sky";
import type { HomeStars } from "../../data/homeStars.ts";
import { civilFromJd } from "@khu/time";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const DEG = Math.PI / 180;
const JER_LON_DEG = 35.2354;
/** The zero of galactic coordinates (SPEC-SKY 17, GAL-03), as journeys_numbers.py uses it. */
const GC_RA_DEG = 266.40499;
const GC_DEC_DEG = -28.93617;

/** The first moment after `fromJd` the Sun's longitude equals the Galaxy's centre's (Journey 6's goal "sun-at-centre"). */
export const sunAtCentreAfter = (fromJd: number): number => sunReachesLongitudeOf(GC_RA_DEG, GC_DEC_DEG, fromJd, fromJd, 370).jd;
const num = (x: Scalar) => {
  if (typeof x !== "number") throw new Error("a number is needed");
  return x;
};

let home: HomeStars | null = null;
let galaxies: GalaxyFile | null = null;
/** Hand the checks the files the app draws. */
export function useGalaxyCheckData(d: { home?: HomeStars; galaxies?: GalaxyFile }): void {
  if (d.home) home = d.home;
  if (d.galaxies) galaxies = d.galaxies;
}
const needHome = () => {
  if (!home) throw new Error("the home star file is not loaded");
  return home;
};
const needGalaxies = () => {
  if (!galaxies) throw new Error("the galaxy file is not loaded");
  return galaxies;
};

/** Unit directions of the galaxies drawn, from the Sun. */
function* galaxyDirs(f: GalaxyFile): Generator<[number, number, number]> {
  for (let i = 0; i < f.count; i++) {
    const x = f.pos[i * 3]!;
    const y = f.pos[i * 3 + 1]!;
    const z = f.pos[i * 3 + 2]!;
    const d = Math.hypot(x, y, z);
    yield [x / d, y / d, z / d];
  }
}
const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const obj = (v: readonly number[]) => ({ x: v[0]!, y: v[1]!, z: v[2]! });
/** As journeyChecks.civilText for a Gregorian date: the minute cut off, as astronomy-engine's Utc() gives it. */
function civilText(jd: number): string {
  const c = civilFromJd(jd);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  const minutes = Math.floor(c.hour * 60 + c.minute + c.second / 60);
  return `${p(c.year, 4)}-${p(c.month)}-${p(c.day)} ${p(Math.floor(minutes / 60))}:${p(minutes % 60)} UT`;
}

export const GALAXY_CHECKS: Record<string, Fn> = {
  /* ---------- Journey 6 ---------- */
  /**
   * The naked-eye stars with a distance: the home file's stars with one (HYG v4.1's own magnitude, 6.5 or brighter, chose
   * them): how many, and where half, nine in ten and 99 in 100 of them lie.
   */
  "catalog.eyeBubble": () => {
    const h = needHome();
    const d: number[] = [];
    for (let i = 0; i < h.nKnown; i++) {
      const x = h.known[i * 8]!;
      const y = h.known[i * 8 + 1]!;
      const z = h.known[i * 8 + 2]!;
      d.push(Math.hypot(x, y, z));
    }
    d.sort((a, b) => a - b);
    const n = d.length;
    const at = (q: number) => d[Math.min(n - 1, Math.floor((n * q) / 100))]!;
    return {
      count: n,
      p50Ly: at(50) * PC_LY,
      p90Ly: at(90) * PC_LY,
      p99Ly: at(99) * PC_LY,
      sharePct: (100 * d[Math.floor(n * 0.9)]!) / SUN_GALACTOCENTRIC_PC,
    };
  },
  /** The Sun to the centre of the Galaxy, light-years (the frame tree's model value). */
  "sky.galacticCentreLy": () => SUN_GALACTOCENTRIC_PC * PC_LY,
  /** The centre's ecliptic longitude and latitude (J2000), how far south of the Sun's road it lies, and its constellation. */
  "ephemeris.galacticCentre": () => {
    const v = galacticCentreDir();
    const lat = Math.asin(v.z) / DEG;
    return { lon: ((((Math.atan2(v.y, v.x) / DEG) % 360) + 360) % 360), lat, miss: Math.abs(lat), constellation: constellationInfo(v).name };
  },
  /** The instant in `year` the Sun's longitude of date equals the centre's (journeys_numbers.py J6-sun-at-centre). */
  "ephemeris.sunAtGalacticCentre": (year) => {
    const y = num(year);
    const ref = 2451544.5 + (y - 2000) * 365.25 + 351.5; // 18 December, 12:00, as the script sets it
    const fromJd = ref - 17.5; // 1 December
    const r = sunReachesLongitudeOf(GC_RA_DEG, GC_DEC_DEG, ref, fromJd, 40);
    const h = edayToHebrew(Math.floor(r.jd + JER_LON_DEG / 360 - 347996.25));
    return { civil: civilText(r.jd), lonDate: r.lonDateDeg, hebrew: `${h.y}-${h.m}-${h.d}` };
  },
  /** The Sun's lap round the centre, millions of years (SPEC-SKY 17.2, Model). */
  "sky.sunLapMillionYears": () => lapYears(GAL_OMEGA_SUN) / 1e6,
  /** How far round the centre the Sun goes in `years`, degrees (SPEC-SKY 17.2, GAL-12, Model). */
  "sky.sunPathDegrees": (years) => sunPathInYears(num(years)).angleDeg,

  /* ---------- Journey 7 ---------- */
  "sky.galacticTilt": () => galacticPlaneTiltDeg(),
  "sky.galacticCrossings": () => {
    const [a, b] = galacticCrossingsEcl();
    return { first: Math.min(a, b), second: Math.max(a, b) };
  },
  /** The constellation a galactic direction points into. */
  "ephemeris.galacticConstellation": (l, b) => constellationInfo(obj(galacticToEcl(num(l), num(b)))).name,
  /** The galaxies drawn within `bandDeg` of the Milky Way's mid-line: how many, their share of all, and the stripe's share of the sky. */
  "catalog.galaxiesInBand": (bandDeg) => {
    const f = needGalaxies();
    const z = galacticAxesEcl().z;
    const s = Math.sin(num(bandDeg) * DEG);
    let inside = 0;
    for (const u of galaxyDirs(f)) if (Math.abs(dot(u, z)) < s) inside++;
    return { inside, sharePct: (100 * inside) / f.count, skyPct: 100 * s };
  },
  /** The galaxies drawn within `radiusDeg` of galactic longitude `l`, latitude `b`. */
  "catalog.galaxiesInField": (l, b, radiusDeg) => {
    const f = needGalaxies();
    const c = galacticToEcl(num(l), num(b));
    const cos = Math.cos(num(radiusDeg) * DEG);
    let k = 0;
    for (const u of galaxyDirs(f)) if (dot(u, c) >= cos) k++;
    return k;
  },
};
