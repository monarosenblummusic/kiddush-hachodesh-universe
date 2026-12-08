/**
 * Saturn's rings (ARCHITECTURE 5.7): flat annuli in Saturn's equator plane. Radii from the NASA NSSDC Saturnian
 * rings fact sheet (read 8 December 2026). How much light each ring lets through needs a sourced profile; until then
 * the opacities below are drawing choices, and the rings are tagged Illustration.
 */
import { vec3, type Vec3 } from "@khu/frames";
import { SATURN_POLE_RADEC, equToEcl, radecToUnit } from "@khu/sky";

export type Ring = { name: "C" | "B" | "A"; innerKm: number; outerKm: number; opacity: number; colour: string };
export const SATURN_RINGS: readonly Ring[] = [
  { name: "C", innerKm: 74_658, outerKm: 92_000, opacity: 0.25, colour: "#8f8578" },
  { name: "B", innerKm: 92_000, outerKm: 117_580, opacity: 0.85, colour: "#d9c9a8" },
  // The Cassini Division, 117,580–122,170 km, is left open.
  { name: "A", innerKm: 122_170, outerKm: 136_775, opacity: 0.6, colour: "#c4b597" },
];
export const SATURN_RINGS_SOURCE = "NASA NSSDC Saturnian Rings Fact Sheet (ring radii), read 8 December 2026";

/** The rings' plane normal: Saturn's north pole (IAU, SPEC-SKY 5.2), on the J2000 ecliptic. */
export function saturnRingNormal(): Vec3 {
  const [x, y, z] = equToEcl(radecToUnit(SATURN_POLE_RADEC[0], SATURN_POLE_RADEC[1]));
  return vec3(x, y, z);
}

/** The outermost ring edge in Saturn radii: a depth item for Saturn must reach this far. */
export const RING_REACH = (r: number) => SATURN_RINGS[SATURN_RINGS.length - 1]!.outerKm / r;
