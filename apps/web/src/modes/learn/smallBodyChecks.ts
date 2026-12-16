/**
 * The check functions of Journey 8, "Rocks and ice" (U5; docs/reference/journeys_numbers.py journey_8). They read
 * what the app draws: the asteroid file and its summary (data/smallbodies, handed in by whoever loaded them:
 * tests/setup-stars.ts in the unit tests) and the comet table (packages/ephemeris comets.data.ts).
 */
import { PLANET_FACTS, cometRow, position, resonanceAu, smallBodyPlaces, type CometRow, type SmallBodyFile } from "@khu/ephemeris";
import { JERUSALEM } from "@khu/ephemeris";
import { civilFromJd } from "@khu/time";
import { type Vec3, vec3 } from "@khu/frames";
import type { AsteroidInfo } from "../../data/asteroids.ts";
import { asteroidFile, asteroidInfo } from "../../data/asteroids.ts";
import { BELT_MASS_KG } from "../../world/asteroids.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const DEG = Math.PI / 180;
const AU_KM = 149_597_870.7;
const GAUSS_K = 0.01720209895;
/** The Moon's mean distance, km: the mean of NSSDC's perigee and apogee (planetFacts.data.ts). */
const MOON_DIST_KM = (PLANET_FACTS.Moon.periKm! + PLANET_FACTS.Moon.aphKm!) / 2;

let given: { file: SmallBodyFile; info: AsteroidInfo } | null = null;
/** Hand the checks the asteroid file and its summary (the unit tests; the app uses what it has loaded). */
export function useAsteroidCheckData(file: SmallBodyFile, info: AsteroidInfo): void {
  given = { file, info };
}
const need = () => {
  const file = given?.file ?? asteroidFile();
  const info = given?.info ?? asteroidInfo();
  if (!file || !info) throw new Error("the asteroid file is not loaded");
  return { file, info };
};
const num = (x: Scalar) => {
  if (typeof x !== "number") throw new Error("a number is needed");
  return x;
};
const str = (x: Scalar) => String(x);
const comet = (id: Scalar): CometRow => {
  const r = cometRow(str(id));
  if (!r) throw new Error(`no comet ${String(id)}`);
  return r;
};
const sub3 = (a: Vec3, b: Vec3) => vec3(a.x - b.x, a.y - b.y, a.z - b.z);
const dist = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** The Earth's heliocentric place, AU, J2000 ecliptic. */
const earth = (jd: number) => sub3(position("Earth", jd), position("Sun", jd));
const monthOf = (jd: number) => {
  const c = civilFromJd(jd);
  return `${c.year}-${String(c.month).padStart(2, "0")}`;
};

/** Place (AU) and velocity (AU a day) on a comet's two-body orbit at true anomaly `nu`. */
function orbitAt(c: CometRow, nu: number): { p: Vec3; v: Vec3 } {
  const P = c.qAu * (1 + c.e);
  const r = P / (1 + c.e * Math.cos(nu));
  const k = GAUSS_K / Math.sqrt(P);
  const O = c.nodeDeg * DEG;
  const w = c.periArgDeg * DEG;
  const i = c.iDeg * DEG;
  const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
  const rot = (a: number, b: number) => vec3((cO * cw - sO * sw * ci) * a + (-cO * sw - sO * cw * ci) * b, (sO * cw + cO * sw * ci) * a + (-sO * sw + cO * cw * ci) * b, sw * si * a + cw * si * b);
  return { p: rot(r * Math.cos(nu), r * Math.sin(nu)), v: rot(-k * Math.sin(nu), k * (c.e + Math.cos(nu))) };
}

/** The orbit's inner half as straight pieces, and the nearest piece to `e`: its distance (AU) and index. */
function nearestOnOrbit(pts: Vec3[], e: Vec3): { d: number; k: number } {
  let best = { d: Infinity, k: 0 };
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k]!;
    const ab = sub3(pts[k + 1]!, a);
    const ae = sub3(e, a);
    const t = Math.max(0, Math.min(1, (ab.x * ae.x + ab.y * ae.y + ab.z * ae.z) / (ab.x * ab.x + ab.y * ab.y + ab.z * ab.z)));
    const d = dist(vec3(a.x + t * ab.x, a.y + t * ab.y, a.z + t * ab.z), e);
    if (d < best.d) best = { d, k };
  }
  return best;
}

const PIECES = 20000;
const crossings = new Map<string, { jd: number; d: number; v: Vec3 }>();
/** The Earth's closest pass to a comet's orbit between `fromJd` and `toJd` (a narrowing search; the pass is one dip). */
function crossing(id: string, fromJd: number, toJd: number) {
  const key = `${id}@${fromJd}-${toJd}`;
  const hit = crossings.get(key);
  if (hit) return hit;
  const c = comet(id);
  const nus = Array.from({ length: PIECES + 1 }, (_, k) => -Math.PI / 2 + (k * Math.PI) / PIECES);
  const on = nus.map((nu) => orbitAt(c, nu));
  const pts = on.map((o) => o.p);
  const f = (jd: number) => nearestOnOrbit(pts, earth(jd)).d;
  let lo = fromJd;
  let hi = toJd;
  for (let n = 0; n < 60; n++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    if (f(m1) < f(m2)) hi = m2;
    else lo = m1;
  }
  const jd = (lo + hi) / 2;
  const near = nearestOnOrbit(pts, earth(jd));
  const out = { jd, d: near.d, v: on[near.k]!.v };
  crossings.set(key, out);
  return out;
}

/** Ecliptic (J2000) to equatorial (J2000), the obliquity of SPEC-SKY (IAU 2006, 84,381.406″). */
const EPS = (84381.406 / 3600) * DEG;
const toEqu = (v: Vec3) => vec3(v.x, v.y * Math.cos(EPS) - v.z * Math.sin(EPS), v.y * Math.sin(EPS) + v.z * Math.cos(EPS));

