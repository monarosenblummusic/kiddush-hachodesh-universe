/**
 * The body table of ARCHITECTURE 7.3 (version 2), U2 item 2: every body the app can show inside the Solar System,
 * where it is (`position`), which frame it lives in (`bodyFrameId`, `frameFor`) and how much to trust it (`bodyTag`).
 *
 * - Sun, planets, the Moon and Pluto: astronomy-engine.
 * - Jupiter's four large moons: astronomy-engine (`JupiterMoons`) in 1600–2200, the fit outside (SPEC-SKY 10.5).
 * - The other moons: `sky.moonPositionKm`, the fit of SPEC-SKY 10.
 * - Small bodies: two-body orbits from JPL Small-Body Database elements at their stated epoch.
 * - Voyager 1: a table of positions and velocities from JPL Horizons, joined by cubic Hermite curves.
 */
import * as A from "astronomy-engine";
import { AU_M, quatIdentity, vec3, type Frame, type FrameId, type Position, type Vec3 } from "@khu/frames";
import { MOONS, moonPositionKm, moonTag, solveKepler, type MoonName } from "@khu/sky";
import { J2000 } from "@khu/time";
import { SMALL_BODY_ROWS } from "./data/smallBodies.data.ts";
import { VOYAGER1_ROWS } from "./data/voyager1.data.ts";
import { baryState } from "./memo.ts";

const DEG = Math.PI / 180;
const KM_PER_AU = AU_M / 1000;
const time = (jd: number) => A.MakeTime(jd - J2000);
const EQJ_TO_ECL = A.Rotation_EQJ_ECL();
const eqjToEcl = (v: A.Vector, factor = 1): Vec3 => {
  const r = A.RotateVector(EQJ_TO_ECL, v);
  return vec3(r.x * factor, r.y * factor, r.z * factor);
};

export type BodyKind = "star" | "planet" | "dwarf" | "moon" | "small" | "spacecraft";
export type BodyRow = {
  kind: BodyKind;
  /** The body it circles; null for the Sun and for bodies that circle the Sun. Moons name their planet. */
  parent: BodyId | null;
  radiusKm: number;
  /** Geometric albedo for the generic sunlit ball (SPEC-SKY 4); null where a formula of its own exists or none is sourced. */
  albedo: number | null;
  source: string;
};

const PLANET_IDS = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"] as const;
const MOON_IDS = Object.keys(MOONS) as MoonName[];
type SmallId = (typeof SMALL_BODY_ROWS)[number]["id"];
export type BodyId = "Sun" | (typeof PLANET_IDS)[number] | MoonName | "Pluto" | SmallId | "Voyager1";

const NSSDC_PLANETS = "NASA NSSDC planetary fact sheets (volumetric mean radius)";
const MOON_SOURCE = (planet: string) =>
  `Mean radius: JPL SSD Planetary Satellite Physical Parameters. Geometric albedo: NASA NSSDC ${planet} fact sheet. Both read 8 December 2026. Orbit: SPEC-SKY 10.`;

/** JPL SSD "Planetary Satellite Physical Parameters", mean radius (km), read 8 December 2026. */
const MOON_RADIUS_KM: Record<MoonName, number> = {
  Moon: 1737.4, Phobos: 11.08, Deimos: 6.2, Io: 1821.49, Europa: 1560.8, Ganymede: 2631.2, Callisto: 2410.3, Amalthea: 83.5,
  Himalia: 85.0, Mimas: 198.2, Enceladus: 252.1, Tethys: 531.1, Dione: 561.4, Rhea: 763.5, Titan: 2574.76, Hyperion: 135.0,
  Iapetus: 734.3, Phoebe: 106.5, Miranda: 235.8, Ariel: 578.9, Umbriel: 584.7, Titania: 788.9, Oberon: 761.4, Triton: 1352.6,
  Proteus: 208.0, Nereid: 170.0, Charon: 606.0,
};

/**
 * NASA NSSDC fact sheets (Moon, Mars, Jovian, Saturnian, Uranian and Neptunian satellites, Pluto), visual geometric
 * albedo, read 8 December 2026. Iapetus is printed "0.05 / 0.5" (its two faces): no single value, so null.
 */
const MOON_ALBEDO: Record<MoonName, number | null> = {
  Moon: 0.12, Phobos: 0.07, Deimos: 0.08, Io: 0.62, Europa: 0.68, Ganymede: 0.44, Callisto: 0.19, Amalthea: 0.09, Himalia: 0.03,
  Mimas: 0.6, Enceladus: 1.0, Tethys: 0.8, Dione: 0.7, Rhea: 0.7, Titan: 0.22, Hyperion: 0.3, Iapetus: null, Phoebe: 0.08,
  Miranda: 0.32, Ariel: 0.39, Umbriel: 0.21, Titania: 0.27, Oberon: 0.23, Triton: 0.72, Proteus: 0.1, Nereid: 0.16, Charon: 0.42,
};

