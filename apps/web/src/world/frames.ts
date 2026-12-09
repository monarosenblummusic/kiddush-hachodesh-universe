/**
 * The frame manager (ARCHITECTURE 4.7): it attaches a run-time frame when an anchor, a pick, a lesson or a
 * Journey asks for one, gives back a hold, and detaches a frame nobody has held for 10 seconds.
 * At most 64 run-time frames exist at once. `SITE` frames stand on the Earth (U1) and on every other world with a
 * rotation model (U2), where the site hangs from the body's own `BODY` frame, attached with it if need be.
 */
import type { FrameId, FrameTree } from "@khu/frames";
import { BODY_TABLE, JERUSALEM, bodyFrameId, frameFor, groundKind, isBodyId, observerPosition, siteFrame, sunriseLongitude, topoRotation, type BodyId } from "@khu/ephemeris";
import type { Anchor, Observer } from "./observer.ts";
import { starFrameId, starPositionPc, type NearStar } from "./nearStars.ts";
import { AU_M } from "@khu/frames";

export const UNHELD_TTL_MS = 10_000;
export const MAX_RUNTIME_FRAMES = 64;

const fmt = (deg: number) => String(Number(deg.toFixed(4)));

/** How a site moves on its world: not at all, or along the sunrise line (JOURNEYS 4.1). */
export type SiteFollow = "sunrise";

/** A stable id for a place to stand. Jerusalem is TOPO, the spine's own site frame. */
export function siteFrameId(body: string, latDeg: number, lonDeg: number, follow?: SiteFollow): FrameId {
  if (follow === "sunrise") return `SITE:${body}:${fmt(latDeg)},sunrise`;
  if (body === "Earth" && latDeg === JERUSALEM.lat && lonDeg === JERUSALEM.lon) return "TOPO";
  return `SITE:${body}:${fmt(latDeg)},${fmt(lonDeg)}`;
}

/** The run-time-relevant frames an anchor lives in (a body's frame is in the spine, so it needs none). */
function anchorFrames(a: Anchor): FrameId[] {
  if (a.kind === "site") return [siteFrameId(a.body, a.latDeg, a.lonDeg, a.follow)];
  if (a.kind === "point") return [a.position.frame];
  return [];
}

/**
 * Every frame an observer uses: its anchor's, and during a flight the start pose's frame and the target's
 * (ARCHITECTURE 4.7: "the observer holds its anchor's frame"). No duplicates, in a stable order.
 */
export function observerFrames(o: Observer): FrameId[] {
  const out: FrameId[] = [...anchorFrames(o.anchor)];
  const c = o.controller;
  if (c.kind === "flight") out.push(c.from.position.frame, ...observerFrames(c.to));
  return [...new Set(out)];
}

export class FrameManager {
  private readonly lastWanted = new Map<FrameId, number>();
  private readonly held = new Map<string, Map<FrameId, () => void>>();
  constructor(readonly tree: FrameTree) {}

  /** Make sure the site's frame exists. Does not hold it. */
  ensureSite(body: string, latDeg: number, lonDeg: number, nowMs: number, follow?: SiteFollow): FrameId {
    const id = siteFrameId(body, latDeg, lonDeg, follow);
    if (!this.tree.has(id)) {
      if (body === "Earth") {
        this.makeRoom(nowMs);
        // Built the way TOPO is built (ARCHITECTURE 4.6). The Earth keeps its present surface model; a tapped place has no known height.
        const fixed = { lat: latDeg, lon: lonDeg, elevationM: 0 };
        const site = follow === "sunrise" ? (jd: number) => ({ ...fixed, lon: sunriseLongitude("Earth", latDeg, jd) }) : () => fixed;
        this.tree.attach({
          id,
          parent: "EARTH",
          unitMeters: 1,
          originInParent: (jd) => observerPosition(jd, site(jd)),
          rotationToParent: (jd) => topoRotation(jd, site(jd)),
        });
      } else {
        if (!isBodyId(body) || groundKind(body) === null) throw new Error(`nothing to stand on at ${body}`);
        // The body's own frame first (the moons' hosts are attached for good by the world; others on demand).
        this.ensureBodyFrame(body, nowMs);
        this.makeRoom(nowMs);
        this.tree.attach(siteFrame(id, body, latDeg, follow === "sunrise" ? (jd) => sunriseLongitude(body, latDeg, jd) : lonDeg));
      }
    }
    if (id !== "TOPO") this.lastWanted.set(id, nowMs);
    return id;
  }

