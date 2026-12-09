/**
 * Layer 4, Stars (ARCHITECTURE 4.3): seen from the observer's true position in LOCAL, drawn first, behind
 * everything, as directions. U3: the star tiles of both catalogues once they have arrived (data/starField.ts),
 * the home file (9.2) until then. Standing on the ground, each star is
 * lifted by refraction like every other body (5.6), and the sky's brightness sets which stars show.
 */
import { BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene } from "three";
import { PC_M, quatRotate, vec3, type Quaternion } from "@khu/frames";
import { starRadius, starRadiusTag } from "@khu/sky";
import { DISC_PX } from "../exposure.ts";
import { homeSky, loadHome, type HomeStars } from "../../data/homeStars.ts";
import { starField } from "../../data/starField.ts";
import { liftEcliptic, starPoint } from "../../world/sky.ts";
import { starColour } from "../starColour.ts";
import { starMaterial } from "../materials/stars.ts";

export type StarsCtx = {
  /** The observer in parsecs from the Sun, LOCAL frame. */
  observerPc: { x: number; y: number; z: number };
  /** The faintest magnitude shown (world/sky.ts starLimitMag). */
  limitMag: number;
  /** Standing: the rotation from the site's east-north-up axes to the ecliptic, for refraction. */
  enuToEcliptic: Quaternion | null;
  /** Changes whenever enuToEcliptic does (the clock). */
  jd: number;
  /** Where the air is drawn by `scattering`: how it dims and reddens a star at an apparent altitude (ARCHITECTURE 5.6). */
  tint?: ((altDeg: number) => readonly [number, number, number]) | undefined;
  /** Screen pixels per radian at the middle of the view: a star you are close to is drawn at least as wide as it is. */
  pxPerRad?: number;
};

/** Stars nearer than this (parsecs) are checked for a disc wider than their point (about 2,000 AU). */
const DISC_CHECK_PC = 0.01;
/** The widest a star is drawn, pixels (point sprites have a hardware limit; 64 is the least WebGL allows). */
export const MAX_STAR_PX = 64;
const R_SUN_PC = 695_700_000 / PC_M;

/** A star's true width on screen, pixels: 2·R/d radians (its radius by SPEC-SKY 3.7); 0 for the home file or far stars. */
export function trueSizePx(sky: object, i: number, pxPerRad = 0): number {
  if (!("distPc" in sky) || !("ref" in sky)) return 0;
  const d = (sky.distPc as ArrayLike<number>)[i];
  const r = (sky.ref as readonly ({ absMag: number; bv: number } | null)[])[i];
  if (!pxPerRad || d === undefined || !r || d >= DISC_CHECK_PC || !(d > 0)) return 0;
  return ((2 * starRadius(r.absMag, r.bv) * R_SUN_PC) / d) * pxPerRad;
}

/** A star drawn wider than a point shows its radius: the weakest tag of SPEC-SKY 3.7 among those discs, else null. */
export function starDiscTag(sky: object, n: number, pxPerRad = 0): "model" | "illustration" | null {
  if (!("ref" in sky)) return null;
  const refs = sky.ref as readonly ({ absMag: number; bv: number } | null)[];
  let tag: "model" | "illustration" | null = null;
  for (let i = 0; i < n; i++) {
    if (trueSizePx(sky, i, pxPerRad) < DISC_PX) continue;
    const r = refs[i]!;
    if (starRadiusTag(r.absMag, r.bv) === "illustration") return "illustration";
    tag = "model";
  }
  return tag;
}

