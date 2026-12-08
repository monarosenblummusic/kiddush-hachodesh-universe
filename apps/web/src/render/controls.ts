/** Drag to look around, wheel or pinch to zoom, arrow keys and +/− too (ARCHITECTURE 4.4). */
import { zoom } from "../world/camera.ts";
import { minDistance, observerWorld, world } from "../world/world.ts";
import { stepObserver, type Input } from "../world/observer.ts";
import { useSettings } from "../state/stores.ts";

/** With the switch on "observer", input goes to the Observer's controller (ARCHITECTURE 4.4, 12.3 rule 3). */
function toObserver(input: Input): boolean {
  if (useSettings.getState().observer !== "observer") return false;
  world.observer = stepObserver(world.observer, input, observerWorld);
  world.invalidate();
  return true;
}

const MAX_EL = (89 * Math.PI) / 180;

export function rotate(dx: number, dy: number): void {
  if (toObserver({ kind: "drag", dx, dy })) return;
  const r = world.rig;
  r.azimuth -= dx * 0.005;
  r.elevation = Math.max(-MAX_EL, Math.min(MAX_EL, r.elevation + dy * 0.005));
  world.invalidate();
}

export function zoomBy(steps: number): void {
  if (toObserver({ kind: "zoom", steps })) return;
  const r = world.rig;
  if (r.flight) return;
  r.distanceMeters = zoom(r.distanceMeters, steps, minDistance(r.focus));
  world.invalidate();
}

/** A press that moved less than this and was let go within TAP_MS is a tap, not a drag. */
const TAP_PX = 8;
const TAP_MS = 600;

/** `onTap` gets the point in CSS pixels from the element's top-left, and whether a finger made it. */
export function attachControls(el: HTMLElement, onTap?: (x: number, y: number, finger: boolean) => void): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  // The press that may become a tap: where and when it began, and whether a second pointer joined it.
  let press: { id: number; x: number; y: number; t: number; spoilt: boolean } | null = null;

  const down = (e: PointerEvent) => {
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), spoilt: false };
    else if (press) press.spoilt = true;
  };
  const move = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, cur);
    if (pointers.size === 1) {
      rotate(cur.x - prev.x, cur.y - prev.y);
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoomBy(Math.log(pinch / d) / Math.log(1.15));
      pinch = d;
    }
  };
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (press && press.id === e.pointerId) {
      const p = press;
      press = null;
      const still = Math.hypot(e.clientX - p.x, e.clientY - p.y) < TAP_PX && performance.now() - p.t < TAP_MS;
      if (onTap && e.type === "pointerup" && still && !p.spoilt) {
        const r = el.getBoundingClientRect();
        onTap(e.clientX - r.left, e.clientY - r.top, e.pointerType !== "mouse");
      }
    }
    if (pointers.size < 2) pinch = 0;
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    zoomBy(Math.sign(e.deltaY) * Math.min(4, Math.abs(e.deltaY) / 50));
  };
  const key = (e: KeyboardEvent) => {
    const map: Record<string, () => void> = {
      ArrowLeft: () => rotate(-20, 0),
      ArrowRight: () => rotate(20, 0),
      ArrowUp: () => rotate(0, -20),
      ArrowDown: () => rotate(0, 20),
      "+": () => zoomBy(-1),
      "=": () => zoomBy(-1),
      "-": () => zoomBy(1),
    };
    const f = map[e.key];
    if (f) {
      e.preventDefault();
      f();
    }
  };

  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", wheel, { passive: false });
  el.addEventListener("keydown", key);
  el.style.touchAction = "none";
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("wheel", wheel);
    el.removeEventListener("keydown", key);
  };
}
