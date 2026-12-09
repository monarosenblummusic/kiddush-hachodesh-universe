/**
 * The named stars of the Journeys (U3): the catalogue of data/constellations.json (HYG v4.1 at J2000.0, LOCAL
 * axes, parsecs), looked up by HYG id. Handed in once with useStarCatalogue: by the app when the file loads, by
 * the tests from the file. Pure: no fetch, no three.
 */
import { EPS0_DEG, M_V_SUN, PC_AU, PC_LY } from "@khu/sky";
import { length, vec3, type Vec3 } from "@khu/frames";
import type { Constellations } from "./constellationLines.ts";

/** The Sun's absolute magnitude (SPEC-SKY, M_V_SUN), as journeys_numbers.py uses it. */
export const M_SUN = M_V_SUN;
/** journeys_numbers.py's ORION and DIPPER, by HYG id. */
export const ORION = { Betelgeuse: "27919", Rigel: "24378", Bellatrix: "25273", Saiph: "27298", Alnitak: "26662", Alnilam: "26246", Mintaka: "25865" } as const;
export const DIPPER = { Dubhe: "53905", Merak: "53754", Phecda: "57828", Megrez: "59592", Alioth: "62757", Mizar: "65173", Alkaid: "67088" } as const;
export const SIRIUS = "32263";
export const ALPHA_CEN = "71456";

let CAT: Constellations | null = null;
let INDEX: Map<string, number> | null = null;
export function useStarCatalogue(c: Constellations): void {
  CAT = c;
  INDEX = new Map(c.ids.map((id, i) => [id, i]));
}
export const starCatalogueLoaded = () => CAT !== null;

export type NamedStar = { p: Vec3; v: Vec3; absMag: number };
const ORIGIN = vec3(0, 0, 0);
/** A star by HYG id, or "Sun": place (pc, J2000.0), motion (pc a year), absolute magnitude. */
export function namedStar(id: string): NamedStar {
  if (id === "Sun") return { p: ORIGIN, v: ORIGIN, absMag: M_SUN };
  if (!CAT || !INDEX) throw new Error("the star catalogue is not loaded");
  const i = INDEX.get(id);
  if (i === undefined || CAT.far[i]) throw new Error(`no star ${id} with a distance`);
  const q = CAT.pv;
  return { p: vec3(q[i * 6]!, q[i * 6 + 1]!, q[i * 6 + 2]!), v: vec3(q[i * 6 + 3]!, q[i * 6 + 4]!, q[i * 6 + 5]!), absMag: CAT.absMag[i]! };
}
/** Where a star stands `years` after J2000.0 (straight-line motion, SPEC-SKY 3). */
export const starAt = (s: NamedStar, years: number) => vec3(s.p.x + s.v.x * years, s.p.y + s.v.y * years, s.p.z + s.v.z * years);

const cross = (a: Vec3, b: Vec3) => vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const unit = (v: Vec3) => {
  const n = length(v);
  return vec3(v.x / n, v.y / n, v.z / n);
};
/** The celestial north pole in LOCAL (J2000 ecliptic) axes. */
const POLE = vec3(0, Math.sin((EPS0_DEG * Math.PI) / 180), Math.cos((EPS0_DEG * Math.PI) / 180));

/** The unit direction of a sideways step: at right angles to Orion's belt centre and to the pole (journeys_numbers.py journey_5). */
export function orionSideways(): Vec3 {
  const belt = [ORION.Alnitak, ORION.Alnilam, ORION.Mintaka].map((id) => namedStar(id).p);
  return unit(cross(unit(belt.reduce((a, b) => vec3(a.x + b.x, a.y + b.y, a.z + b.z))), POLE));
}

/** The point of a space cue, pc in LOCAL: `ly` light-years and `au` AU from the Sun, toward a star or across Orion. */
export function spacePointPc(toward: string, ly: number, au: number, years = 0): Vec3 {
  const dir = toward === "orion-side" ? orionSideways() : unit(starAt(namedStar(toward), years));
  const pc = ly / PC_LY + au / PC_AU;
  return vec3(dir.x * pc, dir.y * pc, dir.z * pc);
}