export class StarsLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 0.01, 10);
  private home: HomeStars | null = null;
  private points: Points | null = null;
  private key = "";
  /** How many stars were drawn at all in the last update. */
  shown = 0;
  /** The radius tag of a star drawn at its width, if any (honesty, SPEC-SKY 3.7). */
  discTag: "model" | "illustration" | null = null;

  constructor(onLoaded: () => void) {
    loadHome()
      .then((h) => {
        this.home = h;
        onLoaded();
      })
      .catch(() => {
        // No stars is a working sky; the tag simply leaves them out.
      });
  }

  private capacity = 0;
  /** Whether the tile sky (true) or the home file (false) was drawn last. */
  fromTiles = false;

  private build(n: number): Points {
    if (this.points) {
      this.scene.remove(this.points);
      this.points.geometry.dispose();
    }
    this.capacity = n;
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aColor", new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aSize", new BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("aAlpha", new BufferAttribute(new Float32Array(n), 1));
    const p = new Points(g, starMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    p.frustumCulled = false;
    this.scene.add(p);
    return p;
  }

  update(ctx: StarsCtx): void {
    const h = this.home;
    const tiles = starField.sky;
    if (!h && !tiles) return;
    const o = ctx.observerPc;
    const key = [o.x.toPrecision(6), o.y.toPrecision(6), o.z.toPrecision(6), ctx.limitMag.toFixed(2), ctx.enuToEcliptic ? ctx.jd : "space", ctx.tint ? "air" : "", tiles ? starField.version : "home", Math.round(ctx.pxPerRad ?? 0)].join("|");
    if (key === this.key) return;
    this.key = key;
    const sky = tiles ?? homeSky(h!, o);
    this.fromTiles = tiles !== null;
    const n = sky.mag.length;
    if (!this.points || n > this.capacity) this.points = this.build(Math.max(n, 1024));
    this.points.geometry.setDrawRange(0, n);
    const g = this.points.geometry;
    const pos = g.getAttribute("position").array as Float32Array;
    const col = g.getAttribute("aColor").array as Float32Array;
    const size = g.getAttribute("aSize").array as Float32Array;
    const alpha = g.getAttribute("aAlpha").array as Float32Array;
    let shown = 0;
    const zenith = ctx.enuToEcliptic ? quatRotate(ctx.enuToEcliptic, vec3(0, 0, 1)) : null;
    for (let i = 0; i < sky.mag.length; i++) {
      let d = { x: sky.dir[3 * i]!, y: sky.dir[3 * i + 1]!, z: sky.dir[3 * i + 2]! };
      if (ctx.enuToEcliptic) d = liftEcliptic(d, ctx.enuToEcliptic);
      // Ecliptic to three.js axes (render/toThree.ts): (x, y, z) → (x, z, −y).
      pos[3 * i] = d.x;
      pos[3 * i + 1] = d.z;
      pos[3 * i + 2] = -d.y;
      let mag = sky.mag[i]!;
      let c = starColour(sky.ci[i]!);
      if (ctx.tint && zenith) {
        // The air takes light out on the way down: fainter (its green transmittance in magnitudes) and redder.
        const r = Math.hypot(d.x, d.y, d.z) || 1;
        const t = ctx.tint((Math.asin(Math.max(-1, Math.min(1, (d.x * zenith.x + d.y * zenith.y + d.z * zenith.z) / r))) * 180) / Math.PI);
        mag -= 2.5 * Math.log10(Math.max(t[1], 1e-6));
        const k = Math.max(t[1], 1e-6);
        c = [c[0] * Math.min(1, t[0] / k), c[1], c[2] * (t[2] / k)];
      }
      const pt = starPoint(mag, ctx.limitMag);
      col.set(c, 3 * i);
      size[i] = Math.min(MAX_STAR_PX, Math.max(pt.sizePx, trueSizePx(sky, i, ctx.pxPerRad)));
      alpha[i] = pt.alpha * sky.alpha[i]!;
      if (alpha[i]! > 0.02) shown++;
    }
    this.shown = shown;
    this.discTag = starDiscTag(sky, n, ctx.pxPerRad);
    for (const name of ["position", "aColor", "aSize", "aAlpha"]) g.getAttribute(name).needsUpdate = true;
  }
}
