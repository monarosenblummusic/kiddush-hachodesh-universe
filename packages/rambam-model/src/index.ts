/**
 * packages/rambam-model: the geometry behind the Rambam's tables, exactly as docs/SPEC-RAMBAM-MODEL.md
 * (formulas in docs/reference/rambam_model_ref.py). Imports packages/calendar and nothing else.
 *
 * The one rule (SPEC preamble, ARCHITECTURE 2): packages/calendar computes; this package draws. Every figure
 * shown as the Rambam's is an integer taken from packages/calendar and passed through untouched (an arc's
 * `value`, a ladder bar's `value`). Everything else here is float64 geometry, tagged Model or Illustration by the
 * app, and nothing here is fed back into the calendar. No value is named like a field of VisibilityResult unless
 * it is the calendar's own integer: the construction's double elongation is `twiceElongArcsec`.
 */
import {
  COURSE_ADD,
  DEG,
  FULL,
  LATITUDE,
  MOON_EQ,
  SUN_EQ,
  meanPositions,
  visibilityForN,
  type VisibilityResult,
} from "@khu/calendar";

/* ---------- types (SPEC 14) ---------- */

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
/** Enlargement factors of the drawing (SPEC 8). Any factor other than 1 makes the diagram an Illustration. */
export type Enlarge = { sun: number; moon: number; tilt: number };

/** A field of the calendar's result that an arc may carry. */
export type CalendarField = keyof VisibilityResult;

/** An arc or ray to draw (SPEC 2.3). `sweep` is the signed turn in degrees, counter-clockwise positive. */
export type Arc = {
  id: string;
  at: "earth" | "sunCentre" | "epicycleCentre" | "moonFoot";
  /** Start direction, degrees in [0, 360). */
  from: number;
  sweep: number;
  /** The calendar's figure, untouched; null for a model arc. */
  value: number | null;
  unit: "arcsec" | "thirds" | "deg";
  field: CalendarField | null;
  kind: "calendar" | "model";
  /** Present only in an enlarged view, on the arcs at the Earth that are drawn to the enlarged body (SPEC 8 rule 3). */
  toScale?: false;
};

export type SunModel = {
  eccentricity: number;
  centre: Vec2;
  apogeePoint: Vec2;
  perigeePoint: Vec2;
  body: Vec2;
  distance: number;
  geoLongitude: number;
  /** True scale only; null in an enlarged view, where the body is moved on purpose (SPEC 8 rule 7). */
  closureArcsec: number | null;
  missParts: number | null;
  arcs: Arc[];
};

export type MoonTableModel = {
  epicycleRadius: number;
  carrierRadius: number;
  epicycleCentre: Vec2;
  farPoint: Vec2;
  meanCourseStart: Vec2;
  body: Vec2;
  distance: number;
  geoLongitude: number;
  /** True scale only; null in an enlarged view, where the body is moved on purpose (SPEC 8 rule 7). */
  closureArcsec: number | null;
  missParts: number | null;
  arcs: Arc[];
};

export type MoonFullModel = {
  epicycleRadius: number;
  /** (2 × elong) mod 360°, arcseconds: the construction's own input, not the calendar's field (R0 re-audit). */
  twiceElongArcsec: number;
  deferentCentre: Vec2;
  deferentFarPoint: Vec2;
  farSidePoint: Vec2;
  rho: number;
  epicycleCentre: Vec2;
  meanFarPoint: Vec2;
  trueFarPoint: Vec2;
  courseAddGeo: number;
  body: Vec2;
  distance: number;
  longitude: number;
  equation: number;
  latitude: number;
  arcs: Arc[];
  /** Status OK only: the construction's Moon less the calendar's true Moon, arcseconds. */
  minusCalendarArcsec?: number;
};

export type InclinedModel = {
  tilt: number;
  head: number;
  tail: number;
  normal: Vec3;
  moonLongitude: number;
  moonLatitude: number;
  geoLatitude: number;
  /** True scale only; null when the tilt is enlarged (SPEC 8 rule 7). */
  closureArcsec: number | null;
  arcs: Arc[];
};

