/**
 * packages/frames — 64-bit vectors and quaternions, the frame tree of
 * ARCHITECTURE 4.1, relative() and toLayer() for camera-relative drawing.
 * No graphics library: toLayer() returns a plain Float32Array.
 */

export const AU_M = 149_597_870_700;
export const PC_M = 3.085677581491367e16;
export const MPC_M = 3.085677581491367e22;

/* ---------- vectors ---------- */

export type Vec3 = { readonly x: number; readonly y: number; readonly z: number };

export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const ZERO: Vec3 = vec3(0, 0, 0);
export const add = (a: Vec3, b: Vec3): Vec3 => vec3(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: Vec3, b: Vec3): Vec3 => vec3(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale = (a: Vec3, k: number): Vec3 => vec3(a.x * k, a.y * k, a.z * k);
export const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const length = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
export const normalize = (a: Vec3): Vec3 => {
  const l = length(a);
  return l === 0 ? ZERO : scale(a, 1 / l);
};

/* ---------- quaternions (unit, active rotation: v' = q v q*) ---------- */

export type Quaternion = { readonly w: number; readonly x: number; readonly y: number; readonly z: number };

const IDENTITY: Quaternion = { w: 1, x: 0, y: 0, z: 0 };
export const quatIdentity = (): Quaternion => IDENTITY;

export function quatNormalize(q: Quaternion): Quaternion {
  const l = Math.hypot(q.w, q.x, q.y, q.z);
  return { w: q.w / l, x: q.x / l, y: q.y / l, z: q.z / l };
}

export function quatFromAxisAngle(axis: Vec3, angleRad: number): Quaternion {
  const n = normalize(axis);
  const s = Math.sin(angleRad / 2);
  return { w: Math.cos(angleRad / 2), x: n.x * s, y: n.y * s, z: n.z * s };
}

/** a ⊗ b: rotate by b first, then by a. */
export function quatMultiply(a: Quaternion, b: Quaternion): Quaternion {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  };
}

export const quatConjugate = (q: Quaternion): Quaternion => ({ w: q.w, x: -q.x, y: -q.y, z: -q.z });

export function quatRotate(q: Quaternion, v: Vec3): Vec3 {
  // v' = v + 2w (u × v) + 2 u × (u × v), with u the vector part
  const u = vec3(q.x, q.y, q.z);
  const t = scale(cross(u, v), 2);
  return add(add(v, scale(t, q.w)), cross(u, t));
}

/**
 * The rotation that carries the unit x, y, z axes onto the given orthonormal
 * vectors (the columns of its matrix).
 */
export function quatFromBasis(xAxis: Vec3, yAxis: Vec3, zAxis: Vec3): Quaternion {
  const m00 = xAxis.x, m10 = xAxis.y, m20 = xAxis.z;
  const m01 = yAxis.x, m11 = yAxis.y, m21 = yAxis.z;
  const m02 = zAxis.x, m12 = zAxis.y, m22 = zAxis.z;
  const trace = m00 + m11 + m22;
  let q: Quaternion;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    q = { w: s / 4, x: (m21 - m12) / s, y: (m02 - m20) / s, z: (m10 - m01) / s };
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    q = { w: (m21 - m12) / s, x: s / 4, y: (m01 + m10) / s, z: (m02 + m20) / s };
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    q = { w: (m02 - m20) / s, x: (m01 + m10) / s, y: s / 4, z: (m12 + m21) / s };
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    q = { w: (m10 - m01) / s, x: (m02 + m20) / s, y: (m12 + m21) / s, z: s / 4 };
  }
  return quatNormalize(q);
}

/* ---------- frames ---------- */

export type FrameId = string;

export type Frame = {
  readonly id: FrameId;
  readonly parent: FrameId | null;
  /** Length of one unit of this frame, in metres. */
  readonly unitMeters: number;
  /** This frame's origin, in the parent's units and orientation. */
  readonly originInParent: (jd: number) => Vec3;
  /** Carries a vector from this frame's orientation to the parent's. */
  readonly rotationToParent: (jd: number) => Quaternion;
};

/** A point in a frame, in that frame's units, as 64-bit floats. */
export type Position = { readonly frame: FrameId; readonly x: number; readonly y: number; readonly z: number };

