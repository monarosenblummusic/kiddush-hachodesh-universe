/**
 * Text labels are DOM elements placed over the canvas (ARCHITECTURE 10), so
 * Hebrew renders correctly. The render loop moves them, at most 30 times a
 * second and at most 40 of them (6.2).
 */
import { Vector3, type PerspectiveCamera } from "three";

export type LabelId = string;
/** `text`: replaces the label's words this frame (an echo's changing gap, JOURNEYS 4.4). */
export type LabelPoint = { id: LabelId; position: Vector3; alpha: number; text?: string };

export const MAX_LABELS = 40;
const elements = new Map<LabelId, HTMLElement>();

export function registerLabel(id: LabelId, el: HTMLElement | null): void {
  if (el) elements.set(id, el);
  else elements.delete(id);
}

const tmp = new Vector3();

/** Place labels for points given in a layer's camera-relative coordinates. */
/** Within this many pixels of the Sun's label, a Solar System body's label is not drawn: from far off they pile up. */
export const CROWD_PX = 8;

/** Whether a label at (x, y) sits on the Sun's (Fable's U3 audit, S1). The Sun's own label always shows. */
export function crowdedBySun(id: LabelId, x: number, y: number, sun: { x: number; y: number } | null): boolean {
  return sun !== null && id !== "Sun" && Math.hypot(x - sun.x, y - sun.y) < CROWD_PX;
}

/**
 * `crowdSun`: out among the stars (Sky.tsx: beyond the planets), a body's label that sits on the Sun's is not drawn.
 * Near home it is never applied, so an eclipse keeps the Moon's name beside the Sun's.
 */
export function placeLabels(points: LabelPoint[], camera: PerspectiveCamera, width: number, height: number, crowdSun = false): void {
  const seen = new Set<LabelId>();
  camera.updateMatrixWorld();
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const screen = (p: LabelPoint) => {
    if (p.position.dot(forward) <= 0) return null;
    tmp.copy(p.position).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    return { x: (tmp.x * 0.5 + 0.5) * width, y: (-tmp.y * 0.5 + 0.5) * height };
  };
  const sunPoint = points.find((p) => p.id === "Sun");
  const sun = crowdSun && sunPoint ? screen(sunPoint) : null;
  for (const p of points.slice(0, MAX_LABELS)) {
    const el = elements.get(p.id);
    if (!el || seen.has(p.id)) continue;
    const at = screen(p);
    if (!at) continue;
    const { x, y } = at;
    if (x < -50 || x > width + 50 || y < -50 || y > height + 50) continue;
    if (crowdedBySun(p.id, x, y, sun)) continue;
    seen.add(p.id);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.style.opacity = String(p.alpha);
    if (p.text !== undefined && el.textContent !== p.text) el.textContent = p.text;
    el.hidden = false;
  }
  for (const [id, el] of elements) if (!seen.has(id)) el.hidden = true;
}

/** The Thread's end on the screen (JOURNEYS 3.3): a ring on home, or an arrow on the edge. One element. */
let threadEl: HTMLElement | null = null;
export function registerThreadMarker(el: HTMLElement | null): void {
  threadEl = el;
}
export function placeThreadMarker(m: { inView: boolean; x: number; y: number; angleRad: number } | null): void {
  if (!threadEl) return;
  if (!m) {
    threadEl.hidden = true;
    return;
  }
  threadEl.hidden = false;
  threadEl.dataset.kind = m.inView ? "ring" : "arrow";
  const turn = m.inView ? "" : ` rotate(${m.angleRad.toFixed(3)}rad)`;
  threadEl.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) translate(-50%, -50%)${turn}`;
}