/** A bar of the ladder (SPEC 6.2): the calendar's integers, arcseconds. `id` names the calendar's field. */
export type LadderBar = { id: "long1" | "long2" | "long3" | "long4" | "arc"; value: number; step?: number };

export type HorizonModel = {
  /** Degrees east of the true Sun along the Sun's circle, degrees north of it: the calendar's figures. */
  chart: { sun: Vec2; moonTrue: Vec2; moonSeen: Vec2 };
  ladder: LadderBar[];
  /** The sphere for Jerusalem (SPEC 6.3): Model, never the Rambam's figure. [altitude, azimuth] in degrees. */
  sphere: {
    sunsetTurn: number;
    turn: number;
    sunAltAz: Vec2;
    moonTrueAltAz: Vec2;
    moonSeenAltAz: Vec2;
    eclipticAltAz: (readonly [number, Vec2])[];
    arcSpherical: number;
    arcSphericalMinusCalendarArcmin: number;
  };
};

export type Spheres3d = {
  sunCentre: Vec3;
  sun: Vec3;
  moon: Vec3;
  moonLatitudeOnCircle: number;
  inclinedNormal: Vec3;
  headDirection: Vec3;
};

export type Fit = {
  max: number;
  at: number;
  tolerance: number;
  ok: boolean;
  residuals: number[];
  unit: "arcmin" | "deg";
  table: "SUN_EQ" | "LATITUDE" | "COURSE_ADD" | "MOON_EQ";
  greatestEquationOfConstruction?: number;
  doubleElongationOfTableDistance?: number;
};

/* ---------- constants (SPEC 2.2, 7.2, 8, 10) ---------- */

const PARTS = 60;
/**
 * The Sun's eccentricity, from the Rambam's own table (owner, 16 December 2026): of all sizes to a second of a part
 * between 2;00 and 2;10, the one whose worst difference from table 13:4 is least. It comes to 2;04,54.
 */
export function sunEccentricityFromTable(): number {
  let best = 0;
  let bestMax = Infinity;
  for (let s = 120 * 60; s <= 130 * 60; s++) {
    const e = s / 3600;
    let m = 0;
    for (let i = 0; i < SUN_EQ.length; i++) m = Math.max(m, Math.abs(sunEquation(10 * i, e) * 60 - SUN_EQ[i]!));
    if (m < bestMax - 1e-12) {
      bestMax = m;
      best = e;
    }
  }
  return best;
}
const SUN_ECC = (2 * 3600 + 4 * 60 + 54) / 3600; // 2;04,54, from table 13:4 (sunEccentricityFromTable; SPEC 2.2, 10.1)
const MOON_EPI = 5 + 15 / 60; // 5;15 Almagest
const MOON_OFFSET = 10 + 19 / 60; // 10;19 Almagest
const MOON_DEFERENT = 49 + 41 / 60; // 49;41 Almagest
const MOON_TABLE_DISTANCE = 58 + 36 / 60; // 58;36 fitted to table 15:6 (SPEC 4.2)
const TILT = 5; // 16:9
const OBLIQUITY = 23.5; // 19:6
const LATITUDE_DEG = 32; // 11:17
const SIGHTING_TURN = 5; // a third of an hour (14:6)
const DISPLAY_SUN_RADIUS = 150;

export const CONSTANTS = Object.freeze({
  parts: PARTS,
  sunEccentricity: SUN_ECC,
  moonEpicycleRadius: MOON_EPI,
  moonOffset: MOON_OFFSET,
  moonDeferentRadius: MOON_DEFERENT,
  moonTableDistance: MOON_TABLE_DISTANCE,
  tiltDeg: TILT,
  obliquityDeg: OBLIQUITY,
  latitudeDeg: LATITUDE_DEG,
  sightingTurnDeg: SIGHTING_TURN,
  /** The enlarged view's default factors (SPEC 8). */
  enlarge: Object.freeze({ sun: 6, moon: 2, tilt: 3 }),
  /** Display radii in parts (SPEC 7.2); Illustration. */
  display: Object.freeze({ moonUnit: 60, sunRadius: DISPLAY_SUN_RADIUS, mazalotRadius: 240 }),
});

