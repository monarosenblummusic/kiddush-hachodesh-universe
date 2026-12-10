/** Drag to look around, wheel or pinch to zoom, arrow keys and +/− too (ARCHITECTURE 4.4). */
import { observerWorld, world } from "../world/world.ts";
import { stepObserver, type Input } from "../world/observer.ts";
import { held, isFlyKey } from "../world/flyInput.ts";

/** Input goes to the Observer's controller (ARCHITECTURE 4.4). */
function toObserver(input: Input): void {
  world.observer = stepObserver(world.observer, input, observerWorld, world.clock.jd);
  world.invalidate();
}

export function rotate(dx: number, dy: number): void {
  toObserver({ kind: "drag", dx, dy });
}

export function zoomBy(steps: number): void {
  toObserver({ kind: "zoom", steps });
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
  // Fly's keys are held, not pressed, and work wherever the focus is except in a field: the loop reads them.
  const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement;
  const flyDown = (e: KeyboardEvent) => {
    if (world.observer.controller.kind !== "fly" || !isFlyKey(e.key) || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    held.add(e.key.toLowerCase());
    world.invalidate();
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
  const keyUp = (e: KeyboardEvent) => {
    if (isFlyKey(e.key)) held.delete(e.key.toLowerCase());
  };
  const blur = () => held.clear();
  el.addEventListener("keydown", key);
  window.addEventListener("keydown", flyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", blur);
  el.style.touchAction = "none";
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("wheel", wheel);
    el.removeEventListener("keydown", key);
    window.removeEventListener("keydown", flyDown);
    window.removeEventListener("keyup", keyUp);
    window.removeEventListener("blur", blur);
  };
}