const PLANET_RADIUS_KM: Record<(typeof PLANET_IDS)[number], number> = {
  Mercury: 2439.7, Venus: 6051.8, Earth: 6371.0, Mars: 3389.5, Jupiter: 69911, Saturn: 58232, Uranus: 25362, Neptune: 24622,
};

function buildTable(): Record<BodyId, BodyRow> {
  const t: Partial<Record<BodyId, BodyRow>> = {};
  t.Sun = { kind: "star", parent: null, radiusKm: 695700, albedo: null, source: "IAU 2015 nominal solar radius (SPEC-SKY 2)" };
  for (const p of PLANET_IDS) t[p] = { kind: "planet", parent: null, radiusKm: PLANET_RADIUS_KM[p], albedo: null, source: `${NSSDC_PLANETS}; positions astronomy-engine 2.1.19` };
  for (const m of MOON_IDS) {
    const planet = MOONS[m].planet as BodyId;
    t[m] = { kind: "moon", parent: planet, radiusKm: MOON_RADIUS_KM[m], albedo: MOON_ALBEDO[m], source: MOON_SOURCE(planet) };
  }
  t.Pluto = { kind: "dwarf", parent: null, radiusKm: 1188.0, albedo: 0.52, source: "NASA NSSDC Pluto fact sheet (radius, geometric albedo), read 8 December 2026; position astronomy-engine 2.1.19" };
  for (const r of SMALL_BODY_ROWS) {
    t[r.id] = { kind: r.kind, parent: null, radiusKm: r.radiusKm, albedo: r.albedo, source: `JPL Small-Body Database (${r.name}): elements at JD ${r.epochJd}, diameter and albedo` };
  }
  t.Voyager1 = { kind: "spacecraft", parent: null, radiusKm: 0.00183, albedo: null, source: "JPL Horizons (target -31), path read 8 December 2026; size: its 3.66 m high-gain antenna (NASA)" };
  return t as Record<BodyId, BodyRow>;
}

export const BODY_TABLE: Readonly<Record<BodyId, BodyRow>> = buildTable();
export const BODY_IDS = Object.keys(BODY_TABLE) as BodyId[];
export const isBodyId = (s: string): s is BodyId => Object.hasOwn(BODY_TABLE, s);

/** Bodies with moons in the table, whose `BODY` frame the moons live in. */
export const MOON_HOSTS = [...new Set(MOON_IDS.map((m) => MOONS[m].planet))].filter((p) => p !== "Earth") as BodyId[];

/* ---------- frames ---------- */

/** The frame a body's own centre is the origin of: EARTH for the Earth (the spine), `BODY:<id>` for any other. */
export const bodyFrameId = (id: BodyId): FrameId => (id === "Earth" ? "EARTH" : `BODY:${id}`);

/** The frame a body's position is given in: SOLAR for what circles the Sun, its planet's frame for a moon. */
export function positionFrameId(id: BodyId): FrameId {
  const parent = BODY_TABLE[id].parent;
  return parent === null ? "SOLAR" : bodyFrameId(parent);
}

/**
 * The run-time `BODY` frame of a body (ARCHITECTURE 4.1): origin at the body, kilometres, J2000 ecliptic axes.
 * Its parent is SOLAR, or its planet's frame for a moon. EARTH is in the spine and has no run-time frame.
 */
export function frameFor(id: BodyId): Frame {
  if (id === "Earth") throw new Error("EARTH is a spine frame");
  const parent = positionFrameId(id);
  return {
    id: bodyFrameId(id),
    parent,
    unitMeters: 1000,
    // position() is given in the parent's own units: AU in SOLAR, km in a planet's frame.
    originInParent: (jd: number) => {
      const p = position(id, jd);
      return vec3(p.x, p.y, p.z);
    },
    rotationToParent: quatIdentity,
  };
}

/* ---------- positions ---------- */

const yearOf = (jd: number) => 2000 + (jd - 2451545) / 365.25;
const GALILEAN = { Io: "io", Europa: "europa", Ganymede: "ganymede", Callisto: "callisto" } as const;
/** The years in which astronomy-engine's Jupiter moons are used (the window ARCHITECTURE 6.6 calls Real data). */
export const LIBRARY_YEARS = { from: 1600, to: 2200 } as const;
const inLibraryYears = (jd: number) => yearOf(jd) >= LIBRARY_YEARS.from && yearOf(jd) <= LIBRARY_YEARS.to;

