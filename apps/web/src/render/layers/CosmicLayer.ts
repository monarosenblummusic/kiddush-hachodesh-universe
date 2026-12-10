/**
 * Layer 6, Cosmic (ARCHITECTURE 4.3, U4): every catalogued galaxy (data/galaxies.ts) as a dot in its direction from
 * the eye, brighter by its Ks from there. Drawn behind the Milky Way. Where the Milky Way hides the sky from home the
 * catalogues have no galaxies, and the app adds none: that stripe is left empty and labelled "Not mapped here".
 */
import { BufferAttribute, BufferGeometry, LineBasicMaterial, LineLoop, PerspectiveCamera, Points, Scene, Vector3 } from "three";
import type { GalaxyFile } from "@khu/catalog";
import { galacticAxesEcl } from "@khu/sky";
import { GALAXIES_DRAWN, TYPICAL_ABS_K, brightestCut, galaxySky, notMappedPlaces, universeEdge, type GalaxySky } from "../../world/galaxySky.ts";
import type { Tier } from "../tier.ts";
import { galaxyMaterial } from "../materials/galaxies.ts";
import type { LabelPoint } from "../labels.ts";

/** While the eye moves, the CPU's picture of the map is remade at most this often, milliseconds. */
export const REMAKE_MS = 250;
/** …and at most every this many frames, so that on a slow machine the remake does not come every frame (GitHub phone run). */
export const REMAKE_FRAMES = 8;

/** Local Group galaxies named on the map (their labels are `galaxy.<name>`). */
export const NAMED_GALAXIES = ["Andromeda", "Triangulum", "LMC", "SMC"] as const;