/**
 * The frame tree (ARCHITECTURE 4.1, 4.7). Frames given to the constructor are the spine and are permanent.
 * Run-time frames are attached as leaves and detached when no one holds them. A frame's path depends only on
 * its ancestors, and an ancestor cannot be detached while it has a child, so attaching or detaching never
 * changes a result between frames that were already there.
 */
export class FrameTree {
  private readonly frames = new Map<FrameId, Frame>();
  private readonly paths = new Map<FrameId, FrameId[]>();
  private readonly spine = new Set<FrameId>();
  private readonly children = new Map<FrameId, number>();
  private readonly holds = new Map<FrameId, number>();
  private versionCount = 0;

  /** Goes up on every attach and detach, so caches know. */
  get version(): number {
    return this.versionCount;
  }

  constructor(list: readonly Frame[]) {
    for (const f of list) {
      if (this.frames.has(f.id)) throw new Error(`duplicate frame id ${f.id}`);
      this.frames.set(f.id, f);
    }
    const roots = list.filter((f) => f.parent === null);
    if (roots.length !== 1) throw new Error(`a frame tree needs exactly one root, found ${roots.length}`);
    for (const f of list) {
      const path: FrameId[] = [];
      let cur: Frame | undefined = f;
      while (cur) {
        if (path.includes(cur.id)) throw new Error(`cycle in frame tree at ${cur.id}`);
        path.push(cur.id);
        if (cur.parent === null) break;
        const next = this.frames.get(cur.parent);
        if (!next) throw new Error(`frame ${cur.id} has unknown parent ${cur.parent}`);
        cur = next;
      }
      this.paths.set(f.id, path);
    }
    for (const f of list) {
      this.spine.add(f.id);
      if (f.parent !== null) this.children.set(f.parent, (this.children.get(f.parent) ?? 0) + 1);
    }
  }

  has(id: FrameId): boolean {
    return this.frames.has(id);
  }

  /** Add a run-time frame as a leaf. The parent must exist; the id must be new. */
  attach(frame: Frame): void {
    if (this.frames.has(frame.id)) throw new Error(`frame ${frame.id} already exists`);
    if (frame.parent === null) throw new Error(`run-time frame ${frame.id} needs a parent`);
    const parentPath = this.paths.get(frame.parent);
    if (!parentPath) throw new Error(`frame ${frame.id} has unknown parent ${frame.parent}`);
    this.frames.set(frame.id, frame);
    this.paths.set(frame.id, [frame.id, ...parentPath]);
    this.children.set(frame.parent, (this.children.get(frame.parent) ?? 0) + 1);
    this.versionCount++;
  }

  /** Remove a run-time frame: only a leaf, only if nobody holds it. */
  detach(id: FrameId): void {
    const f = this.frames.get(id);
    if (!f) throw new Error(`unknown frame ${id}`);
    if (this.spine.has(id)) throw new Error(`frame ${id} is part of the spine`);
    if ((this.children.get(id) ?? 0) > 0) throw new Error(`frame ${id} has children`);
    if ((this.holds.get(id) ?? 0) > 0) throw new Error(`frame ${id} is held`);
    this.frames.delete(id);
    this.paths.delete(id);
    this.children.delete(id);
    this.holds.delete(id);
    const n = (this.children.get(f.parent!) ?? 1) - 1;
    this.children.set(f.parent!, n);
    this.versionCount++;
  }

  /** Hold a frame and its ancestors. Returns the release function; calling it again does nothing. */
  hold(id: FrameId): () => void {
    const path = this.path(id);
    for (const p of path) this.holds.set(p, (this.holds.get(p) ?? 0) + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      for (const p of path) this.holds.set(p, (this.holds.get(p) ?? 1) - 1);
    };
  }

  /** Whether anyone holds this frame (directly or through a descendant). */
  isHeld(id: FrameId): boolean {
    return (this.holds.get(id) ?? 0) > 0;
  }

  /** The run-time frames, in the order they were attached. */
  runtimeFrames(): FrameId[] {
    return [...this.frames.keys()].filter((id) => !this.spine.has(id));
  }

