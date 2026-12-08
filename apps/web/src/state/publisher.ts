/**
 * The one publisher from the frame loop to the interface stores (ARCHITECTURE 3, 6.2 steps 9–10; flag M4).
 * One rule: at most once every 100 ms, only when something changed, and once more when motion stops.
 */
import type { WorldView } from "./stores.ts";
import { dataQuality } from "../world/clock.ts";
import { world } from "../world/world.ts";
import { linkFields, observerAnchorId, viewDistance } from "../world/observer.ts";
import type { FocusId } from "../url.ts";

export const PUBLISH_INTERVAL_MS = 100;

const KEYS = ["jd", "rate", "playing", "focus", "distanceMeters", "quality", "enlargement"] as const satisfies readonly (keyof WorldView)[];
export const sameView = (a: WorldView, b: WorldView) => KEYS.every((k) => Object.is(a[k], b[k])) && JSON.stringify(a.link ?? null) === JSON.stringify(b.link ?? null);

export class Publisher {
  private last: WorldView;
  private lastMs = -Infinity;
  /** A change is waiting for its slot; the frame loop should ask for another frame. */
  pending = false;

  constructor(
    private readonly write: (v: WorldView) => void,
    initial: WorldView,
  ) {
    this.last = initial;
  }

  /** Called once per frame. Returns true when it wrote. */
  frame(nowMs: number, v: WorldView, moving: boolean): boolean {
    if (sameView(v, this.last)) {
      this.pending = false;
      return false;
    }
    if (moving && nowMs - this.lastMs < PUBLISH_INTERVAL_MS) {
      this.pending = true;
      return false;
    }
    this.write(v);
    this.last = v;
    this.lastMs = nowMs;
    this.pending = false;
    return true;
  }
}

/** What the interface is told about the world now, from the old rig or the Observer. */
export function worldViewAt(nowMs: number, useObserver: boolean, enlargement: number): WorldView {
  const rig = world.rig;
  return {
    jd: world.clock.jd,
    rate: world.clock.rate,
    playing: world.clock.playing,
    focus: useObserver ? ((observerAnchorId(world.observer) ?? "Earth") as FocusId) : rig.flight ? rig.flight.to : rig.focus,
    distanceMeters: useObserver ? viewDistance(world.observer, nowMs) : rig.distanceMeters,
    quality: dataQuality(world.clock.jd),
    enlargement,
    link: useObserver ? linkFields(world.observer) : null,
  };
}