export class CosmicLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 0.01, 10);
  private points: Points | null = null;
  private key = "";
  sky: GalaxySky | null = null;
  shown = 0;
  labels: LabelPoint[] = [];
  /** Whether a galaxy placed by its redshift was drawn away from home (its place there is a Model). */
  redshiftPlaces = false;
  /** Whether the edge of the observable universe is drawn (from outside it: a Model, LAD-universe). */
  edgeShown = false;
  private drawn = 0;
  private edge: LineLoop | null = null;
  private file: GalaxyFile | null = null;
  private eye: readonly [number, number, number] = [0, 0, 0];
  private tier: Tier = "high";
  /** When the CPU's picture of the map (the sky for picking, the tier's cut, the brightness scale) was last made. */
  private madeMs = -Infinity;
  private sinceMade = 0;
  private lastKey = "";
  private all: { pos: Float32Array; k: Float32Array; col: Float32Array } | null = null;
  private namedFor: readonly (string | null)[] | null = null;
  private named: (readonly [string, number])[] = [];

  /** The outline of the edge of the observable universe, from outside it (U4); hidden from inside. */
  private drawEdge(eyeMpc: readonly [number, number, number]): void {
    const e = universeEdge(eyeMpc);
    this.edgeShown = e !== null;
    if (!e) {
      if (this.edge) this.edge.visible = false;
      return;
    }
    const N = 256;
    if (!this.edge) {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(N * 3), 3));
      this.edge = new LineLoop(g, new LineBasicMaterial({ color: 0xc8b48a, transparent: true, opacity: 0.55, depthWrite: false }));
      this.edge.frustumCulled = false;
      this.scene.add(this.edge);
    }
    const [cx, cy, cz] = e.centre;
    // Two directions square to the centre's, then the ring at angle a about it (ecliptic axes, drawn as three's).
    const ax = Math.abs(cz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let u = [cy * ax[2]! - cz * ax[1]!, cz * ax[0]! - cx * ax[2]!, cx * ax[1]! - cy * ax[0]!];
    const un = Math.hypot(u[0]!, u[1]!, u[2]!);
    u = u.map((x) => x / un);
    const v = [cy * u[2]! - cz * u[1]!, cz * u[0]! - cx * u[2]!, cx * u[1]! - cy * u[0]!];
    const ca = Math.cos(e.angleRad);
    const sa = Math.sin(e.angleRad);
    const pos = this.edge.geometry.getAttribute("position").array as Float32Array;
    for (let k = 0; k < N; k++) {
      const f = (2 * Math.PI * k) / N;
      const d = [0, 1, 2].map((j) => ca * e.centre[j]! + sa * (Math.cos(f) * u[j]! + Math.sin(f) * v[j]!));
      pos.set([d[0]!, d[2]!, -d[1]!], k * 3);
    }
    this.edge.geometry.getAttribute("position").needsUpdate = true;
    this.edge.visible = true;
    // Its name sits on the outline toward ecliptic north, which is up on the screen in Orbit (u when the centre is the pole).
    const zc = e.centre[2];
    const t = [-zc * cx, -zc * cy, 1 - zc * cz];
    const tn = Math.hypot(t[0]!, t[1]!, t[2]!);
    const top = tn > 1e-6 ? t.map((x) => x / tn) : u;
    const at = [0, 1, 2].map((j) => ca * e.centre[j]! + sa * top[j]!);
    this.labels.push({ id: "zone.edge", position: new Vector3(at[0]!, at[2]!, -at[1]!), alpha: 0.85 });
  }

  private build(f: GalaxyFile): void {
    const g = new BufferGeometry();
    const n = f.count;
    // Each galaxy's place from the Sun (three's axes, Mpc), its Ks from the Sun and its distance from the Sun: the
    // GPU turns them into a direction and a brightness from the eye every frame (U4: no per-frame work on the CPU).
    const pos = new Float32Array(n * 3);
    const k = new Float32Array(n);
    const dSun = new Float32Array(n);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = f.pos[i * 3]!;
      const y = f.pos[i * 3 + 1]!;
      const z = f.pos[i * 3 + 2]!;
      pos[i * 3] = x;
      pos[i * 3 + 1] = z;
      pos[i * 3 + 2] = -y;
      dSun[i] = Math.hypot(x, y, z);
      // Ks from the eye = this + 5 log10(distance from the eye): Ks − 5 log10(distance from the Sun), or for a galaxy
      // with no Ks a typical bright one (galaxySky.ts TYPICAL_ABS_K) at 10 pc: M − 5 + 5 log10(10⁶ pc per Mpc).
      k[i] = Number.isNaN(f.kmag[i]!) ? TYPICAL_ABS_K - 5 + 30 : f.kmag[i]! - 5 * Math.log10(dSun[i]!);
      col.set(f.source(i) === "localGroup" ? [1, 0.9, 0.75] : [0.85, 0.88, 1], i * 3);
    }
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aColor", new BufferAttribute(col, 3));
    g.setAttribute("aK", new BufferAttribute(k, 1));
    // Only the galaxies the tier draws are sent to the GPU: the buffers are reordered with the CPU's picture
    // (freshSky), those to draw first, and the draw range ends with them. The file's own order is kept here.
    this.all = { pos: pos.slice(), k: k.slice(), col: col.slice() };
    g.setDrawRange(0, 0);
    this.points = new Points(g, galaxyMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  /**
   * The CPU's picture of the map for the eye now: every galaxy's direction and Ks from the eye (for picking and the
   * card), the tier's cut (ARCHITECTURE 11: the brightest from the eye are drawn, and only they can be picked) and
   * the brightness scale (the median galaxy from here is drawn faint, ten times brighter is full).
   */
  freshSky(): GalaxySky | null {
    if (!this.file || !this.points) return this.sky;
    const key = this.eye.map((x) => x.toPrecision(5)).join("|") + this.tier;
    if (key === this.key && this.sky) return this.sky;
    this.key = key;
    const f = this.file;
    const s = (this.sky = galaxySky(f, this.eye));
    s.maxK = brightestCut(s.kEye, GALAXIES_DRAWN[this.tier]);
    const sorted = Array.from(s.kEye.filter((_, i) => i % 11 === 0)).sort((a, b) => a - b);
    const kMid = sorted[Math.floor(sorted.length / 2)] ?? 10;
    // Those drawn now, and those up to half a magnitude fainter, so a galaxy brightening as the eye
    // moves between remakes is already there (the shader still cuts at uMaxK).
    const g = this.points.geometry;
    const pos = g.getAttribute("position").array as Float32Array;
    const kk = g.getAttribute("aK").array as Float32Array;
    const col = g.getAttribute("aColor").array as Float32Array;
    const all = this.all!;
    let drawn = 0;
    let listed = 0;
    for (let i = 0; i < f.count; i++) {
      const k = s.kEye[i]!;
      if (k <= s.maxK) drawn++;
      if (k > s.maxK + 0.5) continue;
      pos[3 * listed] = all.pos[3 * i]!;
      pos[3 * listed + 1] = all.pos[3 * i + 1]!;
      pos[3 * listed + 2] = all.pos[3 * i + 2]!;
      col[3 * listed] = all.col[3 * i]!;
      col[3 * listed + 1] = all.col[3 * i + 1]!;
      col[3 * listed + 2] = all.col[3 * i + 2]!;
      kk[listed++] = all.k[i]!;
    }
    for (const name of ["position", "aK", "aColor"]) g.getAttribute(name).needsUpdate = true;
    g.setDrawRange(0, listed);
    this.drawn = drawn;
    const u = (this.points.material as ReturnType<typeof galaxyMaterial>).uniforms;
    u.uMaxK!.value = Number.isFinite(s.maxK) ? s.maxK : 1e9;
    u.uKMid!.value = kMid;
    this.madeMs = typeof performance === "undefined" ? Date.now() : performance.now();
    this.sinceMade = 0;
    return s;
  }

  /** The canvas's own pixel ratio (the tier's cap), for every point material of the layer. */
  setPixelRatio(r: number): void {
    this.scene.traverse((o) => {
      const m = (o as { material?: unknown }).material as { uniforms?: Record<string, { value: unknown }> } | undefined;
      if (m?.uniforms?.uPixelRatio) m.uniforms.uPixelRatio.value = r;
    });
  }

  /**
   * For the tests (U4 audit B2): the Galaxy's north pole in the view's axes (x right, y up, z toward the viewer), the
   * tangent of half the view's height and its aspect, so a test can tell each pixel's galactic latitude.
   */
  stripePole(): [number, number, number, number, number] {
    this.camera.updateMatrixWorld();
    const z = galacticAxesEcl().z as unknown as [number, number, number];
    const v = new Vector3(z[0], z[2], -z[1]).transformDirection(this.camera.matrixWorldInverse);
    return [v.x, v.y, v.z, Math.tan((this.camera.fov * Math.PI) / 360), this.camera.aspect];
  }

  /** `eyeMpc`: the eye from the Sun, J2000 ecliptic, megaparsecs. `on`: whether the map is wanted at all. */
  update(f: GalaxyFile | null, eyeMpc: readonly [number, number, number], on: boolean, ids: readonly (string | null)[], tier: Tier = "high", featured = 0): void {
    if (!f || !on) {
      if (this.points) this.points.visible = false;
      this.shown = 0;
      this.labels = [];
      this.redshiftPlaces = false;
      this.sky = null;
      this.edgeShown = false;
      if (this.edge) this.edge.visible = false;
      return;
    }
    if (!this.points) this.build(f);
    this.file = f;
    this.eye = eyeMpc;
    this.tier = tier;
    // The eye, for the GPU, every frame.
    const u = (this.points!.material as ReturnType<typeof galaxyMaterial>).uniforms;
    (u.uEye!.value as Vector3).set(eyeMpc[0], eyeMpc[2], -eyeMpc[1]);
    // `featured`: 0, or the blots' size for this screen (a Journey's "galaxies" overlay, U4 audit B2).
    u.uFeature!.value = featured > 0 ? 1 : 0;
    u.uFeatureScale!.value = featured > 0 ? featured : 1;
    // The CPU's picture follows: at once when the eye is at rest, else at most every REMAKE_MS and REMAKE_FRAMES while it moves (the
    // cut and the brightness scale change slowly; a tap remakes it first, Sky.tsx).
    const key = eyeMpc.map((x) => x.toPrecision(5)).join("|") + tier;
    const now = typeof performance === "undefined" ? Date.now() : performance.now();
    this.sinceMade++;
    if (!this.sky || key === this.lastKey || (now - this.madeMs >= REMAKE_MS && this.sinceMade >= REMAKE_FRAMES)) this.freshSky();
    this.lastKey = key;
    this.redshiftPlaces = Math.hypot(...eyeMpc) > 1;
    this.points!.visible = true;
    this.shown = this.drawn;
    // Names: the stripe, twice, and the Local Group galaxies we name.
    const three = (v: readonly [number, number, number]) => {
      const d = Math.hypot(v[0], v[1], v[2]) || 1;
      return new Vector3(v[0] / d, v[2] / d, -v[1] / d);
    };
    this.labels = notMappedPlaces().map((p, k) => ({ id: k === 0 ? "zone.notMapped" : "zone.notMapped2", position: three([p[0] - eyeMpc[0], p[1] - eyeMpc[1], p[2] - eyeMpc[2]]), alpha: 0.8 }));
    if (ids !== this.namedFor) {
      this.namedFor = ids;
      this.named = NAMED_GALAXIES.map((name) => [name, ids.indexOf(name)] as const);
    }
    for (const [name, i] of this.named) {
      if (i < 0) continue;
      this.labels.push({ id: `galaxy.${name}`, position: three([f.pos[i * 3]! - eyeMpc[0], f.pos[i * 3 + 1]! - eyeMpc[1], f.pos[i * 3 + 2]! - eyeMpc[2]]), alpha: 0.85 });
    }
    this.drawEdge(eyeMpc);
  }
}
