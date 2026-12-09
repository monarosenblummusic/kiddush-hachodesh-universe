/**
 * Layer 6, Cosmic (ARCHITECTURE 4.3, U4): every catalogued galaxy (data/galaxies.ts) as a dot in its direction from
 * the eye, brighter by its Ks from there. Drawn behind the Milky Way. Where the Milky Way hides the sky from home the
 * catalogues have no galaxies, and the app adds none: that stripe is left empty and labelled "Not mapped here".
 */
import { BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene, Vector3 } from "three";
import type { GalaxyFile } from "@khu/catalog";
import { galaxySky, notMappedPlaces, type GalaxySky } from "../../world/galaxySky.ts";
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
  update(f: GalaxyFile | null, eyeMpc: readonly [number, number, number], on: boolean, ids: readonly (string | null)[]): void {
    if (!f || !on) {
      if (this.points) this.points.visible = false;
      this.shown = 0;
      this.labels = [];
      this.redshiftPlaces = false;
      this.sky = null;
      return;
    }
    if (!this.points) this.build(f);
    const key = eyeMpc.map((x) => x.toPrecision(5)).join("|");
    if (key !== this.key || !this.sky) {
      this.key = key;
      const s = (this.sky = galaxySky(f, eyeMpc));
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
        alpha[i] = Math.max(0.12, Math.min(0.9, 0.3 + 0.3 * lift));
        size[i] = Math.max(1.6, Math.min(6, 2 + lift));
      }
      g.getAttribute("position").needsUpdate = true;
      g.getAttribute("aSize").needsUpdate = true;
      g.getAttribute("aAlpha").needsUpdate = true;
      this.redshiftPlaces = Math.hypot(...eyeMpc) > 1;
    }
    this.points!.visible = true;
    this.shown = f.count;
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
  }
}
