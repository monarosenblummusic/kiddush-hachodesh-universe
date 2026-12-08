/**
 * The sky overlays (ARCHITECTURE 6.3): lines and markers drawn over everything, camera-relative, in kilometres.
 * Each is registered once by id; lessons switch them on and off. They are annotations, drawn without depth.
 *
 * - thread: the gold line from the witness's eye in Jerusalem to the Moon (STORYBOARDS 1.2, device 1).
 * - ecliptic, moon-latitude: the Sun's road on the sky, and the band 5° either side of it.
 * - star-flag: from the Earth toward the stars the Moon stood against at the reference moment.
 * - sun-flag: from the Earth toward the Sun, now.
 * - molad-marker: where a Moon moving at the molad's even pace would be (a Model).
 */
import { BufferAttribute, BufferGeometry, Line, LineBasicMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, type Object3D } from "three";
import { add, dot, normalize, scale, sub, vec3, type Position, type Vec3 } from "@khu/frames";
import { BAHARAD, MONTH } from "@khu/calendar";
import { chalakimFromJd, jdFromChalakim } from "@khu/time";
import { positionsAt, tree } from "../../world/world.ts";
import { toThree } from "../toThree.ts";
import { moonStarLon } from "../../modes/learn/checks.ts";
import type { SKY_OVERLAYS } from "../../modes/learn/registry.ts";

export type SkyOverlayId = (typeof SKY_OVERLAYS)[number];

export type OverlayCtx = {
  jd: number;
  camera: Position;
  active: readonly string[];
  /** The moment the flags were planted. */
  refJd: number | null;
  /** Standing on the Earth: lift directions by refraction, as the sky is drawn (ARCHITECTURE 5.6). */
  lift?: (v: Vec3) => Vec3;
  /** The view direction (J2000 ecliptic): a line is cut where it passes behind the eye. */
  forward?: Vec3;
};

/** The part of the segment a→b in front of the eye (at least `near` km along `f`), or null if none is. */
export function inFront(a: Vec3, b: Vec3, f: Vec3 | undefined, near = 1e-3): [Vec3, Vec3] | null {
  if (!f) return [a, b];
  const da = dot(a, f);
  const db = dot(b, f);
  if (da < near && db < near) return null;
  const cut = (p: Vec3, q: Vec3, dp: number, dq: number) => add(p, scale(sub(q, p), (dp - near) / (dp - dq)));
  if (db < near) return [a, cut(a, b, da, db)];
  if (da < near) return [cut(b, a, db, da), b];
  return [a, b];
}

const SKY_KM = 1e9; // the radius at which directions are drawn
const FLAG_KM = 520_000; // beyond the Moon's orbit
const MOON_KM = 384_400;
const SYNODIC = 29.530589;

function line(color: number, n: number, opacity = 1): Line {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
  const l = new Line(g, new LineBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, opacity }));
  l.frustumCulled = false;
  l.renderOrder = 10;
  return l;
}

function points(color: number, size: number): Points {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
  const p = new Points(g, new PointsMaterial({ color, size, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true }));
  p.frustumCulled = false;
  p.renderOrder = 11;
  return p;
}

function write(o: Line | Points, pts: readonly Vec3[]) {
  const attr = o.geometry.getAttribute("position") as BufferAttribute;
  const a = attr.array as Float32Array;
  const v = toThree(vec3(0, 0, 0));
  pts.forEach((p, i) => {
    toThree(p, v);
    a[i * 3] = v.x;
    a[i * 3 + 1] = v.y;
    a[i * 3 + 2] = v.z;
  });
  attr.needsUpdate = true;
  o.geometry.setDrawRange(0, pts.length);
}

const lonDir = (lonDeg: number, latDeg = 0): Vec3 => {
  const L = (lonDeg * Math.PI) / 180;
  const B = (latDeg * Math.PI) / 180;
  return vec3(Math.cos(B) * Math.cos(L), Math.cos(B) * Math.sin(L), Math.sin(B));
};

const CIRCLE = 181;