/** The tolerances of SPEC 10. */
export const TOLERANCES = Object.freeze({
  sunEquationFit_arcmin: 1,
  latitudeFit_arcmin: 1,
  courseAddFit_deg: 0.75,
  moonEquationFit_arcmin: 3,
  sunClosure_arcmin: 2.5,
  moonClosure_arcmin: 5.5,
  latitudeClosure_arcmin: 4,
  arcSphericalB1_arcmin: 15,
});

const TRUE_SCALE: Enlarge = Object.freeze({ sun: 1, moon: 1, tilt: 1 });

/* ---------- small helpers (SPEC 1.1) ---------- */

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const rad = (d: number) => d * D2R;
const deg = (r: number) => r * R2D;
/** x mod 360, never negative (as Python's %). */
export function wrap360(x: number): number {
  const r = x % 360;
  return r < 0 ? r + 360 : r;
}
/** Into [−180, 180). */
export function wrap180(x: number): number {
  return wrap360(x + 180) - 180;
}
const u = (theta: number): Vec2 => [Math.cos(rad(theta)), Math.sin(rad(theta))];
const add = (a: Vec2, b: Vec2): Vec2 => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
const mul = (k: number, a: Vec2): Vec2 => [k * a[0], k * a[1]];
const norm = (a: Vec2) => Math.hypot(a[0], a[1]);
const ang = (a: Vec2) => wrap360(deg(Math.atan2(a[1], a[0])));
/** Arcseconds → degrees; thirds → degrees. */
const fromArcsec = (a: number) => a / DEG;
const fromThirds = (t: number) => t / (DEG * 60);

/** A field that the calendar returns only on evenings whose status is OK. */
function need(v: VisibilityResult, k: CalendarField): number {
  const x = v[k];
  if (typeof x !== "number") throw new Error(`the calendar gives no ${k} for N = ${v.N} (status ${v.status})`);
  return x;
}

function checkEnlarge(k: Enlarge): void {
  for (const f of [k.sun, k.moon, k.tilt]) if (!(Number.isFinite(f) && f > 0)) throw new RangeError("enlargement factors must be positive");
  // SPEC 8 rule 6.
  if (!(k.moon * MOON_EPI + MOON_OFFSET < MOON_DEFERENT)) throw new RangeError("enlarge.moon × 5;15 + 10;19 must stay under 49;41");
  if (!(k.sun * SUN_ECC < 30)) throw new RangeError("enlarge.sun × 2;04,54 must stay under 30");
  if (!(k.tilt * TILT < 30)) throw new RangeError("enlarge.tilt × 5° must stay under 30°");
}

type Turn = "ccw" | "cw" | "signed";
/** An arc from `frm` to `to` (SPEC 2.3): counter-clockwise, clockwise, or signed (the plain difference). */
function arc(id: string, at: Arc["at"], frm: number, to: number, value: number | null, unit: Arc["unit"], field: CalendarField | null, turn: Turn = "ccw", kind: Arc["kind"] = "calendar"): Arc {
  const sweep = turn === "signed" ? to - frm : turn === "cw" ? -wrap360(frm - to) : wrap360(to - frm);
  return { id, at, from: wrap360(frm), sweep, value, unit, field, kind };
}
/** SPEC 8 rule 3: in an enlarged view an arc at the Earth goes to the enlarged body; its label keeps the calendar's figure. */
const notToScale = (a: Arc, sweep: number): Arc => ({ ...a, sweep, toScale: false });

/* ---------- SPEC 3, 4, 5: the functions of the constructions ---------- */

/** The Sun's equation of the construction, degrees, for a course in degrees (SPEC 3.1). */
export function sunEquation(courseDeg: number, eccentricity: number = SUN_ECC): number {
  return deg(Math.atan2(eccentricity * Math.sin(rad(courseDeg)), PARTS + eccentricity * Math.cos(rad(courseDeg))));
}

/** The Moon's equation of a small circle at `distance` from the Earth, degrees (SPEC 4.2). */
export function moonEquation(courseDeg: number, distance: number, radius: number = MOON_EPI): number {
  return deg(Math.atan2(radius * Math.sin(rad(courseDeg)), distance + radius * Math.cos(rad(courseDeg))));
}

