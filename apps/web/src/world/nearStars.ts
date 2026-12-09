/**
 * The nearest stars, placed on the CPU in float64 (ARCHITECTURE 9.2, U3 item 3), their `SYS` frames (4.1), and
 * the home frame of a free point among the stars (4.4): SOLAR within 15,000 AU of the Sun, a star's `SYS` frame
 * within 15,000 AU of it, LOCAL out to 1,000 parsecs, GALAXY beyond.
 */
import type { Tile } from "@khu/catalog";
import { AU_M, PC_M, type FrameId, type FrameTree, type Position } from "@khu/frames";
import type { Vec3 } from "@khu/sky";

export const NEAR_COUNT = 32;
export const SYS_RADIUS_AU = 15000;
export const LOCAL_RADIUS_PC = 1000;
/** U4: past 1 Mpc from the Sun (outside the Milky Way and its satellites) a free point lives in COSMOS, in megaparsecs. */
export const GALAXY_RADIUS_PC = 1e6;
const J2000 = 2451545;
const PC_PER_AU = AU_M / PC_M;

export type NearStar = {
  source: string;
  id: bigint;
  /** Parsecs from the Sun at J2000.0, LOCAL axes (J2000 ecliptic). */
  pos: Vec3;
  /** Parsecs per Julian year. */
  vel: Vec3;
  absMag: number;
  bv: number;
  /** From the observer it was measured from, at the instant asked. */
  distPc: number;
  /** The tile it came from (for its names file). */
  key?: string;
};

export const starFrameId = (s: { source: string; id: bigint }): FrameId => `SYS:${s.source}:${s.id}`;

/** Where the star is at an instant: a straight line (SPEC-SKY 3.2). */
export function starPositionPc(s: Pick<NearStar, "pos" | "vel">, jd: number): Vec3 {
  const dt = (jd - J2000) / 365.25;
  return [s.pos[0] + s.vel[0] * dt, s.pos[1] + s.vel[1] * dt, s.pos[2] + s.vel[2] * dt];
}

/** The `n` stars nearest the observer (parsecs, LOCAL) at an instant, nearest first, from the loaded tiles. */
export function nearestStars(tiles: readonly (Tile & { sourceName: string })[], observerPc: Vec3, jd: number, n = NEAR_COUNT): NearStar[] {
  const dt = (jd - J2000) / 365.25;
  const best: NearStar[] = [];
  let worst = Infinity;
  for (const t of tiles) {
    for (let i = 0; i < t.count; i++) {
      const x = t.pos[3 * i]! + t.vel[3 * i]! * dt - observerPc[0];
      const y = t.pos[3 * i + 1]! + t.vel[3 * i + 1]! * dt - observerPc[1];
      const z = t.pos[3 * i + 2]! + t.vel[3 * i + 2]! * dt - observerPc[2];
      const d2 = x * x + y * y + z * z;
      if (best.length >= n && d2 >= worst * worst) continue;
      const d = Math.sqrt(d2);
      best.push({
        source: t.sourceName,
        id: t.id(i),
        pos: [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!],
        vel: [t.vel[3 * i]!, t.vel[3 * i + 1]!, t.vel[3 * i + 2]!],
        absMag: t.absMag[i]!,
        bv: t.bv[i]!,
        distPc: d,
        key: t.key,
      });
      best.sort((a, b) => a.distPc - b.distPc);
      if (best.length > n) best.pop();
      if (best.length >= n) worst = best[best.length - 1]!.distPc;
    }
  }
  return best;
}

/** What the home-frame rule needs from the frame manager. */
export type StarFrames = { ensureStar(s: Pick<NearStar, "source" | "id" | "pos" | "vel">, nowMs: number): FrameId };

/** ARCHITECTURE 4.4 among the stars. A point already nearer a body than 100 radii is handled by the caller first. */
export function homeFrameAmongStars(p: Position, near: readonly NearStar[], tree: FrameTree, frames: StarFrames, jd: number, nowMs: number): FrameId {
  const q = tree.toFrame(p, "LOCAL", jd);
  const fromSunPc = Math.hypot(q.x, q.y, q.z);
  if (fromSunPc <= SYS_RADIUS_AU * PC_PER_AU) return "SOLAR";
  let host: NearStar | null = null;
  let hostD = SYS_RADIUS_AU * PC_PER_AU;
  for (const s of near) {
    const sp = starPositionPc(s, jd);
    const d = Math.hypot(q.x - sp[0], q.y - sp[1], q.z - sp[2]);
    if (d <= hostD) {
      host = s;
      hostD = d;
    }
  }
  if (host) return frames.ensureStar(host, nowMs);
  return fromSunPc <= LOCAL_RADIUS_PC ? "LOCAL" : fromSunPc <= GALAXY_RADIUS_PC ? "GALAXY" : "COSMOS";
}
