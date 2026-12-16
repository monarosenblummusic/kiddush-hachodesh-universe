/**
 * The planet card (U5, docs/U5-PLAN.md section 3): the facts of the Sun, a planet, the Moon or Pluto in three groups
 * (size, motion, energy), each value with its tag and, where it means something, its ratio to the Earth's.
 *
 * Constants are NASA NSSDC's (Real data, read 16 December 2026, `packages/ephemeris/src/data/planetFacts.data.ts`).
 * Values "now" come from the ephemeris and carry the body's own place tag. "Energy" is read as the energy that flows
 * through a planet (U5-A3): the sunlight arriving on each square metre and in all, what it absorbs, the heat it gives
 * off from inside (the giants), its temperature; under "More", the energy of its motion round the Sun.
 */
import { length, sub } from "@khu/frames";
import { AU_M } from "@khu/frames";
import { BODY_TABLE, PLANET_FACTS, SUN_LUMINOSITY_W, bodyTag, hasFacts, solarPosition, type BodyId, type FactBodyId, type TempKind } from "@khu/ephemeris";

export type Tag = "real" | "real-approx" | "model" | "illustration";
export type CardGroup = "size" | "motion" | "energy" | "more";
export type CardUnit =
  | "km" | "kg" | "kgm3" | "ms2" | "kms" | "ratio" | "hours" | "days" | "deg" | "count" | "wm2" | "watts" | "kelvin" | "joules" | "seconds" | "m";
export type CardLine = {
  key: string;
  group: CardGroup;
  value: number;
  /** A second value for a range (the Moon's and Pluto's temperature). */
  value2?: number;
  unit: CardUnit;
  tag: Tag;
  /** value ÷ the Earth's, where the comparison means something. */
  timesEarth: number | null;
  /** A short qualifier key: backwards, at one bar, range, etc. */
  note?: string;
};

const PI = Math.PI;
/** Heliocentric distance, metres, and speed round the Sun, m/s (the Moon: round the Earth), from the ephemeris. */
export function motionNow(id: BodyId, jd: number): { sunDistanceM: number; speedMS: number } {
  const at = (t: number) => sub(solarPosition(id, t), solarPosition(id === "Moon" ? "Earth" : "Sun", t));
  const r = length(sub(solarPosition(id, jd), solarPosition("Sun", jd))) * AU_M;
  const h = 0.01; // days
  const v = (length(sub(at(jd + h), at(jd - h))) * AU_M) / (2 * h * 86400);
  return { sunDistanceM: r, speedMS: v };
}

/** Sunlight on each square metre facing the Sun, W/m², at a distance in metres (IAU 2015 nominal luminosity). */
export const irradiance = (distanceM: number): number => SUN_LUMINOSITY_W / (4 * PI * distanceM * distanceM);

