/**
 * The figures Journey 5 draws (JOURNEYS 6, Journey 5; Fable's U3 audit, B2): Orion's seven stars and the Big
 * Dipper's seven, joined as the eye joins them, seen from any point at any date. Pure: no three.
 */
import { DIPPER, ORION, namedStar, starAt } from "./starCatalogue.ts";

export type FigureName = "orion" | "dipper";

const O = ORION;
const D = DIPPER;
/** The lines, by HYG id: Orion's shoulders, body, belt and knees; the Dipper's bowl and handle. */
export const FIGURES: Readonly<Record<FigureName, readonly (readonly [string, string])[]>> = {
  orion: [
    [O.Betelgeuse, O.Bellatrix],
    [O.Betelgeuse, O.Alnitak],
    [O.Bellatrix, O.Mintaka],
    [O.Mintaka, O.Alnilam],
    [O.Alnilam, O.Alnitak],
    [O.Alnitak, O.Saiph],
    [O.Mintaka, O.Rigel],
    [O.Saiph, O.Rigel],
  ],
  dipper: [
    [D.Dubhe, D.Merak],
    [D.Merak, D.Phecda],
    [D.Phecda, D.Megrez],
    [D.Megrez, D.Dubhe],
    [D.Megrez, D.Alioth],
    [D.Alioth, D.Mizar],
    [D.Mizar, D.Alkaid],
  ],
};
const STARS: Record<FigureName, readonly string[]> = { orion: Object.values(ORION), dipper: Object.values(DIPPER) };

/** Unit direction from `eyePc` (LOCAL) to a star at `jd`. */
function dirOf(id: string, eyePc: readonly [number, number, number], jd: number): [number, number, number] {
  const p = starAt(namedStar(id), (jd - 2451545) / 365.25);
  const x = p.x - eyePc[0], y = p.y - eyePc[1], z = p.z - eyePc[2];
  const r = Math.hypot(x, y, z) || 1;
  return [x / r, y / r, z / r];
}

/** The figure's stars as unit directions (LOCAL axes), three numbers each, in ORION's or DIPPER's order. */
export function figureStarDirs(name: FigureName, eyePc: readonly [number, number, number], jd: number): Float64Array {
  const out = new Float64Array(STARS[name].length * 3);
  STARS[name].forEach((id, i) => out.set(dirOf(id, eyePc, jd), i * 3));
  return out;
}

/** The figure's lines as segments: two unit directions (LOCAL axes) per line, flat, as constellationSegments gives. */
export function figureSegments(name: FigureName, eyePc: readonly [number, number, number], jd: number): Float32Array {
  const out = new Float32Array(FIGURES[name].length * 6);
  FIGURES[name].forEach(([a, b], k) => {
    out.set(dirOf(a, eyePc, jd), k * 6);
    out.set(dirOf(b, eyePc, jd), k * 6 + 3);
  });
  return out;
}

/** The unit direction of the middle of a figure's stars, seen from `eyePc` at `jd`. */
function middle(name: FigureName, eyePc: readonly [number, number, number], jd: number): [number, number, number] {
  const d = figureStarDirs(name, eyePc, jd);
  const m = [0, 0, 0];
  for (let i = 0; i < d.length; i += 3) for (let k = 0; k < 3; k++) m[k]! += d[i + k]!;
  const r = Math.hypot(m[0]!, m[1]!, m[2]!) || 1;
  return [m[0]! / r, m[1]! / r, m[2]! / r];
}

/**
 * The home figure as a ghost: its lines from the Sun at `homeJd`, turned by the shortest turn that takes their middle
 * onto the middle of the figure seen from `eyePc` at `jd`. Laid over the figure, it shows how the shape has changed.
 */
export function ghostSegments(name: FigureName, eyePc: readonly [number, number, number], jd: number, homeJd: number): Float32Array {
  const seg = figureSegments(name, [0, 0, 0], homeJd);
  const a = middle(name, [0, 0, 0], homeJd);
  const b = middle(name, eyePc, jd);
  // Rodrigues: axis a × b, angle between a and b.
  const k = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const s = Math.hypot(k[0]!, k[1]!, k[2]!);
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (s < 1e-12) return seg;
  const u = k.map((x) => x / s);
  for (let i = 0; i < seg.length; i += 3) {
    const v = [seg[i]!, seg[i + 1]!, seg[i + 2]!];
    const ud = u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
    const x = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    for (let j = 0; j < 3; j++) seg[i + j] = v[j]! * c + x[j]! * s + u[j]! * ud * (1 - c);
  }
  return seg;
}
