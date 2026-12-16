/**
 * The check functions of the Journeys (Journeys 4 and 5 in starChecks.ts) (JOURNEYS 6), each the engine call that an entry of
 * docs/reference/journeys-numbers.json names in its `how`. journeys.test.ts runs every check and also compares the
 * value each Journey states with the JSON, so a number cannot be changed in one place only.
 */
import { molad, visibility } from "@khu/calendar";
import { bodyPosition, libration, moonGeocentric, nextNewMoon, position, type BodyId } from "@khu/ephemeris";
import { length, sub, vec3, type Vec3 } from "@khu/frames";
import { AU_KM, C_KM_S, EPS0_DEG, MOONS, magnitudeToLux, moonMagnitude, moonPeriodDays, planetMagnitude, shadowCones, sunMagnitude, type MoonName, type PlanetName } from "@khu/sky";
import { civilFromJd, jdFromChalakim } from "@khu/time";
import { hebrewToEday } from "@khu/calendar";
import { NSSDC, PLUTO_ROTATION_H, worldCalendar } from "../../world/calendarHere.ts";
import { pinTarget } from "../calculator/pin.ts";
import { tree, positionsAt } from "../../world/world.ts";
import { STAR_CHECKS } from "./starChecks.ts";
import { GALAXY_CHECKS } from "./galaxyChecks.ts";
import { SMALL_BODY_CHECKS } from "./smallBodyChecks.ts";
import { PLAY_CHECKS } from "./playChecks.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const DEG = Math.PI / 180;
const R_SUN = 695_700;
const R_EARTH_EQ = 6378.137;
const R_MOON = 1737.4;
const num = (x: Scalar) => {
  if (typeof x !== "number") throw new Error("a number is needed");
  return x;
};
const str = (x: Scalar) => {
  if (typeof x !== "string") throw new Error("text is needed");
  return x;
};
const angle = (a: Vec3, b: Vec3) => Math.atan2(length(vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)), a.x * b.x + a.y * b.y + a.z * b.z) / DEG;
const scale = (v: Vec3, k: number) => vec3(v.x * k, v.y * k, v.z * k);
/** 00:00 UT of a civil date "YYYY-MM-DD" (Gregorian). */
const jdOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045 - 0.5;
};
/** "2026-09-11 18:38 UT", or "… UT (Julian calendar)" before 15 October 1582, as journeys_numbers.py writes it. */
export function civilText(jd: number): string {
  const c = civilFromJd(jd);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  // As journeys_numbers.py: the minute is cut off in the Gregorian calendar (astronomy-engine's Utc()), rounded in the Julian.
  const exact = c.hour * 60 + c.minute + c.second / 60;
  const minutes = jd < 2299160.5 ? Math.round(exact) : Math.floor(exact);
  const text = `${p(c.year, 4)}-${p(c.month)}-${p(c.day)} ${p(Math.floor(minutes / 60))}:${p(minutes % 60)} UT`;
  return jd < 2299160.5 ? `${text} (Julian calendar)` : text;
}
/** The Sun and the Moon from the Earth's centre, km, J2000 ecliptic (journeys_numbers.py elong_and_geometry). */
function geo(jd: number) {
  const sun = scale(sub(bodyPosition("Sun", jd), bodyPosition("Earth", jd)), AU_KM);
  const moon = moonGeocentric(jd);
  const e = angle(moon, sun);
  const aMoon = angle(sub(sun, moon), scale(moon, -1));
  return { sun, moon, e, aMoon, dKm: length(moon), rSunMoonAu: length(sub(sun, moon)) / AU_KM, rSunAu: length(sun) / AU_KM };
}
const moladJd = (y: number, k: number) => jdFromChalakim(molad(y, k));
/** ΔT at the two eclipses, seconds (IERS, 2024–2025): the vectors are in TDB, the ephemeris takes UT. */
const DELTA_T_S = 69.2;