/** ρ(d): the full construction's distance of the small circle's centre, for a double elongation in degrees (SPEC 4.3). */
export function rhoFull(dblElongDeg: number): number {
  const s = MOON_OFFSET * Math.sin(rad(dblElongDeg));
  return MOON_OFFSET * Math.cos(rad(dblElongDeg)) + Math.sqrt(MOON_DEFERENT ** 2 - s * s);
}

/** p(d), degrees: the turn from the mean far point to the true far point; the construction's "add to the course" (SPEC 4.3). */
export function courseAddGeo(dblElongDeg: number): number {
  return deg(Math.atan2(MOON_OFFSET * Math.sin(rad(dblElongDeg)), rhoFull(dblElongDeg) + MOON_OFFSET * Math.cos(rad(dblElongDeg))));
}

/** TILT × sin ω, degrees: the form table 16:11 follows (SPEC 5). */
export function latitudeTableForm(courseDeg: number, tilt: number = TILT): number {
  return tilt * Math.sin(rad(courseDeg));
}

/** The latitude of the tilted great circle at the point whose longitude is ω past the head, degrees (SPEC 5). */
export function latitudeCircleForm(courseDeg: number, tilt: number = TILT): number {
  return deg(Math.atan(Math.tan(rad(tilt)) * Math.sin(rad(courseDeg))));
}

/* ---------- SPEC 3: the Sun ---------- */

export function sunModel(v: VisibilityResult, enlarge: Enlarge = TRUE_SCALE): SunModel {
  checkEnlarge(enlarge);
  const e = SUN_ECC * enlarge.sun;
  const A = fromThirds(v.apogee);
  const Lm = fromArcsec(v.meanSun);
  const lam = fromArcsec(v.trueSun);
  const centre = mul(e, u(A));
  const body = add(centre, mul(PARTS, u(Lm)));
  const geoLongitude = ang(body);
  const closureArcsec = wrap180(geoLongitude - lam) * 3600;
  let arcs = [
    arc("sun.apogee", "earth", 0, A, v.apogee, "thirds", "apogee"),
    arc("sun.mean", "sunCentre", 0, Lm, v.meanSun, "arcsec", "meanSun"),
    arc("sun.course", "sunCentre", A, wrap360(A + fromThirds(v.sunCourse)), v.sunCourse, "thirds", "sunCourse"),
    arc("sun.equation", "earth", Lm, Lm + fromArcsec(v.sunEq), v.sunEq, "arcsec", "sunEq", "signed"),
    arc("sun.true", "earth", 0, lam, v.trueSun, "arcsec", "trueSun"),
  ];
  if (enlarge.sun !== 1) {
    arcs = arcs.map((a) =>
      a.id === "sun.equation" ? notToScale(a, wrap180(geoLongitude - Lm)) : a.id === "sun.true" ? notToScale(a, geoLongitude) : a,
    );
  }
  return {
    eccentricity: e,
    centre,
    apogeePoint: add(centre, mul(PARTS, u(A))),
    perigeePoint: add(centre, mul(PARTS, u(A + 180))),
    body,
    distance: norm(body),
    geoLongitude,
    closureArcsec: enlarge.sun === 1 ? closureArcsec : null,
    missParts: enlarge.sun === 1 ? norm(body) * Math.abs(Math.sin(rad(closureArcsec / 3600))) : null,
    arcs,
  };
}

/* ---------- SPEC 4.2: the table construction ---------- */

