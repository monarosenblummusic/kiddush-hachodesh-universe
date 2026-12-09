/**
 * Layer 6, Cosmic (ARCHITECTURE 4.3, U4): every catalogued galaxy (data/galaxies.ts) as a dot in its direction from
 * the eye, brighter by its Ks from there. Drawn behind the Milky Way. Where the Milky Way hides the sky from home the
 * catalogues have no galaxies, and the app adds none: that stripe is left empty and labelled "Not mapped here".
 */
import { BufferAttribute, BufferGeometry, LineBasicMaterial, LineLoop, PerspectiveCamera, Points, Scene, Vector3 } from "three";
import type { GalaxyFile } from "@khu/catalog";
import { GALAXIES_DRAWN, brightestCut, galaxySky, notMappedPlaces, universeEdge, type GalaxySky } from "../../world/galaxySky.ts";
import type { Tier } from "../tier.ts";
import { starMaterial } from "../materials/stars.ts";
import type { LabelPoint } from "../labels.ts";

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
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set(f.source(i) === "localGroup" ? [1, 0.9, 0.75] : [0.85, 0.88, 1], i * 3);
    g.setAttribute("aColor", new BufferAttribute(col, 3));
    g.setAttribute("aSize", new BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("aAlpha", new BufferAttribute(new Float32Array(n), 1));
    this.points = new Points(g, starMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  /** `eyeMpc`: the eye from the Sun, J2000 ecliptic, megaparsecs. `on`: whether the map is wanted at all. */
  update(f: GalaxyFile | null, eyeMpc: readonly [number, number, number], on: boolean, ids: readonly (string | null)[], tier: Tier = "high"): void {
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
    const key = eyeMpc.map((x) => x.toPrecision(5)).join("|") + tier;
    if (key !== this.key || !this.sky) {
      this.key = key;
      const s = (this.sky = galaxySky(f, eyeMpc));
      // The tier's cap (ARCHITECTURE 11): the brightest from the eye are drawn, and only they can be picked.
      s.maxK = brightestCut(s.kEye, GALAXIES_DRAWN[tier]);
      let drawn = 0;
      const g = this.points!.geometry;
      const pos = g.getAttribute("position").array as Float32Array;
      const size = g.getAttribute("aSize").array as Float32Array;
      const alpha = g.getAttribute("aAlpha").array as Float32Array;
      // The map's own brightness scale: the median galaxy from here is drawn faint, ten times brighter is full.
      const sorted = Array.from(s.kEye.filter((_, i) => i % 11 === 0)).sort((a, b) => a - b);
      const kMid = sorted[Math.floor(sorted.length / 2)] ?? 10;
      for (let i = 0; i < f.count; i++) {
        pos[3 * i] = s.dir[3 * i]!;
        pos[3 * i + 1] = s.dir[3 * i + 2]!;
        pos[3 * i + 2] = -s.dir[3 * i + 1]!;
        const lift = (kMid - s.kEye[i]!) / 2.5;
        const on = s.kEye[i]! <= s.maxK;
        if (on) drawn++;
        alpha[i] = on ? Math.max(0.12, Math.min(0.9, 0.3 + 0.3 * lift)) : 0;
        size[i] = on ? Math.max(1.6, Math.min(6, 2 + lift)) : 0;
      }
      this.drawn = drawn;
      g.getAttribute("position").needsUpdate = true;
      g.getAttribute("aSize").needsUpdate = true;
      g.getAttribute("aAlpha").needsUpdate = true;
      this.redshiftPlaces = Math.hypot(...eyeMpc) > 1;
    }
    this.points!.visible = true;
    this.shown = this.drawn;
    // Names: the stripe, twice, and the Local Group galaxies we name.
    const three = (v: readonly [number, number, number]) => {
      const d = Math.hypot(v[0], v[1], v[2]) || 1;
      return new Vector3(v[0] / d, v[2] / d, -v[1] / d);
    };
    this.labels = notMappedPlaces().map((p, k) => ({ id: k === 0 ? "zone.notMapped" : "zone.notMapped2", position: three([p[0] - eyeMpc[0], p[1] - eyeMpc[1], p[2] - eyeMpc[2]]), alpha: 0.8 }));
    for (const name of NAMED_GALAXIES) {
      const i = ids.indexOf(name);
      if (i < 0) continue;
      this.labels.push({ id: `galaxy.${name}`, position: three([f.pos[i * 3]! - eyeMpc[0], f.pos[i * 3 + 1]! - eyeMpc[1], f.pos[i * 3 + 2]! - eyeMpc[2]]), alpha: 0.85 });
    }
    this.drawEdge(eyeMpc);
  }
}