export const JOURNEY_CHECKS: Record<string, Fn> = {
  /* ---------- Journey 1 ---------- */
  "ephemeris.lightMinutesFromSun": (body, iso) => {
    const jd = jdOf(str(iso));
    return (length(sub(bodyPosition(str(body) as never, jd), bodyPosition("Sun", jd))) * AU_KM) / C_KM_S / 60;
  },
  "sky.lightTimeSeconds": (au) => (num(au) * AU_KM) / C_KM_S,
  "sky.lightTimeHours": (au) => (num(au) * AU_KM) / C_KM_S / 3600,
  "sky.lightDayAu": () => (C_KM_S * 86400) / AU_KM,
  "sky.lightMillisecondsAcross": (km) => (num(km) / C_KM_S) * 1000,
  "ephemeris.moonLightSeconds": (iso) => length(moonGeocentric(jdOf(str(iso)))) / C_KM_S,
  "ephemeris.lightHoursToEarth": (body, iso) => {
    const jd = jdOf(str(iso));
    const at = positionsAt(jd).bodies;
    return (length(tree.relative(at.get("Earth")!, position(str(body) as BodyId, jd), jd, "EARTH")) / C_KM_S) / 3600;
  },

  /* ---------- Journey 2 ---------- */
  "time.moladJd": (y, k) => moladJd(num(y), num(k)),
  "time.moladCivil": (y, k) => civilText(moladJd(num(y), num(k))),
  /** Journey 2's two pictures and light meter (Phase 4b): the same quantities as atMolad, at any moment. */
  "ephemeris.phasesAt": (jd) => {
    const g = geo(num(jd));
    const vEarth = planetMagnitude("Earth", { rAu: g.rSunAu, dAu: g.dKm / AU_KM, alphaDeg: g.e }).v;
    return { earthLit: 50 * (1 + Math.cos(g.e * DEG)), moonLit: 50 * (1 + Math.cos(g.aMoon * DEG)), earthLux: magnitudeToLux(vEarth) };
  },
  "ephemeris.atMolad": (y, k) => {
    const g = geo(moladJd(num(y), num(k)));
    const vEarth = planetMagnitude("Earth", { rAu: g.rSunAu, dAu: g.dKm / AU_KM, alphaDeg: g.e }).v;
    return {
      elong: g.e,
      earthLit: 50 * (1 + Math.cos(g.e * DEG)),
      moonLit: 50 * (1 + Math.cos(g.aMoon * DEG)),
      sum: 50 * (1 + Math.cos(g.e * DEG)) + 50 * (1 + Math.cos(g.aMoon * DEG)),
      earthMag: vEarth,
      earthLux: magnitudeToLux(vEarth),
      earthDiam: (2 * Math.asin(R_EARTH_EQ / g.dKm)) / DEG,
      moonDiam: (2 * Math.asin(R_MOON / g.dKm)) / DEG,
      sunDiam: (2 * Math.asin(R_SUN / (g.rSunMoonAu * AU_KM))) / DEG,
    };
  },
  "ephemeris.trueNewMoon": (y, k) => {
    const jm = moladJd(num(y), num(k));
    const jn = nextNewMoon(jm - 3);
    const e0 = geo(jn).e;
    return { civil: civilText(jn), moladMinusNewH: (jm - jn) * 24, elong: e0, earthLit: 50 * (1 + Math.cos(e0 * DEG)) };
  },
  /** The evening that begins a Hebrew date, at the Calculator's pin (20 minutes after sunset in Jerusalem). */
  "ephemeris.evening": (y, m, d) => {
    const pin = pinTarget(hebrewToEday(num(y), num(m), num(d)));
    if (pin.kind !== "pinned") throw new Error("no evening");
    const g = geo(pin.jd);
    const jn = nextNewMoon(pin.jd - 3);
    return { civil: civilText(pin.jd), hoursSinceNew: (pin.jd - jn) * 24, elong: g.e, moonLit: 50 * (1 + Math.cos(g.aMoon * DEG)), earthLit: 50 * (1 + Math.cos(g.e * DEG)) };
  },
  "calendar.visibilityText": (y, m, d) => {
    const v = visibility(num(y), num(m), num(d));
    const dm = (s: number) => `${Math.floor(Math.abs(s) / 3600)}° ${String(Math.floor((Math.abs(s) % 3600) / 60)).padStart(2, "0")}′`;
    return { long1: dm(v.long1 as number), arc: v.stage !== "QUICK_RULE" && typeof v.arc === "number" ? dm(v.arc) : "not reached", verdict: v.verdict, stage: v.stage };
  },
  "sky.magnitudeToLux": (v) => magnitudeToLux(num(v)),
  "sky.fullEarthOverFullMoon": () => {
    // Vectors BODY-03 and BODY-04: both full, at the Moon's mean distance, 1 AU from the Sun.
    const d = 385_000.6;
    const earth = planetMagnitude("Earth", { rAu: 1, dAu: d / AU_KM, alphaDeg: 0 }).v;
    const moon = moonMagnitude(1, d, 0).v;
    return 10 ** (0.4 * (moon - earth));
  },
  "sky.earthOverMoon": () => ({ width: R_EARTH_EQ / R_MOON, area: (R_EARTH_EQ / R_MOON) ** 2 }),
  "ephemeris.librationRange": (y, k, days) => {
    const j0 = moladJd(num(y), num(k));
    let lonMin = Infinity, lonMax = -Infinity, latMin = Infinity, latMax = -Infinity;
    for (let i = 0; i < num(days) * 4; i++) {
      const l = libration(j0 + i / 4);
      lonMin = Math.min(lonMin, l.lonDeg); lonMax = Math.max(lonMax, l.lonDeg);
      latMin = Math.min(latMin, l.latDeg); latMax = Math.max(latMax, l.latDeg);
    }
    return { lonMin, lonMax, latMin, latMax };
  },
  /** A lunar eclipse seen from the Moon's centre (vector ECL-01's instant, TDB). */
  "ephemeris.lunarEclipseFromMoon": (jdTdb) => {
    const g = geo(num(jdTdb) - DELTA_T_S / 86400);
    const earthR = Math.asin(R_EARTH_EQ / g.dKm) / DEG;
    const sunR = Math.asin(R_SUN / length(sub(g.sun, g.moon))) / DEG;
    const sep = angle(scale(g.moon, -1), sub(g.sun, g.moon));
    return { earthR, sunR, sep, covered: sep + sunR < earthR };
  },
  /** The Moon's shadow on the Earth, seen from the Moon (vector ECL-06's instant, TDB). */
  "ephemeris.solarEclipseSpot": (jdTdb) => {
    const g = geo(num(jdTdb) - DELTA_T_S / 86400);
    const L = shadowCones(R_SUN, R_MOON, length(sub(g.sun, g.moon))).umbraLengthKm!;
    const width = 2 * (L - (g.dKm - R_EARTH_EQ)) * Math.tan(Math.atan(R_MOON / L));
    return { umbraLength: L, moonDistance: g.dKm, width, spotArcmin: ((2 * Math.atan(width / 2 / (g.dKm - R_EARTH_EQ))) / DEG) * 60 };
  },

  /* ---------- Journey 3 ---------- */
  /** The Sun from a world at its mean distance (NSSDC semi-major axis): magnitude, width (′), lux, full Moons. */
  "sky.sunFrom": (world) => {
    const aAu = world === "Earth" ? 1 : (SEMI_MAJOR_MKM[str(world)]! * 1e6) / AU_KM;
    const mag = sunMagnitude(aAu);
    const lux = magnitudeToLux(mag);
    return { mag, width: ((2 * Math.asin(R_SUN / (aAu * AU_KM))) / DEG) * 60, lux, fullMoons: lux / magnitudeToLux(-12.717) };
  },
  "sky.planetMagnitude": (planet, rAu, dAu, alphaDeg, year) => planetMagnitude(str(planet) as PlanetName, { rAu: num(rAu), dAu: num(dAu), alphaDeg: num(alphaDeg), year: num(year) }).v,
  "ephemeris.earthFromMars": (iso) => {
    const jd = jdOf(str(iso));
    const e = bodyPosition("Earth", jd);
    const m = bodyPosition("Mars", jd);
    const mo = scale(moonGeocentric(jd), 1 / AU_KM);
    const d = length(sub(e, m));
    return { distAu: d, sepArcmin: angle(sub(e, m), sub(vec3(e.x + mo.x, e.y + mo.y, e.z + mo.z), m)) * 60, lightMin: (d * AU_KM) / C_KM_S / 60 };
  },
  "sky.moonRise": (moon) => {
    const p = moonPeriodDays(str(moon) as MoonName);
    const spin = MARS_ROTATION_H / 24;
    const rise = MOONS[str(moon) as MoonName].planet === "Mars" ? (p < spin ? 1 / (1 / p - 1 / spin) : 1 / (1 / spin - 1 / p)) : NaN;
    return { periodH: p * 24, riseH: rise * 24 };
  },
  /** A world's solar day and its year round the stars, in Earth days (NSSDC). */
  /** Pluto's turn and Charon's lap, in days: the same, so the month is the day (CA-Pluto-lock; Phase 4b, Journey 3 beat 8). */
  "physics.plutoCharon": () => ({ spinD: PLUTO_ROTATION_H / 24, monthD: moonPeriodDays("Charon") }),
  /** Journey 3 beat 5's lap counter: whole laps of Io, Europa and Ganymede since a moment, and Ganymede's lap in days. */
  "sky.jupiterLaps": (days) => {
    const d = num(days);
    const [io, eu, ga] = (["Io", "Europa", "Ganymede"] as const).map((m) => d / moonPeriodDays(m));
    return { io: Math.floor(io!), europa: Math.floor(eu!), ganymede: Math.floor(ga!), ganymedeD: moonPeriodDays("Ganymede") };
  },
  "physics.dayAndYear": (world) => {
    const w = NSSDC[str(world) as keyof typeof NSSDC];
    return { dayDays: w.dayH / 24, yearDays: w.yearD };
  },
  /** "A calendar anywhere": a moon's months in its world's year (world/calendarHere.ts, JOURNEYS 5.4). */
  "physics.monthsPerYear": (world, moon) => worldCalendar(str(world), str(moon) as MoonName).month!.perYear,
  "physics.yearInEarthYears": (world) => NSSDC[str(world) as keyof typeof NSSDC].yearD / NSSDC.Earth.yearD,
  "physics.tilt": (world) => (world === "Earth" ? EPS0_DEG : TILT_DEG[str(world)]!),
  "sky.jupiterResonance": () => {
    const [io, eu, ga] = (["Io", "Europa", "Ganymede"] as const).map((m) => moonPeriodDays(m));
    return { europaIo: eu! / io!, ganymedeEuropa: ga! / eu!, residual: Math.abs(360 / io! - (3 * 360) / eu! + (2 * 360) / ga!), n1: 360 / io! };
  },

  /* ---------- Journeys 4 and 5, and J1-AlphaCen: the stars (starChecks.ts) ---------- */
  ...STAR_CHECKS,
  ...GALAXY_CHECKS,
  ...SMALL_BODY_CHECKS,
  ...PLAY_CHECKS,
};

/** NASA NSSDC planetary fact sheets, read 8 December 2026 (journeys_numbers.py NSSDC): semi-major axis, million km. */
const SEMI_MAJOR_MKM: Record<string, number> = {
  Mercury: 57.909, Venus: 108.21, Mars: 227.956, Jupiter: 778.479, Saturn: 1432.041, Uranus: 2867.043, Neptune: 4514.953, Pluto: 5869.656,
};
/** The same sheets: obliquity to orbit, degrees. */
const TILT_DEG: Record<string, number> = { Mercury: 0.034, Venus: 177.36, Mars: 25.19, Jupiter: 3.13, Saturn: 26.73, Uranus: 97.77, Neptune: 28.32, Pluto: 119.51 };
/** The same sheets: Mars's sidereal rotation, hours. */
const MARS_ROTATION_H = 24.6229;
