/**
 * Layer 4, Stars (ARCHITECTURE 4.3): seen from the observer's true position in LOCAL, drawn first, behind
 * everything, as directions. U3: the star tiles of both catalogues once they have arrived (data/starField.ts),
 * the home file (9.2) until then. Standing on the ground, each star is
 * lifted by refraction like every other body (5.6), and the sky's brightness sets which stars show.
 */
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineSegments, PerspectiveCamera, Points, PointsMaterial, Scene, Vector3 } from "three";
import { exoHostOf } from "../../data/exoplanets.ts";
import { exoOrbit, orbitsShownWithin } from "../../world/exoplanets.ts";
import { starPositionPc } from "../../world/nearStars.ts";
import { starCatalogueLoaded } from "../../world/starCatalogue.ts";
import { loadConstellations } from "../../data/constellations.ts";
import { figureFade, seenSegments, type Constellations } from "../../world/constellationLines.ts";
import { figureSegments, figureStarDirs, ghostSegments, type FigureName } from "../../world/figures.ts";
import { PC_M, quatRotate, vec3, type Quaternion } from "@khu/frames";
import { matApply, starRadius, starRadiusTag, type Mat3 } from "@khu/sky";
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
  /** Draw the constellations' stick figures (U3 item 5). */
  lines?: boolean;
  /** Deep time, standing: the precession turn (world/deepTime.ts deepTurn), J2000 ecliptic in and out. */
  turn?: Mat3;
  /** Screen pixels per radian at the middle of the view: a star you are close to is drawn at least as wide as it is. */
  pxPerRad?: number;
  /**
   * Journey 5's figures (Fable's U3 audit, B2): `lines` drawn as they stand now from the eye, `ghosts` as they stand
   * from the Sun today (the home figure, kept while the eye steps away or the clock runs deep), `marks` rings on the
   * figure's stars. `nowJd` is the clock's date without deep time.
   */
  figures?: { lines: readonly FigureName[]; ghosts: readonly FigureName[]; marks: readonly FigureName[]; nowJd: number };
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

