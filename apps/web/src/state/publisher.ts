/**
 * The one publisher from the frame loop to the interface stores (ARCHITECTURE 3, 6.2 steps 9–10; flag M4).
 * One rule: at most once every 100 ms, only when something changed, and once more when motion stops.
 */
import { useUi, type HudView, type WorldView } from "./stores.ts";
import { dataQuality } from "../world/clock.ts";
import { observerWorld, world } from "../world/world.ts";
import { honestyItems, honestyTag, threadHome, whereAmI, whereFrom } from "../world/hud.ts";
import { shown } from "../world/pick.ts";
import { linkFields, observerAnchorId, viewDistance } from "../world/observer.ts";
import type { FocusId } from "../url.ts";

export const PUBLISH_INTERVAL_MS = 100;

const KEYS = ["jd", "rate", "playing", "focus", "distanceMeters", "quality", "enlargement"] as const satisfies readonly (keyof WorldView)[];
export const sameView = (a: WorldView, b: WorldView) =>
  KEYS.every((k) => Object.is(a[k], b[k])) &&
  JSON.stringify(a.link ?? null) === JSON.stringify(b.link ?? null) &&
  JSON.stringify(a.hud ?? null) === JSON.stringify(b.hud ?? null);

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
    // A free point is no body: nothing in the "Fly to" bar is pressed (audit S3).
    focus: useObserver ? ((observerAnchorId(world.observer) ?? null) as FocusId | null) : rig.flight ? rig.flight.to : rig.focus,
    distanceMeters: useObserver ? viewDistance(world.observer, nowMs) : rig.distanceMeters,
    quality: dataQuality(world.clock.jd),
    enlargement,
    link: useObserver ? linkFields(world.observer) : null,
    ...(shown.current ? { hud: hudView(nowMs, useObserver) } : {}),
  };
}

/** The HUD from the frame just drawn: the eye it was drawn from, and what was on screen (ARCHITECTURE 6.6). */
function hudView(nowMs: number, useObserver: boolean): HudView {
  const s = shown.current!;
  const jd = world.clock.jd;
  const rig = world.rig;
  return {
    where: useObserver ? whereAmI(world.observer, observerWorld, jd, nowMs) : whereFrom(rig.flight ? null : rig.focus, s.eye, jd),
    // The thread is hidden in the Calculator (JOURNEYS 2.7).
    home: useUi.getState().mode === "calculator" ? null : threadHome(s.eye, jd),
    tag: honestyTag(honestyItems(s, dataQuality(jd))),
  };
}