export class OverlayLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 1e-3, 1e10);
  readonly items: Record<SkyOverlayId, Object3D[]>;
  private readonly thread = line(0xe8c66a, 2);
  private readonly ecliptic = line(0xe8c66a, CIRCLE, 0.75);
  private readonly latN = line(0xcfd8ff, CIRCLE, 0.45);
  private readonly latS = line(0xcfd8ff, CIRCLE, 0.45);
  private readonly starFlag = line(0xffffff, 2);
  private readonly starTip = points(0xffffff, 7);
  private readonly sunFlag = line(0xffc94a, 2);
  private readonly sunTip = points(0xffc94a, 7);
  private readonly molad = points(0xd8dde6, 9);

  constructor() {
    this.items = {
      thread: [this.thread],
      ecliptic: [this.ecliptic],
      "moon-latitude": [this.latN, this.latS],
      "star-flag": [this.starFlag, this.starTip],
      "sun-flag": [this.sunFlag, this.sunTip],
      "molad-marker": [this.molad],
    };
    for (const list of Object.values(this.items)) for (const o of list) this.scene.add(o);
  }

  /** How many overlays are drawn this frame. */
  shown = 0;

  update(ctx: OverlayCtx): void {
    const on = (id: SkyOverlayId) => ctx.active.includes(id);
    this.shown = 0;
    for (const [id, list] of Object.entries(this.items) as [SkyOverlayId, Object3D[]][]) {
      const v = on(id);
      for (const o of list) o.visible = v;
      if (v) this.shown++;
    }
    if (this.shown === 0) return;
    const pos = positionsAt(ctx.jd);
    const rel = (p: Position) => tree.relative(ctx.camera, p, ctx.jd, "EARTH"); // kilometres
    const earth = rel(pos.bodies.get("Earth")!);
    const sky = (d: Vec3) => scale(normalize(ctx.lift ? ctx.lift(d) : d), SKY_KM);
    const sunDir = normalize(tree.relative(pos.bodies.get("Earth")!, pos.bodies.get("Sun")!, ctx.jd, "EARTH"));

    if (on("thread")) {
      const seg = inFront(rel(pos.jerusalem), rel(pos.bodies.get("Moon")!), ctx.forward);
      this.thread.visible = seg !== null;
      if (seg) write(this.thread, seg);
    }
    if (on("ecliptic")) write(this.ecliptic, Array.from({ length: CIRCLE }, (_, i) => sky(lonDir(i * 2))));
    if (on("moon-latitude")) {
      write(this.latN, Array.from({ length: CIRCLE }, (_, i) => sky(lonDir(i * 2, 5))));
      write(this.latS, Array.from({ length: CIRCLE }, (_, i) => sky(lonDir(i * 2, -5))));
    }
    if (on("star-flag")) {
      const d = lonDir(moonStarLon(ctx.refJd ?? ctx.jd));
      const tip = add(earth, scale(d, FLAG_KM));
      const seg = inFront(earth, tip, ctx.forward);
      this.starFlag.visible = seg !== null;
      if (seg) write(this.starFlag, seg);
      write(this.starTip, [tip]);
    }
    if (on("sun-flag")) {
      const tip = add(earth, scale(sunDir, FLAG_KM));
      const seg = inFront(earth, tip, ctx.forward);
      this.sunFlag.visible = seg !== null;
      if (seg) write(this.sunFlag, seg);
      write(this.sunTip, [tip]);
    }
    if (on("molad-marker")) {
      // The molad's Moon: on the Sun's line at each molad, then turning evenly, one lap a mean month.
      const t = chalakimFromJd(ctx.jd);
      const last = jdFromChalakim(BAHARAD + Math.floor((t - BAHARAD) / MONTH) * MONTH);
      const sunLon = (Math.atan2(sunDir.y, sunDir.x) * 180) / Math.PI;
      write(this.molad, [add(earth, scale(lonDir(sunLon + (360 * (ctx.jd - last)) / SYNODIC), MOON_KM))]);
    }
  }
}