/** The stick figures: faint, so they never outshine a star or the Moon (lessons count bright pixels). */
const LINE_COLOUR = [0.32, 0.42, 0.62] as const;
const LINE_OPACITY = 0.45;
/** Journey 5's figure: brighter than the stick figures, so it reads as the one being spoken of. */
export const FIGURE_COLOUR = [0.1, 0.45, 1.0] as const;
/** The home figure's ghost: a dim violet, unlike the figure and any star. */
export const GHOST_COLOUR = [0.8, 0.15, 1.0] as const;
/** Rings round the figure's stars. */
export const MARK_COLOUR = [0.1, 1.0, 0.3] as const;
const MARK_PX = 11;
const MARK_SIDES = 20;
function segs(colour: readonly [number, number, number], opacity: number): LineSegments {
  const l = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: new Color(...colour), transparent: true, opacity, depthTest: false, depthWrite: false }));
  l.frustumCulled = false;
  l.visible = false;
  return l;
}
/** Exoplanet orbits and planets: a muted gold, unlike any star. */
const EXO_COLOUR = [0.85, 0.7, 0.35] as const;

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

  private figures: Constellations | null = null;
  private exoLines: LineSegments | null = null;
  private exoPoints: Points | null = null;
  /** Whether exoplanet orbits were drawn in the last update (honesty: an Illustration, ARCHITECTURE 9). */
  exoShown = false;
  private figureLines: LineSegments | null = null;
  private readonly named = { lines: segs(FIGURE_COLOUR, 0.85), ghosts: segs(GHOST_COLOUR, 0.6), marks: segs(MARK_COLOUR, 0.9) };
  private namedAdded = false;

  constructor(onLoaded: () => void) {
    void loadConstellations().then((c) => {
      this.figures = c;
      if (c) onLoaded();
    });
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
  private pixelRatio = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2);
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
    const p = new Points(g, starMaterial(this.pixelRatio));
    p.frustumCulled = false;
    this.scene.add(p);
    return p;
  }

  /**
   * The stars' points sized for the canvas's own pixel ratio, as the Galaxy's and the galaxies' are (pixelRatio.test.ts):
   * on a phone the low tier draws at 1.25, and sized for the device's 2 every star covered 2.6 times its pixels.
   */
  setPixelRatio(r: number): void {
    this.pixelRatio = r;
    this.scene.traverse((o) => {
      const m = (o as { material?: unknown }).material as { uniforms?: Record<string, { value: unknown }> } | undefined;
      if (m?.uniforms?.uPixelRatio) m.uniforms.uPixelRatio.value = r;
    });
  }

  update(ctx: StarsCtx): void {
    // Exoplanet orbits move with the eye and the clock at scales the stars' key does not see: every update.
    this.updateExo(ctx);
    this.updateFigures(ctx);
    const h = this.home;
    const tiles = starField.sky;
    if (!h && !tiles) return;
    const o = ctx.observerPc;
    const key = [o.x.toPrecision(6), o.y.toPrecision(6), o.z.toPrecision(6), ctx.limitMag.toFixed(2), ctx.enuToEcliptic ? ctx.jd : "space", ctx.tint ? "air" : "", tiles ? starField.version : "home", Math.round(ctx.pxPerRad ?? 0), ctx.lines && this.figures ? "lines" : "", ctx.turn ? ctx.turn.flat().join(",") : ""].join("|");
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
      if (ctx.turn) {
        const [x, y, z] = matApply(ctx.turn, [d.x, d.y, d.z]);
        d = { x, y, z };
      }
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
    this.updateLines(ctx, o);
    this.discTag = starDiscTag(sky, n, ctx.pxPerRad);
    for (const name of ["position", "aColor", "aSize", "aAlpha"]) g.getAttribute(name).needsUpdate = true;
  }

  /** The stick figures from the eye, at the stars' date, through the same turn and refraction as the stars. */
  private updateLines(ctx: StarsCtx, o: { x: number; y: number; z: number }): void {
    // U4 audit B3: the figures are home's; they fade as the eye leaves home and are gone long before the Galaxy's scale.
    const fade = figureFade(Math.hypot(o.x, o.y, o.z));
    const on = ctx.lines === true && this.figures !== null && fade > 0;
    if (!on) {
      if (this.figureLines) this.figureLines.visible = false;
      return;
    }
    const seg = seenSegments(this.figures!, [o.x, o.y, o.z], ctx.jd);
    if (!this.figureLines || (this.figureLines.geometry.getAttribute("position").array as Float32Array).length !== seg.length) {
      if (this.figureLines) {
        this.scene.remove(this.figureLines);
        this.figureLines.geometry.dispose();
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(seg.length), 3));
      const m = new LineBasicMaterial({ color: new Color(...LINE_COLOUR), transparent: true, opacity: LINE_OPACITY, depthTest: false, depthWrite: false });
      this.figureLines = new LineSegments(g, m);
      this.figureLines.frustumCulled = false;
      this.figureLines.renderOrder = -1;
      this.scene.add(this.figureLines);
    }
    const pos = this.figureLines.geometry.getAttribute("position").array as Float32Array;
    for (let i = 0; i < seg.length; i += 3) {
      let d = { x: seg[i]!, y: seg[i + 1]!, z: seg[i + 2]! };
      if (ctx.turn) {
        const [x, y, z] = matApply(ctx.turn, [d.x, d.y, d.z]);
        d = { x, y, z };
      }
      if (ctx.enuToEcliptic) d = liftEcliptic(d, ctx.enuToEcliptic);
      pos[i] = d.x;
      pos[i + 1] = d.z;
      pos[i + 2] = -d.y;
    }
    this.figureLines.geometry.getAttribute("position").needsUpdate = true;
    (this.figureLines.material as LineBasicMaterial).opacity = LINE_OPACITY * fade;
    this.figureLines.visible = true;
  }

  /** Ecliptic directions to three.js axes, through the deep-time turn and refraction as the stars go. */
  private toScene(d: { x: number; y: number; z: number }, ctx: StarsCtx): [number, number, number] {
    if (ctx.turn) {
      const [x, y, z] = matApply(ctx.turn, [d.x, d.y, d.z]);
      d = { x, y, z };
    }
    if (ctx.enuToEcliptic) d = liftEcliptic(d, ctx.enuToEcliptic);
    return [d.x, d.z, -d.y];
  }

  /** Journey 5's figures, their ghosts and the rings round their stars (StarsCtx.figures). */
  private updateFigures(ctx: StarsCtx): void {
    if (!this.namedAdded) {
      for (const l of Object.values(this.named)) this.scene.add(l);
      this.namedAdded = true;
    }
    const f = ctx.figures;
    const o = ctx.observerPc;
    const eye: [number, number, number] = [o.x, o.y, o.z];
    const ready = starCatalogueLoaded();
    const scene = (seg: ArrayLike<number>) => {
      const out: number[] = [];
      for (let i = 0; i < seg.length; i += 3) out.push(...this.toScene({ x: seg[i]!, y: seg[i + 1]!, z: seg[i + 2]! }, ctx));
      return out;
    };
    const lines = ready && f ? f.lines.flatMap((n) => scene(figureSegments(n, eye, ctx.jd))) : [];
    // The ghost: the figure's shape from the Sun today, turned so its middle lies on the middle of the figure as it
    // stands now. Only the shape is compared: from the side the whole figure also moves across the sky.
    const ghosts = ready && f ? f.ghosts.flatMap((n) => scene(ghostSegments(n, eye, ctx.jd, f.nowJd))) : [];
    const marks: number[] = [];
    if (ready && f) {
      const r = MARK_PX / Math.max(ctx.pxPerRad ?? 600, 1);
      for (const n of f.marks) {
        const dirs = figureStarDirs(n, eye, ctx.jd);
        for (let i = 0; i < dirs.length; i += 3) {
          const c = this.toScene({ x: dirs[i]!, y: dirs[i + 1]!, z: dirs[i + 2]! }, ctx);
          // Two directions at right angles to c, for a ring of angular radius r about it.
          const a = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
          let u = [c[1] * a[2]! - c[2] * a[1]!, c[2] * a[0]! - c[0] * a[2]!, c[0] * a[1]! - c[1] * a[0]!];
          const un = Math.hypot(u[0]!, u[1]!, u[2]!);
          u = u.map((x) => x / un);
          const v = [c[1] * u[2]! - c[2] * u[1]!, c[2] * u[0]! - c[0] * u[2]!, c[0] * u[1]! - c[1] * u[0]!];
          const at = (k: number) => {
            const t = (2 * Math.PI * k) / MARK_SIDES;
            return [0, 1, 2].map((j) => c[j]! + r * (Math.cos(t) * u[j]! + Math.sin(t) * v[j]!));
          };
          for (let k = 0; k < MARK_SIDES; k++) marks.push(...at(k), ...at(k + 1));
        }
      }
    }
    for (const [key, pts] of [["lines", lines], ["ghosts", ghosts], ["marks", marks]] as const) {
      const l = this.named[key];
      l.visible = pts.length > 0;
      if (l.visible) l.geometry.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    }
  }

  /**
   * How many of Journey 5's lines (and rings, and of all the stick figures) lie wholly on screen, for the tests: each drawn segment whose two ends
   * are in front of the camera and inside the view. Call after the camera is aimed.
   */
  /** `band`: only what lies between these heights, in the view's own units (−1 bottom, +1 top). */
  figuresOnScreen(band: [number, number] = [-1, 1]): { lines: number; ghosts: number; marks: number; all: number } {
    const out = { lines: 0, ghosts: 0, marks: 0, all: 0 };
    this.camera.updateMatrixWorld();
    const v = new Vector3();
    const inside = (a: ArrayLike<number>, i: number) => {
      v.set(a[i]!, a[i + 1]!, a[i + 2]!).applyMatrix4(this.camera.matrixWorldInverse);
      if (v.z >= 0) return false; // behind the eye
      v.applyMatrix4(this.camera.projectionMatrix);
      return Math.abs(v.x) <= 1 && v.y >= band[0] && v.y <= band[1];
    };
    for (const key of ["lines", "ghosts", "marks"] as const) {
      const l = this.named[key];
      if (!l.visible) continue;
      const a = l.geometry.getAttribute("position").array;
      for (let i = 0; i < a.length; i += 6) if (inside(a, i) && inside(a, i + 3)) out[key]++;
    }
    out.marks = Math.round(out.marks / MARK_SIDES);
    if (this.figureLines?.visible) {
      const a = this.figureLines.geometry.getAttribute("position").array;
      for (let i = 0; i < a.length; i += 6) if (inside(a, i) && inside(a, i + 3)) out.all++;
    }
    return out;
  }

  /** The orbits and planets of the nearest stars that have known planets, while the eye is close enough to see them. */
  private updateExo(ctx: StarsCtx): void {
    const o = ctx.observerPc;
    const eye: [number, number, number] = [o.x, o.y, o.z];
    const seg: number[] = [];
    const dots: number[] = [];
    for (const s of starField.near) {
      const host = exoHostOf(s);
      if (!host) continue;
      const at = starPositionPc(s, ctx.jd);
      if (Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) > orbitsShownWithin(host.planets)) continue;
      for (const p of host.planets) {
        const orbit = exoOrbit(p, at, [0, 0, 0], ctx.jd);
        if (!orbit) continue;
        const dir = (q: ArrayLike<number>, k: number): number[] => {
          let d = { x: q[k]! - eye[0], y: q[k + 1]! - eye[1], z: q[k + 2]! - eye[2] };
          const r = Math.hypot(d.x, d.y, d.z) || 1;
          d = { x: d.x / r, y: d.y / r, z: d.z / r };
          if (ctx.turn) {
            const [x, y, z] = matApply(ctx.turn, [d.x, d.y, d.z]);
            d = { x, y, z };
          }
          if (ctx.enuToEcliptic) d = liftEcliptic(d, ctx.enuToEcliptic);
          return [d.x, d.z, -d.y];
        };
        const n = orbit.points.length / 3;
        for (let k = 0; k < n; k++) seg.push(...dir(orbit.points, k * 3), ...dir(orbit.points, ((k + 1) % n) * 3));
        dots.push(...dir(orbit.planet, 0));
      }
    }
    this.exoShown = seg.length > 0;
    if (!this.exoLines) {
      this.exoLines = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: new Color(...EXO_COLOUR), transparent: true, opacity: 0.7, depthTest: false, depthWrite: false }));
      this.exoLines.frustumCulled = false;
      this.exoPoints = new Points(new BufferGeometry(), new PointsMaterial({ color: new Color(...EXO_COLOUR), size: 5, sizeAttenuation: false, depthTest: false, depthWrite: false }));
      this.exoPoints.frustumCulled = false;
      this.scene.add(this.exoLines, this.exoPoints);
    }
    this.exoLines.visible = this.exoShown;
    this.exoPoints!.visible = this.exoShown;
    if (!this.exoShown) return;
    this.exoLines.geometry.setAttribute("position", new BufferAttribute(new Float32Array(seg), 3));
    this.exoPoints!.geometry.setAttribute("position", new BufferAttribute(new Float32Array(dots), 3));
  }
}
