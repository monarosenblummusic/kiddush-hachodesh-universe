/** V1b: what of a disc is in view, and what of it is sunlit and in view, for the highlight floor (render/exposure.ts). */
import type { Vec3 } from "@khu/frames";

/**
 * V1b: how much of a disc is in view, 0..1, easing in over a degree beyond the view's corners (as render/eye.ts does).
 * `dir` and `look` in the same (ecliptic) axes; `angR` the disc's angular radius.
 */
export function discInView(dir: Vec3, angR: number, look: Vec3, fovDeg: number, aspect: number): number {
  const n = Math.hypot(dir.x, dir.y, dir.z);
  if (!(n > 0)) return 0;
  // `look` need not be a unit vector (Sky.tsx's is the eye-to-target vector, in km or AU): unnormalised, every disc
  // read as dead ahead and so in view, and a world behind the eye set the floor (found in the V1B-AUDIT fix pass).
  const l = Math.hypot(look.x, look.y, look.z);
  if (!(l > 0)) return 0;
  const c = (dir.x * look.x + dir.y * look.y + dir.z * look.z) / (n * l);
  const theta = Math.acos(Math.max(-1, Math.min(1, c)));
  const half = Math.atan(Math.tan(((fovDeg / 2) * Math.PI) / 180) * Math.hypot(1, aspect));
  const edge = Math.PI / 180;
  return Math.min(1, Math.max(0, (half + angR + edge - theta) / edge));
}
/**
 * V1B-AUDIT S3a: the share of a disc's pixels that are sunlit and in view, sampled on a grid over the visible face.
 * `rel` the disc's centre from the eye, `sunDir` the unit direction from it to the Sun, both in the axes of `look`.
 * A 32 × 32 grid, so the share steps finely (RS2); points beyond the horizon seen from close up are skipped.
 * Discs under 6 px are left to the floor's pixel rule (undefined).
 */
const LIT_GRID = 32;
/** The view's axes (unit, in the axes of the discs): forward, right and up, for a point's place on the screen. */
export type ViewBasis = { fwd: Vec3; right: Vec3; up: Vec3 };

/** Whether a point lies inside the view's rectangle (the cone through its corners reaches beyond it, V1B-AUDIT N1). */
export function pointInRect(p: Vec3, b: ViewBasis, fovDeg: number, aspect: number): boolean {
  const z = p.x * b.fwd.x + p.y * b.fwd.y + p.z * b.fwd.z;
  if (!(z > 0)) return false;
  const tv = Math.tan(((fovDeg / 2) * Math.PI) / 180);
  const x = (p.x * b.right.x + p.y * b.right.y + p.z * b.right.z) / z;
  const y = (p.x * b.up.x + p.y * b.up.y + p.z * b.up.z) / z;
  return Math.abs(x) <= tv * aspect && Math.abs(y) <= tv;
}

/**
 * V2-DESIGN D9 (V1B-AUDIT N1, RN1): how much of a disc is inside the view's rectangle, 0..1. On each screen axis
 * w = clamp((half + angR − |θ|) ÷ (2·angR + 1°)), θ the centre's angle from the forward axis along that axis; the
 * result wx × wy, and 0 for a disc wholly behind the eye. The cone in discInView reaches beyond the rectangle's sides.
 */
export function discInRect(rel: Vec3, angR: number, b: ViewBasis, fovDeg: number, aspect: number): number {
  const n = Math.hypot(rel.x, rel.y, rel.z);
  if (!(n > 0)) return 0;
  const z = (rel.x * b.fwd.x + rel.y * b.fwd.y + rel.z * b.fwd.z) / n;
  if (z <= -Math.sin(Math.min(angR, Math.PI / 2))) return 0;
  const x = (rel.x * b.right.x + rel.y * b.right.y + rel.z * b.right.z) / n;
  const y = (rel.x * b.up.x + rel.y * b.up.y + rel.z * b.up.z) / n;
  const tv = Math.tan(((fovDeg / 2) * Math.PI) / 180);
  const halfY = Math.atan(tv);
  const halfX = Math.atan(tv * aspect);
  const edge = Math.PI / 180;
  const axis = (half: number, theta: number) => Math.min(1, Math.max(0, (half + angR - Math.abs(theta)) / (2 * angR + edge)));
  return axis(halfX, Math.atan2(x, z)) * axis(halfY, Math.atan2(y, z));
}

export function litInView(rel: Vec3, angR: number, sizePx: number, sunDir: Vec3, look: Vec3, fovDeg: number, aspect: number, basis?: ViewBasis): number | undefined {
  if (!(sizePx >= 6)) return undefined;
  const d = Math.hypot(rel.x, rel.y, rel.z);
  if (!(d > 0)) return undefined;
  const w = { x: -rel.x / d, y: -rel.y / d, z: -rel.z / d };
  const a = Math.abs(w.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const u0 = { x: w.y * a.z - w.z * a.y, y: w.z * a.x - w.x * a.z, z: w.x * a.y - w.y * a.x };
  const un = Math.hypot(u0.x, u0.y, u0.z);
  const u = { x: u0.x / un, y: u0.y / un, z: u0.z / un };
  const v = { x: w.y * u.z - w.z * u.y, y: w.z * u.x - w.x * u.z, z: w.x * u.y - w.y * u.x };
  const R = d * Math.sin(angR);
  let all = 0;
  let hit = 0;
  for (let i = 0; i < LIT_GRID; i++) {
    for (let j = 0; j < LIT_GRID; j++) {
      const x = ((i + 0.5) / LIT_GRID) * 2 - 1;
      const y = ((j + 0.5) / LIT_GRID) * 2 - 1;
      const r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      const n = { x: x * u.x + y * v.x + z * w.x, y: x * u.y + y * v.y + z * w.y, z: x * u.z + y * v.z + z * w.z };
      const p = { x: rel.x + R * n.x, y: rel.y + R * n.y, z: rel.z + R * n.z };
      // Close up the eye sees less than a hemisphere: ground beyond the horizon is not on screen (re-check RS2).
      if (n.x * p.x + n.y * p.y + n.z * p.z >= 0) continue;
      all++;
      if (n.x * sunDir.x + n.y * sunDir.y + n.z * sunDir.z <= 0) continue;
      if (basis ? pointInRect(p, basis, fovDeg, aspect) : discInView(p, 0, look, fovDeg, aspect) >= 0.5) hit++;
    }
  }
  return all ? hit / all : 0;
}

