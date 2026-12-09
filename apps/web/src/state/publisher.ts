/**
 * The one publisher from the frame loop to the interface stores (ARCHITECTURE 3, 6.2 steps 9–10; flag M4).
 * One rule: at most once every 100 ms, only when something changed, and once more when motion stops.
 */
import { useUi, type HudView, type WorldView } from "./stores.ts";
import { dataQuality } from "../world/clock.ts";
import { drawn, observerWorld, tree, world } from "../world/world.ts";
import type { Position } from "@khu/frames";
import { honestyItems, honestyTag, threadHome, whereAmI } from "../world/hud.ts";
import { shown } from "../world/pick.ts";
import { linkFields, observerAnchorId, viewDistance } from "../world/observer.ts";
import { deepYears } from "../world/deepTime.ts";

export const PUBLISH_INTERVAL_MS = 100;

const KEYS = ["jd", "rate", "playing", "focus", "distanceMeters", "quality", "enlargement", "moonGround"] as const satisfies readonly (keyof WorldView)[];
/** JSON that can hold a star's id: a Gaia source id is a bigint, which JSON.stringify refuses (U3 re-audit B3). */
const text = (v: unknown) => JSON.stringify(v ?? null, (_k, x: unknown) => (typeof x === "bigint" ? `${x}n` : x));
export const sameView = (a: WorldView, b: WorldView) =>
  KEYS.every((k) => Object.is(a[k], b[k])) && text(a.link) === text(b.link) && text(a.hud) === text(b.hud);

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

/** What the interface is told about the world now. */
export function worldViewAt(nowMs: number, enlargement: number): WorldView {
  return {
    jd: world.clock.jd,
    rate: world.clock.rate,
    playing: world.clock.playing,
    // A free point is no body: nothing in the "Fly to" bar is pressed (audit S3).
    focus: observerAnchorId(world.observer) ?? null,
    distanceMeters: viewDistance(world.observer, nowMs),
    quality: dataQuality(world.clock.jd),
    enlargement,
    moonGround: shown.current?.moonGround ?? 1,
    // Deep time rides in the link while it is not zero (ARCHITECTURE 6.5, `dy`).
    link: deepYears() !== 0 ? { ...linkFields(world.observer, linkFrame), dy: deepYears() } : linkFields(world.observer, linkFrame),
    deepYears: deepYears(),
    ...(shown.current ? { hud: hudView(nowMs) } : {}),
  };
}

/**
 * A point beside a star lives in that star's run-time SYS frame, which a link cannot name (it exists once the tiles
 * have come). The link writes it in LOCAL, at full precision, so it reopens beside the star (U3-A4, A8).
 */
function linkFrame(p: Position): Position {
  return p.frame.startsWith("SYS:") && tree.has(p.frame) ? tree.toFrame(p, "LOCAL", world.clock.jd) : p;
}

/** The HUD from the frame just drawn: the eye it was drawn from, and what was on screen (ARCHITECTURE 6.6). */
function hudView(nowMs: number): HudView {
  const s = shown.current!;
  const jd = world.clock.jd;
  return {
    where: whereAmI(world.observer, observerWorld, jd, nowMs),
    // The thread is hidden in the Calculator (JOURNEYS 2.7).
    home: useUi.getState().mode === "calculator" ? null : threadHome(s.eye, jd, drawn.seenFrom ? "seen" : "now"),
    tag: honestyTag(honestyItems(s, dataQuality(jd))),
    speedC: world.observer.controller.kind === "fly" ? (s.speedC ?? 0) : null,
  };
}