  get(id: FrameId): Frame {
    const f = this.frames.get(id);
    if (!f) throw new Error(`unknown frame ${id}`);
    return f;
  }

  /** The frame and its ancestors, nearest first. */
  path(id: FrameId): FrameId[] {
    const p = this.paths.get(id);
    if (!p) throw new Error(`unknown frame ${id}`);
    return [...p];
  }

  commonAncestor(a: FrameId, b: FrameId): FrameId {
    const pb = new Set(this.path(b));
    const found = this.path(a).find((id) => pb.has(id));
    if (found === undefined) throw new Error(`no common ancestor of ${a} and ${b}`);
    return found;
  }

  /** Express a point given in `from` in its ancestor `ancestor`. */
  private lift(p: Vec3, from: FrameId, ancestor: FrameId, jd: number): Vec3 {
    let v = p;
    let id = from;
    while (id !== ancestor) {
      const f = this.get(id);
      if (f.parent === null) throw new Error(`${ancestor} is not an ancestor of ${from}`);
      const parent = this.get(f.parent);
      v = add(f.originInParent(jd), quatRotate(f.rotationToParent(jd), scale(v, f.unitMeters / parent.unitMeters)));
      id = f.parent;
    }
    return v;
  }

  /** Express a point given in `ancestor` in its descendant `to`. */
  private lower(p: Vec3, ancestor: FrameId, to: FrameId, jd: number): Vec3 {
    const chain = this.path(to);
    const stop = chain.indexOf(ancestor);
    if (stop < 0) throw new Error(`${ancestor} is not an ancestor of ${to}`);
    let v = p;
    for (let i = stop - 1; i >= 0; i--) {
      const f = this.get(chain[i]!);
      const parent = this.get(f.parent!);
      v = scale(quatRotate(quatConjugate(f.rotationToParent(jd)), sub(v, f.originInParent(jd))), parent.unitMeters / f.unitMeters);
    }
    return v;
  }

  /** Rotation carrying vectors from `from`'s orientation to `ancestor`'s. */
  private rotationTo(from: FrameId, ancestor: FrameId, jd: number): Quaternion {
    let q = quatIdentity();
    let id = from;
    while (id !== ancestor) {
      const f = this.get(id);
      q = quatMultiply(f.rotationToParent(jd), q);
      if (f.parent === null) throw new Error(`${ancestor} is not an ancestor of ${from}`);
      id = f.parent;
    }
    return q;
  }

  /** Re-express a point in another frame. */
  toFrame(p: Position, target: FrameId, jd: number): Position {
    const c = this.commonAncestor(p.frame, target);
    const v = this.lower(this.lift(p, p.frame, c, jd), c, target, jd);
    return { frame: target, x: v.x, y: v.y, z: v.z };
  }

  /** Re-express a free vector (a difference of points): rotation and units only. */
  vectorToFrame(v: Vec3, from: FrameId, to: FrameId, jd: number): Vec3 {
    if (from === to) return v;
    const c = this.commonAncestor(from, to);
    const q = quatMultiply(quatConjugate(this.rotationTo(to, c, jd)), this.rotationTo(from, c, jd));
    return scale(quatRotate(q, v), this.get(from).unitMeters / this.get(to).unitMeters);
  }

  /**
   * The vector from a to b, in `inFrame`'s units and orientation. Both points
   * are carried only as far as their nearest common ancestor and subtracted
   * there, so nearby points never lose precision to a far-away origin.
   */
  relative(a: Position, b: Position, jd: number, inFrame: FrameId): Vec3 {
    const c = this.commonAncestor(a.frame, b.frame);
    const d = sub(this.lift(b, b.frame, c, jd), this.lift(a, a.frame, c, jd));
    return this.vectorToFrame(d, c, inFrame, jd);
  }
}

/**
 * The position of `p` relative to the camera, in the layer frame's units, as
 * 32-bit floats ready for the GPU (ARCHITECTURE 4.2). The camera is the origin.
 */
export function toLayer(tree: FrameTree, p: Position, camera: Position, layerFrame: FrameId, jd: number): Float32Array {
  const v = tree.relative(camera, p, jd, layerFrame);
  return new Float32Array([v.x, v.y, v.z]);
}