/** Greenwich mean sidereal time, degrees (IAU 1982, UT taken as TT: a second's difference is far below a degree). */
const gmstDeg = (jd: number) => {
  const t = (jd - 2451545) / 36525;
  return (((280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t - (t * t * t) / 38710000) % 360) + 360) % 360;
};

export const SMALL_BODY_CHECKS: Record<string, Fn> = {
  /** The day (UT) the Earth passes closest to a comet's orbit in a window, and how close, in Moon distances. */
  "ephemeris.streamCrossing": (id, fromJd, toJd) => {
    const x = crossing(str(id), num(fromJd), num(toJd));
    const c = civilFromJd(x.jd);
    return { date: `${c.year}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}`, moonDistances: (x.d * AU_KM) / MOON_DIST_KM };
  },
  /**
   * Where the stream's grains seem to come from (the radiant: minus their velocity relative to the Earth), its right
   * ascension and declination (J2000), their speed against the Earth (km/s), and the radiant's bearing and height
   * from the hilltop at `nightJd` (precession over 26 years, a third of a degree, left out).
   */
  "ephemeris.radiant": (id, fromJd, toJd, nightJd) => {
    const x = crossing(str(id), num(fromJd), num(toJd));
    const ve = sub3(earth(x.jd + 0.5), earth(x.jd - 0.5));
    const rel = sub3(x.v, ve);
    const speed = (Math.hypot(rel.x, rel.y, rel.z) * AU_KM) / 86400;
    const q = toEqu(vec3(-rel.x, -rel.y, -rel.z));
    const ra = ((Math.atan2(q.y, q.x) / DEG) % 360 + 360) % 360;
    const dec = Math.asin(q.z / Math.hypot(q.x, q.y, q.z)) / DEG;
    const lat = JERUSALEM.lat * DEG;
    const ha = (gmstDeg(num(nightJd)) + JERUSALEM.lon - ra) * DEG;
    const d = dec * DEG;
    const alt = Math.asin(Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(ha));
    const az = Math.atan2(-Math.cos(d) * Math.sin(ha), Math.sin(d) * Math.cos(lat) - Math.cos(d) * Math.cos(ha) * Math.sin(lat));
    return { ra, dec, speed, az: ((az / DEG) % 360 + 360) % 360, alt: alt / DEG };
  },
  /** How many numbered main-belt asteroids, their median distance to the nearest (km, to the 100,000), in Moon distances. */
  "catalog.asteroidSpacing": () => {
    const { info } = need();
    const km = info.spacing.medianNearestKm;
    return { numbered: info.numberedMainBelt, km: Math.round(km / 1e5) * 1e5, moons: Math.round(km / MOON_DIST_KM) };
  },
  /** The main belt's mass as a share of the Moon's, percent. */
  "catalog.beltMassPct": () => (100 * BELT_MASS_KG) / PLANET_FACTS.Moon.massKg,
  /** Where an orbit makes p laps for Jupiter's q (AU), from NSSDC's semi-major axis. */
  "physics.resonanceAu": (p, q) => resonanceAu(num(p), num(q), (PLANET_FACTS.Jupiter.periKm! + PLANET_FACTS.Jupiter.aphKm!) / 2 / AU_KM),
  /** At a gap: the asteroids in its 0.01 AU bin, percent of the mean of the bins 0.05 to 0.08 AU either side. */
  "catalog.gapPct": (p, q) => {
    const { info } = need();
    const g = info.gaps;
    const a = resonanceAu(num(p), num(q), (PLANET_FACTS.Jupiter.periKm! + PLANET_FACTS.Jupiter.aphKm!) / 2 / AU_KM);
    const k = Math.floor((a - g.fromAu) / g.binAu);
    const side = [-8, -7, -6, -5, 5, 6, 7, 8].map((j) => g.counts[k + j]!);
    return (100 * g.counts[k]!) / (side.reduce((s, x) => s + x, 0) / side.length);
  },
  /** Jupiter's Trojans in the file at `jd`: how many ahead of Jupiter and behind, and the median angle of each, degrees. */
  "catalog.trojans": (jd) => {
    const { file } = need();
    const t = num(jd);
    const places = new Float64Array(file.count * 3);
    smallBodyPlaces(file, t, file.count, places);
    const J = sub3(position("Jupiter", t), position("Sun", t));
    const lj = Math.atan2(J.y, J.x);
    const ahead: number[] = [];
    const behind: number[] = [];
    for (let k = 0; k < file.count; k++) {
      if (file.cls[k] !== 1) continue;
      let dl = Math.atan2(places[3 * k + 1]!, places[3 * k]!) - lj;
      dl = ((dl + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      (dl > 0 ? ahead : behind).push(Math.abs(dl) / DEG);
    }
    const med = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;
    return { ahead: ahead.length, behind: behind.length, medAhead: med(ahead), medBehind: med(behind) };
  },
  /** The angle at the Sun between Jupiter and the point that makes a triangle of equal sides with them. */
  "physics.lagrangeAngle": () => Math.atan2(Math.sqrt(3) / 2, 0.5) / DEG,
  /** A comet from its JPL elements: closest (AU), farthest (AU), one lap (years), the months of its farthest and closest points. */
  "ephemeris.comet": (id) => {
    const c = comet(id);
    const P = c.periodDays;
    return {
      q: c.qAu,
      aphelion: c.e < 1 ? (c.qAu * (1 + c.e)) / (1 - c.e) : null,
      years: P === null ? null : P / 365.25,
      farthestMonth: P === null ? null : monthOf(c.tpJd - P / 2),
      closestMonth: monthOf(c.tpJd),
    };
  },
};
