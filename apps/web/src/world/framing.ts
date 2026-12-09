/**
 * Framing beside a lesson panel (Fable's U3 re-audit, R2). On an upright phone the lesson panel lies across the top
 * of the view, so what a step faces would sit behind it. The drawn view is then widened, so the band of sky left
 * clear shows most of what the step's field of view would, and tilted, so what the step faces sits in the middle of
 * that band. A drawing decision: the observer keeps its own aim and field of view, and a tap is read through the
 * drawn view, so what is tapped is what is seen.
 */
import { add, cross, dot, normalize, scale, type Vec3 } from "@khu/frames";

/** The share of the step's field of view (by tangent) the clear band must hold. */
export const CLEAR_SHARE = 0.75;
/** The widest view drawn for it, in degrees. */
export const MAX_FRAMED_FOV_DEG = 100;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/**
 * `clearTop` and `clearBottom` are the edges of the clear band in pixels from the top of a view `height` tall. With
 * no band to fit (null), or a band that is most of the view, the view is returned as it is.
 */
export function framed(look: Vec3, up: Vec3, fovDeg: number, height: number, clear: { top: number; bottom: number } | null): { look: Vec3; up: Vec3; fovDeg: number } {
  if (!clear || height <= 0) return { look, up, fovDeg };
  const band = Math.max(1, clear.bottom - clear.top);
  if (band >= 0.8 * height) return { look, up, fovDeg };
  // Widen: the band's half-height, by tangent, is CLEAR_SHARE of the step's.
  const tanWant = Math.tan(rad(fovDeg) / 2) * CLEAR_SHARE * (height / band);
  const fov = Math.min(MAX_FRAMED_FOV_DEG, Math.max(fovDeg, 2 * deg(Math.atan(tanWant))));
  const tanH = Math.tan(rad(fov) / 2);
  // Tilt: the band's middle, in the view's own units (+1 at the top edge), is where the faced point must appear.
  const yc = 1 - (2 * (clear.top + clear.bottom)) / 2 / height;
  const theta = Math.atan(-yc * tanH); // the camera turns this far up (negative: down) about its right-hand axis
  const f = normalize(look);
  const right = normalize(cross(f, up));
  const u = normalize(cross(right, f));
  const f2 = normalize(add(scale(f, Math.cos(theta)), scale(u, Math.sin(theta))));
  const u2 = normalize(add(scale(u, Math.cos(theta)), scale(f, -Math.sin(theta))));
  // Keep "up" as the caller gave it where the tilt allows (the same plane), so ecliptic north stays up.
  return { look: f2, up: dot(u2, up) >= 0 ? u2 : scale(u2, -1), fovDeg: fov };
}

/** Where a direction `d` appears, in the view's own units: [-1, 1] across each edge (null behind the eye). */
export function viewPlace(look: Vec3, up: Vec3, fovDeg: number, aspect: number, d: Vec3): [number, number] | null {
  const f = normalize(look);
  const right = normalize(cross(f, up));
  const u = normalize(cross(right, f));
  const z = dot(d, f);
  if (z <= 0) return null;
  const t = Math.tan(rad(fovDeg) / 2);
  return [dot(d, right) / z / (t * aspect), dot(d, u) / z / t];
}