export function planetCard(id: FactBodyId, jd: number): CardLine[] {
  const f = PLANET_FACTS[id];
  const e = PLANET_FACTS.Earth;
  const place = bodyTag(id as BodyId, jd).tag;
  const radiusM = BODY_TABLE[id as BodyId].radiusKm * 1000;
  const ratio = (a: number | null, b: number | null) => (a === null || b === null || b === 0 ? null : a / b);
  const lines: CardLine[] = [];
  const add = (l: CardLine) => lines.push(l);

  // Size.
  add({ key: "diameter", group: "size", value: f.diameterKm, unit: "km", tag: "real", timesEarth: ratio(f.diameterKm, e.diameterKm) });
  add({ key: "mass", group: "size", value: f.massKg, unit: "kg", tag: "real", timesEarth: ratio(f.massKg, e.massKg) });
  add({ key: "density", group: "size", value: f.densityKgM3, unit: "kgm3", tag: "real", timesEarth: ratio(f.densityKgM3, e.densityKgM3) });
  add({ key: "gravity", group: "size", value: f.gravityMS2, unit: "ms2", tag: "real", timesEarth: ratio(f.gravityMS2, e.gravityMS2) });
  add({ key: "escape", group: "size", value: f.escapeKmS, unit: "kms", tag: "real", timesEarth: ratio(f.escapeKmS, e.escapeKmS) });
  if (f.flattening > 0.001) add({ key: "flattening", group: "size", value: f.flattening, unit: "ratio", tag: "real", timesEarth: null });

  // Motion.
  if (f.dayH !== null) add({ key: "day", group: "motion", value: f.dayH, unit: "hours", tag: "real", timesEarth: ratio(f.dayH, e.dayH) });
  add({ key: "rotation", group: "motion", value: Math.abs(f.rotationH), unit: "hours", tag: "real", timesEarth: null, ...(f.rotationH < 0 ? { note: "backwards" } : {}) });
  add({ key: "tilt", group: "motion", value: f.tiltDeg, unit: "deg", tag: "real", timesEarth: null });
  if (f.yearDays !== null) add({ key: id === "Moon" ? "month" : "year", group: "motion", value: f.yearDays, unit: "days", tag: "real", timesEarth: id === "Moon" ? null : ratio(f.yearDays, e.yearDays) });
  const now = id === "Sun" ? null : motionNow(id as BodyId, jd);
  if (now) {
    if (id !== "Moon") add({ key: "sunNow", group: "motion", value: now.sunDistanceM / 1000, unit: "km", tag: place, timesEarth: null });
    add({ key: id === "Moon" ? "speedEarth" : "speedNow", group: "motion", value: now.speedMS / 1000, unit: "kms", tag: place, timesEarth: null });
  }
  if (f.periKm !== null && f.aphKm !== null) {
    add({ key: id === "Moon" ? "nearEarth" : "nearSun", group: "motion", value: f.periKm, unit: "km", tag: "real", timesEarth: null });
    add({ key: id === "Moon" ? "farEarth" : "farSun", group: "motion", value: f.aphKm, unit: "km", tag: "real", timesEarth: null });
  }
  if (f.moons !== null) add({ key: "moons", group: "motion", value: f.moons, unit: "count", tag: "real", timesEarth: null });

  // Energy.
  if (id === "Sun") {
    add({ key: "power", group: "energy", value: SUN_LUMINOSITY_W, unit: "watts", tag: "real", timesEarth: null });
  } else if (now) {
    const s = irradiance(now.sunDistanceM);
    const intercepted = s * PI * radiusM * radiusM;
    add({ key: "sunlight", group: "energy", value: s, unit: "wm2", tag: place, timesEarth: null });
    add({ key: "intercepted", group: "energy", value: intercepted, unit: "watts", tag: place, timesEarth: null });
    if (f.bondAlbedo !== null) {
      const absorbed = intercepted * (1 - f.bondAlbedo);
      add({ key: "absorbed", group: "energy", value: absorbed, unit: "watts", tag: place, timesEarth: null });
      if (f.heatRatio !== null) add({ key: "givesOff", group: "energy", value: f.heatRatio, unit: "ratio", tag: "real", timesEarth: null });
    }
  }
  const tempNote: Record<TempKind, string | undefined> = { mean: undefined, oneBar: "oneBar", range: "range", effective: "effective" };
  const tn = tempNote[f.tempKind];
  add({ key: "temperature", group: "energy", value: f.tempK, ...(f.tempMaxK !== null ? { value2: f.tempMaxK } : {}), unit: "kelvin", tag: "real", timesEarth: null, ...(tn ? { note: tn } : {}) });

  // More: the energy of its motion round the Sun, and how long the Sun takes to give off as much.
  if (now && id !== "Moon") {
    const ke = 0.5 * f.massKg * now.speedMS * now.speedMS;
    add({ key: "orbitEnergy", group: "more", value: ke, unit: "joules", tag: place, timesEarth: null });
    add({ key: "sunSeconds", group: "more", value: ke / SUN_LUMINOSITY_W, unit: "seconds", tag: place, timesEarth: null });
  }
  return lines;
}

/** The four facts at the head of the tap menu (U5-A5): diameter, mass, day, year, each with its ratio to the Earth. */
export function headFacts(id: string): CardLine[] | null {
  if (!hasFacts(id) || id === "Sun" || id === "Moon") return null;
  const keys = ["diameter", "mass", "day", "year"];
  return planetCard(id, 2451545).filter((l) => keys.includes(l.key));
}