/** The default construction: a small circle at the one distance table 15:6 embodies. Null unless status is OK. */
export function moonTableModel(v: VisibilityResult, enlarge: Enlarge = TRUE_SCALE): MoonTableModel | null {
  checkEnlarge(enlarge);
  if (v.status !== "OK") return null;
  const r = MOON_EPI * enlarge.moon;
  const Mm = fromArcsec(v.meanMoon);
  const Sm = fromArcsec(v.meanSun);
  const trueMoon = need(v, "trueMoon");
  const correctCourse = need(v, "correctCourse");
  const courseAdd = need(v, "courseAdd");
  const moonEq = need(v, "moonEq");
  const lam = fromArcsec(trueMoon);
  const cc = fromArcsec(correctCourse);
  const K = mul(MOON_TABLE_DISTANCE, u(Mm));
  const body = add(K, mul(r, u(Mm - cc)));
  const geoLongitude = ang(body);
  const closureArcsec = wrap180(geoLongitude - lam) * 3600;
  const startMean = Mm - courseAdd;
  let arcs = [
    arc("moon.mean", "earth", 0, Mm, v.meanMoon, "arcsec", "meanMoon"),
    arc("moon.elong", "earth", Sm, Mm, v.elong, "arcsec", "elong"),
    arc("moon.courseAdd", "epicycleCentre", Mm, startMean, courseAdd, "deg", "courseAdd", "cw"),
    arc("moon.meanCourse", "epicycleCentre", startMean, startMean - fromArcsec(v.meanCourse), v.meanCourse, "arcsec", "meanCourse", "cw"),
    arc("moon.correctCourse", "epicycleCentre", Mm, Mm - cc, correctCourse, "arcsec", "correctCourse", "cw"),
    arc("moon.equation", "earth", Mm, Mm + fromArcsec(moonEq), moonEq, "arcsec", "moonEq", "signed"),
    arc("moon.true", "earth", 0, lam, trueMoon, "arcsec", "trueMoon"),
  ];
  if (enlarge.moon !== 1) {
    arcs = arcs.map((a) =>
      a.id === "moon.equation" ? notToScale(a, wrap180(geoLongitude - Mm)) : a.id === "moon.true" ? notToScale(a, geoLongitude) : a,
    );
  }
  return {
    epicycleRadius: r,
    carrierRadius: MOON_TABLE_DISTANCE,
    epicycleCentre: K,
    farPoint: add(K, mul(r, u(Mm))),
    meanCourseStart: add(K, mul(r, u(startMean))),
    body,
    distance: norm(body),
    geoLongitude,
    closureArcsec: enlarge.moon === 1 ? closureArcsec : null,
    missParts: enlarge.moon === 1 ? norm(body) * Math.abs(Math.sin(rad(closureArcsec / 3600))) : null,
    arcs,
  };
}

/* ---------- SPEC 4.3: the full construction ---------- */

/** The full classical construction, the commentaries' layer; defined on every evening. `meanNode` from meanPositions(N). */
export function moonFullModel(v: VisibilityResult, meanNode: number, enlarge: Enlarge = TRUE_SCALE): MoonFullModel {
  checkEnlarge(enlarge);
  const r = MOON_EPI * enlarge.moon;
  const Mm = fromArcsec(v.meanMoon);
  const am = fromArcsec(v.meanCourse);
  const twiceElongArcsec = (2 * v.elong) % FULL;
  const d = fromArcsec(twiceElongArcsec);
  const LamA = Mm - d;
  const Dc = mul(MOON_OFFSET, u(LamA));
  const N = mul(-1, Dc);
  const rho = rhoFull(d);
  const K = mul(rho, u(Mm));
  const thMa = ang(sub(K, N));
  const p = wrap180(Mm - thMa);
  const body = add(K, mul(r, u(thMa - am)));
  const longitude = ang(body);
  const node = fromArcsec((((FULL - meanNode) % FULL) + FULL) % FULL);
  const out: MoonFullModel = {
    epicycleRadius: r,
    twiceElongArcsec,
    deferentCentre: Dc,
    deferentFarPoint: add(Dc, mul(MOON_DEFERENT, u(LamA))),
    farSidePoint: N,
    rho,
    epicycleCentre: K,
    meanFarPoint: add(K, mul(r, u(thMa))),
    trueFarPoint: add(K, mul(r, u(Mm))),
    courseAddGeo: p,
    body,
    distance: norm(body),
    longitude,
    equation: wrap180(longitude - Mm),
    latitude: TILT * enlarge.tilt * Math.sin(rad(longitude - node)),
    arcs: [
      // R0 audit B1: the calendar's arc exactly when visibilityForN returns dblElong; otherwise a model arc.
      v.dblElong !== undefined
        ? arc("moonFull.dblElong", "earth", LamA, Mm, v.dblElong, "arcsec", "dblElong")
        : arc("moonFull.dblElong", "earth", LamA, Mm, null, "arcsec", null, "ccw", "model"),
      arc("moonFull.meanCourse", "epicycleCentre", thMa, thMa - am, v.meanCourse, "arcsec", "meanCourse", "cw"),
      arc("moonFull.courseAdd", "epicycleCentre", thMa, thMa + p, null, "deg", null, "signed", "model"),
      arc("moonFull.equation", "earth", Mm, Mm + wrap180(longitude - Mm), null, "deg", null, "signed", "model"),
    ],
  };
  if (v.status === "OK") out.minusCalendarArcsec = wrap180(longitude - fromArcsec(need(v, "trueMoon"))) * 3600;
  return out;
}