  /** Make sure a body's `BODY` frame exists, and its planet's before it. The sweep takes it once nothing hangs from it. */
  private ensureBodyFrame(body: BodyId, nowMs: number): void {
    if (body === "Earth") return;
    const id = bodyFrameId(body);
    if (!this.tree.has(id)) {
      const parent = BODY_TABLE[body].parent;
      if (parent !== null) this.ensureBodyFrame(parent, nowMs);
      this.makeRoom(nowMs);
      this.tree.attach(frameFor(body));
    }
    if (this.tree.runtimeFrames().includes(id)) this.lastWanted.set(id, Math.max(this.lastWanted.get(id) ?? -Infinity, nowMs));
  }

  /** Make sure a star's `SYS` frame exists (U3): a child of LOCAL, in AU, its origin the star moving on its line. */
  ensureStar(s: Pick<NearStar, "source" | "id" | "pos" | "vel">, nowMs: number): FrameId {
    const id = starFrameId(s);
    if (!this.tree.has(id)) {
      this.makeRoom(nowMs);
      const star = { pos: s.pos, vel: s.vel };
      this.tree.attach({
        id,
        parent: "LOCAL",
        unitMeters: AU_M,
        originInParent: (jd) => {
          const p = starPositionPc(star, jd);
          return { x: p[0], y: p[1], z: p[2] };
        },
        rotationToParent: () => ({ w: 1, x: 0, y: 0, z: 0 }),
      });
    }
    this.lastWanted.set(id, nowMs);
    return id;
  }

  /** Make sure the site's frame exists, and hold it. */
  site(body: string, latDeg: number, lonDeg: number, nowMs: number, follow?: SiteFollow): { id: FrameId; release: () => void } {
    const id = this.ensureSite(body, latDeg, lonDeg, nowMs, follow);
    return { id, release: this.tree.hold(id) };
  }

  /** Hold any frame that exists (a pick result, a lesson step). */
  hold(id: FrameId, nowMs: number): () => void {
    if (this.lastWanted.has(id)) this.lastWanted.set(id, nowMs);
    return this.tree.hold(id);
  }

  /**
   * Hold exactly `ids` for `owner` (the observer, a lesson): new ones are held, ones no longer named are
   * released and left to the sweep. Frames that do not exist (yet) are skipped.
   */
  retain(owner: string, ids: readonly FrameId[], nowMs: number): void {
    const mine = this.held.get(owner) ?? new Map<FrameId, () => void>();
    this.held.set(owner, mine);
    const want = new Set(ids.filter((id) => this.tree.has(id)));
    for (const [id, release] of mine) {
      if (want.has(id)) continue;
      release();
      mine.delete(id);
      if (this.lastWanted.has(id)) this.lastWanted.set(id, nowMs);
    }
    for (const id of want) if (!mine.has(id)) mine.set(id, this.hold(id, nowMs));
  }

  /** Detach run-time frames nobody holds and nobody has wanted for 10 seconds, leaves first. */
  sweep(nowMs: number): void {
    for (const id of this.tree.runtimeFrames().reverse()) {
      if (this.tree.isHeld(id)) continue;
      if (nowMs - (this.lastWanted.get(id) ?? -Infinity) <= UNHELD_TTL_MS) continue;
      try {
        this.tree.detach(id);
        this.lastWanted.delete(id);
      } catch {
        // has children: its children go first, on a later sweep
      }
    }
  }

  private makeRoom(nowMs: number): void {
    if (this.tree.runtimeFrames().length < MAX_RUNTIME_FRAMES) return;
    this.sweep(nowMs);
    if (this.tree.runtimeFrames().length >= MAX_RUNTIME_FRAMES) throw new Error(`at most ${MAX_RUNTIME_FRAMES} run-time frames`);
  }
}
