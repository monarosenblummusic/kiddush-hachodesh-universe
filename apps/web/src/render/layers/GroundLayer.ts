/**
 * Layer 1, Ground (ARCHITECTURE 4.3), for standing on the Earth: the sky of that place drawn first as a
 * background (the `gradient` atmosphere, 5.6), and the ground with its horizon drawn last, nearest of all,
 * so it hides whatever is below the horizon. Axes are the site's east, north, up; the meshes are turned
 * into the ecliptic by the site frame's rotation. The landscape is a flat plain: an Illustration.
 */
import {
  BackSide,
  DoubleSide,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import type { Quaternion, Vec3 } from "@khu/frames";
import { EYE_HEIGHT_M } from "../../world/observer.ts";
import { GRADIENT, liftAltitude } from "../../world/sky.ts";
import { quatToThree } from "../toThree.ts";
import type { LabelPoint } from "../labels.ts";

const DEG = Math.PI / 180;
const DOME_LON = 72;
const DOME_LAT = 36;
const GROUND_RADIUS_M = 40_000;

/** East-north-up to three.js axes, treated as ecliptic-like coordinates (render/toThree.ts). */
const enuThree = (e: number, n: number, u: number, out = new Vector3()) => out.set(e, u, -n);

export type GroundCtx = {
  /** Site east-north-up axes to ecliptic axes. */
  enuToEcliptic: Quaternion;
  /** The Sun's direction in east-north-up axes, airless (unit). */
  sunEnu: Vec3;
};

export const COMPASS = ["N", "E", "S", "W"] as const;

export class GroundLayer {
  /** The sky, drawn first. */
  readonly skyScene = new Scene();
  /** The ground, drawn last. */
  readonly groundScene = new Scene();
  readonly skyCamera = new PerspectiveCamera(45, 1, 0.01, 10);
  readonly groundCamera = new PerspectiveCamera(45, 1, 0.5, 1e5);
  private readonly dome: Mesh;
  private readonly ground: Mesh;
  private readonly dirs: { alt: number; v: Vector3 }[] = [];
  private lastSun = "";
  labels: LabelPoint[] = [];
  /** The Sun's apparent altitude, degrees, as last drawn. */
  sunAltDeg = 0;

  constructor() {
    // The dome: rings of altitude from −10° to the zenith, coloured per vertex from the gradient.
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= DOME_LAT; j++) {
      const alt = -10 + (100 * j) / DOME_LAT;
      for (let i = 0; i <= DOME_LON; i++) {
        const az = (360 * i) / DOME_LON;
        const c = Math.cos(alt * DEG);
        const v = enuThree(c * Math.sin(az * DEG), c * Math.cos(az * DEG), Math.sin(alt * DEG)).multiplyScalar(5);
        pos.push(v.x, v.y, v.z);
        this.dirs.push({ alt, v: v.clone().normalize() });
      }
    }
    for (let j = 0; j < DOME_LAT; j++)
      for (let i = 0; i < DOME_LON; i++) {
        const a = j * (DOME_LON + 1) + i;
        const b = a + DOME_LON + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const dg = new BufferGeometry();
    dg.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    dg.setAttribute("color", new BufferAttribute(new Float32Array((pos.length / 3) * 3), 3));
    dg.setIndex(idx);
    this.dome = new Mesh(dg, new MeshBasicMaterial({ vertexColors: true, side: BackSide, depthTest: false, depthWrite: false }));
    this.dome.frustumCulled = false;
    this.skyScene.add(this.dome);

    // The ground: a disc under the eye, to well past where a flat horizon meets the sky.
    const gp: number[] = [0, -EYE_HEIGHT_M, 0];
    const gi: number[] = [];
    const SEG = 96;
    for (let i = 0; i <= SEG; i++) {
      const a = (2 * Math.PI * i) / SEG;
      const v = enuThree(GROUND_RADIUS_M * Math.sin(a), GROUND_RADIUS_M * Math.cos(a), -EYE_HEIGHT_M);
      gp.push(v.x, v.y, v.z);
      if (i > 0) gi.push(0, i + 1, i);
    }
    const gg = new BufferGeometry();
    gg.setAttribute("position", new BufferAttribute(new Float32Array(gp), 3));
    gg.setIndex(gi);
    this.ground = new Mesh(gg, new MeshBasicMaterial({ color: 0x2a2418, side: DoubleSide }));
    this.ground.frustumCulled = false;
    this.groundScene.add(this.ground);
  }

  update(ctx: GroundCtx): void {
    const q = quatToThree(ctx.enuToEcliptic);
    this.dome.quaternion.copy(q);
    this.ground.quaternion.copy(q);
    const s = ctx.sunEnu;
    const airless = Math.asin(Math.max(-1, Math.min(1, s.z))) / DEG;
    const sunAlt = liftAltitude(airless);
    this.sunAltDeg = sunAlt;
    const sun = enuThree(s.x, s.y, s.z).normalize();
    const key = `${sun.x.toFixed(4)},${sun.y.toFixed(4)},${sun.z.toFixed(4)}`;
    if (key !== this.lastSun) {
      this.lastSun = key;
      const col = this.dome.geometry.getAttribute("color") as BufferAttribute;
      const arr = col.array as Float32Array;
      this.dirs.forEach(({ alt, v }, i) => {
        const fromSun = Math.acos(Math.max(-1, Math.min(1, v.dot(sun)))) / DEG;
        arr.set(GRADIENT.colour(Math.max(0, alt), fromSun, sunAlt), i * 3);
      });
      col.needsUpdate = true;
      // The ground takes a share of the daylight: lit by day, a dark silhouette at night.
      const day = Math.min(1, Math.max(0, (sunAlt + 8) / 16));
      (this.ground.material as MeshBasicMaterial).color.setRGB(0.012 + 0.15 * day, 0.01 + 0.13 * day, 0.008 + 0.09 * day);
    }
    this.labels = COMPASS.map((id, i) => {
      const a = i * 90 * DEG;
      return { id: `compass.${id}`, position: enuThree(Math.sin(a), Math.cos(a), 0.004).applyQuaternion(q), alpha: 0.85 };
    });
  }
}