/* ---------- SPEC 5: the inclined circle ---------- */

export function inclinedModel(v: VisibilityResult, enlarge: Enlarge = TRUE_SCALE): InclinedModel | null {
  checkEnlarge(enlarge);
  if (v.status !== "OK") return null;
  const tilt = TILT * enlarge.tilt;
  const nodeA = need(v, "node");
  const latCourse = need(v, "latCourse");
  const nodeMin = need(v, "nodeMin");
  const trueMoonMin = need(v, "trueMoonMin");
  const lat1 = need(v, "lat1");
  const node = fromArcsec(nodeA);
  const w = fromArcsec(latCourse);
  const geoLatitude = latitudeTableForm(w, tilt);
  let arcs = [
    arc("lat.head", "earth", 0, node, nodeA, "arcsec", "node"),
    arc("lat.course", "earth", fromArcsec(nodeMin), fromArcsec(trueMoonMin), latCourse, "arcsec", "latCourse"),
    arc("lat.lat1", "moonFoot", 0, fromArcsec(lat1), lat1, "arcsec", "lat1", "signed"),
  ];
  if (enlarge.tilt !== 1) arcs = arcs.map((a) => (a.id === "lat.lat1" ? notToScale(a, geoLatitude) : a));
  return {
    tilt,
    head: node,
    tail: wrap360(node + 180),
    normal: [Math.sin(rad(tilt)) * Math.sin(rad(node)), -Math.sin(rad(tilt)) * Math.cos(rad(node)), Math.cos(rad(tilt))],
    moonLongitude: fromArcsec(trueMoonMin),
    moonLatitude: fromArcsec(lat1),
    geoLatitude,
    closureArcsec: enlarge.tilt === 1 ? (geoLatitude - fromArcsec(lat1)) * 3600 : null,
    arcs,
  };
}

/* ---------- SPEC 6: the western horizon ---------- */

/** Ecliptic longitude and latitude → [right ascension, declination], degrees, with the inclination of 19:6. */
export function equatorial(lambdaDeg: number, betaDeg: number): Vec2 {
  const l = rad(lambdaDeg);
  const b = rad(betaDeg);
  const e = rad(OBLIQUITY);
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  return [wrap360(deg(ra)), deg(dec)];
}

/** The turn of the sphere (degrees) at which the point sets in Jerusalem: right ascension + half its day arc. */
export function settingTurn(lambdaDeg: number, betaDeg: number): number {
  const [ra, dec] = equatorial(lambdaDeg, betaDeg);
  return ra + deg(Math.acos(-Math.tan(rad(dec)) * Math.tan(rad(LATITUDE_DEG))));
}

/** [altitude, azimuth from north through east], degrees, when the sphere's turn is `turn`. */
export function altAz(lambdaDeg: number, betaDeg: number, turn: number): Vec2 {
  const [ra, dec] = equatorial(lambdaDeg, betaDeg);
  const H = rad(turn - ra);
  const d = rad(dec);
  const f = rad(LATITUDE_DEG);
  const alt = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H));
  return [deg(alt), wrap360(deg(az))];
}

