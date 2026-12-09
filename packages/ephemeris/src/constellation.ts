/**
 * Which constellation a direction falls in (JOURNEYS 3.2), by the IAU boundaries that astronomy-engine carries
 * (Roman 1987, the 1875.0 boundaries, precessed from the J2000 direction given).
 */
import * as A from "astronomy-engine";
import type { Vec3 } from "@khu/frames";

const OBL = (23.4392911 * Math.PI) / 180;

/** The IAU three-letter abbreviations, as astronomy-engine gives them. */
export const CONSTELLATION_IDS = [
  "And", "Ant", "Aps", "Aqr", "Aql", "Ara", "Ari", "Aur", "Boo", "Cae", "Cam", "Cnc", "CVn", "CMa", "CMi", "Cap", "Car", "Cas",
  "Cen", "Cep", "Cet", "Cha", "Cir", "Col", "Com", "CrA", "CrB", "Crv", "Crt", "Cru", "Cyg", "Del", "Dor", "Dra", "Equ", "Eri",
  "For", "Gem", "Gru", "Her", "Hor", "Hya", "Hyi", "Ind", "Lac", "Leo", "LMi", "Lep", "Lib", "Lup", "Lyn", "Lyr", "Men", "Mic",
  "Mon", "Mus", "Nor", "Oct", "Oph", "Ori", "Pav", "Peg", "Per", "Phe", "Pic", "Psc", "PsA", "Pup", "Pyx", "Ret", "Sge", "Sgr",
  "Sco", "Scl", "Sct", "Ser", "Sex", "Tau", "Tel", "Tri", "TrA", "Tuc", "UMa", "UMi", "Vel", "Vir", "Vol", "Vul",
] as const;
export type ConstellationId = (typeof CONSTELLATION_IDS)[number];

/** The constellation a direction (J2000 ecliptic axes, any length) points into. */
export function constellationOf(dir: Vec3): ConstellationId {
  // Ecliptic to equatorial J2000: a turn by the obliquity about x.
  const x = dir.x;
  const y = dir.y * Math.cos(OBL) - dir.z * Math.sin(OBL);
  const z = dir.y * Math.sin(OBL) + dir.z * Math.cos(OBL);
  const raH = ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360 / 15;
  const decDeg = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
  return A.Constellation(raH, decDeg).symbol as ConstellationId;
}

/** The constellation a direction points into, with its full name and the direction's J2000 RA (hours) and Dec (degrees). */
export function constellationInfo(dir: Vec3): { id: ConstellationId; name: string; raH: number; decDeg: number } {
  const x = dir.x;
  const y = dir.y * Math.cos(OBL) - dir.z * Math.sin(OBL);
  const z = dir.y * Math.sin(OBL) + dir.z * Math.cos(OBL);
  const raH = ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360 / 15;
  const decDeg = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
  const c = A.Constellation(raH, decDeg);
  return { id: c.symbol as ConstellationId, name: c.name, raH, decDeg };
}