function smallBodyHelio(row: (typeof SMALL_BODY_ROWS)[number], jd: number): Vec3 {
  const M = (row.meanAnomalyDeg + row.meanMotionDegPerDay * (jd - row.epochJd)) * DEG;
  const e = row.e;
  const E = solveKepler(M, e);
  const xp = row.aAu * (Math.cos(E) - e);
  const yp = row.aAu * Math.sqrt(1 - e * e) * Math.sin(E);
  const O = row.nodeDeg * DEG;
  const w = row.periArgDeg * DEG;
  const i = row.iDeg * DEG;
  const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
  return vec3(
    (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp,
    (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp,
    sw * si * xp + cw * si * yp,
  );
}

/** The first and last instants of Voyager 1's table. */
export const VOYAGER1_SPAN = { from: VOYAGER1_ROWS[0]![0]!, to: VOYAGER1_ROWS[VOYAGER1_ROWS.length - 1]![0]! } as const;

function voyager1(jd: number): Vec3 {
  const rows = VOYAGER1_ROWS;
  if (!(jd >= VOYAGER1_SPAN.from && jd <= VOYAGER1_SPAN.to)) throw new RangeError("Voyager 1 has no place at this time");
  let lo = 0;
  let hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rows[mid]![0]! <= jd) lo = mid;
    else hi = mid;
  }
  const a = rows[lo]!;
  const b = rows[hi]!;
  const h = b[0]! - a[0]!;
  const s = h === 0 ? 0 : (jd - a[0]!) / h;
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1;
  const h10 = s ** 3 - 2 * s ** 2 + s;
  const h01 = -2 * s ** 3 + 3 * s ** 2;
  const h11 = s ** 3 - s ** 2;
  const c = (k: number) => h00 * a[k]! + h10 * h * a[k + 3]! + h01 * b[k]! + h11 * h * b[k + 3]!;
  return vec3(c(1), c(2), c(3));
}

export const isVisibleAt = (id: BodyId, jd: number): boolean => id !== "Voyager1" || (jd >= VOYAGER1_SPAN.from && jd <= VOYAGER1_SPAN.to);

/**
 * Where a body is (geometric, no light-time): planets, Pluto, small bodies and Voyager 1 in SOLAR (AU, from the
 * barycentre); the Moon in EARTH (km); other moons in their planet's BODY frame (km).
 */
export function position(id: BodyId, jd: number): Position {
  const row = BODY_TABLE[id];
  if (row.kind === "moon") {
    const frame = positionFrameId(id);
    if (id === "Moon") {
      const v = eqjToEcl(A.GeoMoon(time(jd)), KM_PER_AU);
      return { frame, ...v };
    }
    if (id in GALILEAN && inLibraryYears(jd)) {
      const info = A.JupiterMoons(time(jd));
      const s = info[GALILEAN[id as keyof typeof GALILEAN]];
      return { frame, ...eqjToEcl(new A.Vector(s.x, s.y, s.z, s.t), KM_PER_AU) };
    }
    const [x, y, z] = moonPositionKm(id as MoonName, jd);
    return { frame, x, y, z };
  }
  if (id === "Voyager1") return { frame: "SOLAR", ...voyager1(jd) };
  const small = SMALL_BODY_ROWS.find((r) => r.id === id);
  if (small) {
    const s = baryState(A.Body.Sun, jd);
    const sun = eqjToEcl(new A.Vector(s.x, s.y, s.z, s.t));
    const h = smallBodyHelio(small, jd);
    return { frame: "SOLAR", x: sun.x + h.x, y: sun.y + h.y, z: sun.z + h.z };
  }
  const s = baryState(id, jd);
  return { frame: "SOLAR", ...eqjToEcl(new A.Vector(s.x, s.y, s.z, s.t)) };
}

/* ---------- honesty ---------- */

export type BodyTag = { tag: "real" | "real-approx" | "model" | "illustration"; note: "place-approximate" | null };

/** The honesty tag of a body at an instant (ARCHITECTURE 6.6). */
export function bodyTag(id: BodyId, jd: number): BodyTag {
  const row = BODY_TABLE[id];
  if (row.kind === "moon" && id !== "Moon") {
    if (id in GALILEAN && inLibraryYears(jd)) return { tag: "real", note: null };
    const t = moonTag(id as MoonName, jd);
    return { tag: t.tag, note: t.alongOrbitApproximate && t.tag === "model" ? "place-approximate" : null };
  }
  if (row.kind === "small" || (row.kind === "dwarf" && id !== "Pluto")) return { tag: "real-approx", note: null };
  if (id === "Voyager1") return { tag: "real", note: null };
  return { tag: inLibraryYears(jd) ? "real" : "real-approx", note: null };
}