/** Status OK only. The chart and the ladder are the calendar's figures; the sphere is Model. */
export function horizonModel(v: VisibilityResult): HorizonModel | null {
  if (v.status !== "OK") return null;
  const long1 = need(v, "long1");
  const long2 = need(v, "long2");
  const long3 = need(v, "long3");
  const long4 = need(v, "long4");
  const lat1 = need(v, "lat1");
  const lat2 = need(v, "lat2");
  const arcV = need(v, "arc");
  const ts = fromArcsec(need(v, "trueSunMin"));
  const l1 = fromArcsec(long1);
  const b1 = fromArcsec(lat1);
  const l2 = fromArcsec(long2);
  const b2 = fromArcsec(lat2);
  const sunset = settingTurn(ts, 0);
  const turn = sunset + SIGHTING_TURN;
  const arcSpherical = wrap180(settingTurn(ts + l2, b2) - sunset);
  return {
    chart: { sun: [0, 0], moonTrue: [l1, b1], moonSeen: [l2, b2] },
    ladder: [
      { id: "long1", value: long1 },
      { id: "long2", value: long2, step: long2 - long1 },
      { id: "long3", value: long3, step: long3 - long2 },
      { id: "long4", value: long4, step: need(v, "adj4") },
      { id: "arc", value: arcV, step: need(v, "geo") },
    ],
    sphere: {
      sunsetTurn: wrap360(sunset),
      turn: wrap360(turn),
      sunAltAz: altAz(ts, 0, turn),
      moonTrueAltAz: altAz(ts + l1, b1, turn),
      moonSeenAltAz: altAz(ts + l2, b2, turn),
      eclipticAltAz: [-10, 0, 10, 20, 30].map((k) => [k, altAz(ts + k, 0, turn)] as const),
      arcSpherical,
      arcSphericalMinusCalendarArcmin: (arcSpherical - fromArcsec(arcV)) * 60,
    },
  };
}

/* ---------- SPEC 7: the spheres in 3D ---------- */

/**
 * The 3D view's points (display radii are Illustration). `layer` "table" uses the calendar's true Moon and the table
 * construction's distance when status is OK; otherwise, and for "full", the full construction's Moon.
 */
export function spheres3d(v: VisibilityResult, meanNode: number, layer: "table" | "full", enlarge: Enlarge = TRUE_SCALE): Spheres3d {
  const sun = sunModel(v, enlarge);
  const node = fromArcsec((((FULL - meanNode) % FULL) + FULL) % FULL);
  let lon: number;
  let dist: number;
  const mt = layer === "table" ? moonTableModel(v, enlarge) : null;
  if (mt) {
    // SPEC 8 rule 3: enlarged, the Moon is drawn at the enlarged body.
    lon = enlarge.moon === 1 ? fromArcsec(need(v, "trueMoon")) : mt.geoLongitude;
    dist = mt.distance;
  } else {
    const full = moonFullModel(v, meanNode, enlarge);
    lon = full.longitude;
    dist = full.distance;
  }
  const tilt = TILT * enlarge.tilt;
  const ks = DISPLAY_SUN_RADIUS / PARTS;
  const beta = latitudeCircleForm(lon - node, tilt);
  const cb = Math.cos(rad(beta));
  const [lx, ly] = u(lon);
  return {
    sunCentre: [ks * sun.centre[0], ks * sun.centre[1], 0],
    sun: [ks * sun.body[0], ks * sun.body[1], 0],
    moon: [dist * cb * lx, dist * cb * ly, dist * Math.sin(rad(beta))],
    moonLatitudeOnCircle: beta,
    inclinedNormal: [Math.sin(rad(tilt)) * Math.sin(rad(node)), -Math.sin(rad(tilt)) * Math.cos(rad(node)), Math.cos(rad(tilt))],
    headDirection: [Math.cos(rad(node)), Math.sin(rad(node)), 0],
  };
}

/* ---------- one evening ---------- */

export type Evening = {
  calendar: VisibilityResult;
  sun: SunModel;
  moonTable: MoonTableModel | null;
  moonFull: MoonFullModel;
  inclined: InclinedModel | null;
  horizon: HorizonModel | null;
  spheres3d: Spheres3d;
};

