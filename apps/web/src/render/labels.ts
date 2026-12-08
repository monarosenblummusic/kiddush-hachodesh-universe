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
export function placeLabels(points: LabelPoint[], camera: PerspectiveCamera, width: number, height: number): void {
  const seen = new Set<LabelId>();
  camera.updateMatrixWorld();
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  for (const p of points.slice(0, MAX_LABELS)) {
    const el = elements.get(p.id);
    if (!el || seen.has(p.id)) continue;
    if (p.position.dot(forward) <= 0) continue;
    tmp.copy(p.position).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    const x = (tmp.x * 0.5 + 0.5) * width;
    const y = (-tmp.y * 0.5 + 0.5) * height;
    if (x < -50 || x > width + 50 || y < -50 || y > height + 50) continue;
    seen.add(p.id);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.style.opacity = String(p.alpha);
    if (p.text !== undefined && el.textContent !== p.text) el.textContent = p.text;
    el.hidden = false;
  }
  for (const [id, el] of elements) if (!seen.has(id)) el.hidden = true;
}