/** Everything the section draws for the evening N days from the epoch. */
export function evening(n: number, enlarge: Enlarge = TRUE_SCALE): Evening {
  const v = visibilityForN(n);
  const mn = meanPositions(n).meanNode;
  return {
    calendar: v,
    sun: sunModel(v, enlarge),
    moonTable: moonTableModel(v, enlarge),
    moonFull: moonFullModel(v, mn, enlarge),
    inclined: inclinedModel(v, enlarge),
    horizon: horizonModel(v),
    spheres3d: spheres3d(v, mn, v.status === "OK" ? "table" : "full", enlarge),
  };
}

/* ---------- SPEC 10: the fits, for the check runner ---------- */

function worst(residuals: number[], step: number): { max: number; at: number } {
  let i = 0;
  for (let j = 1; j < residuals.length; j++) if (Math.abs(residuals[j]!) > Math.abs(residuals[i]!)) i = j;
  return { max: Math.abs(residuals[i]!), at: i * step };
}
function fit(residuals: number[], step: number, tolerance: number, unit: Fit["unit"], table: Fit["table"]): Fit {
  const w = worst(residuals, step);
  return { ...w, tolerance, ok: w.max <= tolerance, residuals, unit, table };
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Table 13:4 against the eccentric of 2;04,54, every 10°, minutes (SPEC 10.1). */
export function sunEquationFit(): Fit {
  const r = range(SUN_EQ.length).map((i) => sunEquation(10 * i) * 60 - SUN_EQ[i]!);
  return { ...fit(r, 10, TOLERANCES.sunEquationFit_arcmin, "arcmin", "SUN_EQ"), greatestEquationOfConstruction: deg(Math.asin(SUN_ECC / PARTS)) * 60 };
}

/** Table 16:11 against 5° × sin ω, every 10°, minutes (SPEC 10.2). */
export function latitudeFit(): Fit {
  const r = range(LATITUDE.length).map((i) => latitudeTableForm(10 * i) * 60 - LATITUDE[i]!);
  return fit(r, 10, TOLERANCES.latitudeFit_arcmin, "arcmin", "LATITUDE");
}

/** Table 16:11 against the tilted great circle (SPEC 5, 10.2). */
export function latitudeCircleFormFit(): Fit {
  const r = range(LATITUDE.length).map((i) => latitudeCircleForm(10 * i) * 60 - LATITUDE[i]!);
  return fit(r, 10, TOLERANCES.latitudeFit_arcmin, "arcmin", "LATITUDE");
}

/** 15:3's added degrees against p(d), every whole d from 0 to 63, degrees (SPEC 10.3). */
export function courseAddFit(): Fit {
  const last = COURSE_ADD[COURSE_ADD.length - 1]![0];
  const r = range(last + 1).map((d) => courseAddGeo(d) - COURSE_ADD.find(([hi]) => d <= hi)![1]);
  return fit(r, 1, TOLERANCES.courseAddFit_deg, "deg", "COURSE_ADD");
}

/** Table 15:6 against a small circle of 5;15 at 58;36, every 10°, minutes (SPEC 10.4). */
export function moonEquationFit(): Fit {
  const r = range(MOON_EQ.length).map((i) => moonEquation(10 * i, MOON_TABLE_DISTANCE) * 60 - MOON_EQ[i]!);
  // The double elongation at which the full construction's distance is the table's.
  let lo = 0;
  let hi = 90;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (rhoFull(mid) > MOON_TABLE_DISTANCE) lo = mid;
    else hi = mid;
  }
  return {
    ...fit(r, 10, TOLERANCES.moonEquationFit_arcmin, "arcmin", "MOON_EQ"),
    doubleElongationOfTableDistance: lo,
    greatestEquationOfConstruction: deg(Math.asin(MOON_EPI / MOON_TABLE_DISTANCE)) * 60,
  };
}

/** The Moon's four sizes, in parts (SPEC 2.2). */
export function moonGeometry(): { epicycle: number; offset: number; deferent: number; tableDistance: number } {
  return { epicycle: MOON_EPI, offset: MOON_OFFSET, deferent: MOON_DEFERENT, tableDistance: MOON_TABLE_DISTANCE };
}
