/**
 * Layer 5, Galaxy (ARCHITECTURE 4.3, U4): the Milky Way model (world/milkyWay.ts, Model) seen from the observer's true
 * place in GALAXY, drawn as directions behind the stars. From home it is the band on the sky, from outside the disc.
 * Out in the Galaxy it marks home, and under deep time the Sun's place on its lap round the centre (Model).
 */
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineLoop, PerspectiveCamera, Points, Scene, Vector3 } from "three";
import { GAL_R0_PC, galacticAxesEcl } from "@khu/sky";
import { milkyWay, nearFade, sunInGalaxyAt, type MilkyWay } from "../../world/milkyWay.ts";
import { starMaterial } from "../materials/stars.ts";
import { milkyWayMaterial } from "../materials/milkyWay.ts";
import { REMAKE_FRAMES, REMAKE_MS } from "./CosmicLayer.ts";
import type { Tier } from "../tier.ts";
import type { LabelPoint } from "../labels.ts";
import { EYE_BUBBLE_PC } from "../../world/farPlaces.ts";

/** Particles by tier. */
/** ARCHITECTURE 11's tier table: Milky Way particles. */
export const MW_PARTICLES: Record<Tier, number> = { low: 30_000, mid: 100_000, high: 250_000 };
/** Seed of the drawn model: fixed, so every visit sees the same Galaxy. */
export const MW_SEED = 1;
/** Beyond this from the Sun (parsecs) home is marked and the Sun's lap is drawn. */
export const HOME_MARK_FROM_PC = 1000;
const LAP_SIDES = 256;

export type GalaxyCtx = {
  /** The eye in GALAXY, parsecs. */
  eye: readonly [number, number, number];
  /** The faintest magnitude the eye takes in: the glow shows on a dark sky only. */
  limitMag: number;
  tier: Tier;
  deepYears: number;
  /**
   * Whether the glow may be drawn at all. Out past the Sun's 15,000 AU it is; inside the Solar System only standing on
   * a world in Explore or in a Journey that asks for it (overlay `milky-way`). Never in the Calculator (its sky is
   * locked, ARCHITECTURE 3.1) or in the Phase 3 lessons, whose pictures are tested as they are (U4 STATUS, U4-A4).
   */
  allowed: boolean;
  /**
   * Journeys 6 and 7's marks (U4, JOURNEYS 6–7): the galactic equator on the sky, the Galaxy's centre, and the bubble
   * that holds nine in ten of the stars the eye can see (LAD-eye), as three rings round home.
   */
  marks?: { equator?: boolean; centre?: boolean; bubble?: boolean };
};

/** How much of the glow shows for the eye's limit: none in daylight or under a bright Moon, all on a dark night. */
export const glowFor = (limitMag: number): number => Math.max(0, Math.min(1, (limitMag - 4.5) / 1.5));

const toThree = (out: Float32Array, i: number, x: number, y: number, z: number) => {
  out[3 * i] = x;
  out[3 * i + 1] = z;
  out[3 * i + 2] = -y;
};

export class GalaxyLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 0.01, 10);
  private mw: MilkyWay | null = null;
  private points: Points | null = null;
  private lap: LineLoop;
  private home: Points;
  private key = "";
  private lastKey = "";
  private lapKey = "";
  private madeMs = -Infinity;
  private sinceMade = 0;
  /** The particles with light at the last remake, and the eye then (GALAXY, parsecs). */
  private lit: Int32Array = new Int32Array(0);
  private litEye: [number, number, number] = [0, 0, 0];
  private seenKey = "";
  private seenAsked = "";
  private sinceSeen = 0;
  private seen = 0;
  /** Particles drawn with any light in the last update (0: nothing shown). */
  shown = 0;
  /** Home marked and the lap drawn in the last update. */
  homeMarked = false;
  private equator: LineLoop;
  private bubble: LineLoop[];
  private centre: Points;
  /** Which of Journeys 6 and 7's marks were drawn in the last update. */
  marksShown: string[] = [];
  /** The marks' names, placed with the other labels (ui/Labels.tsx). */
  labels: LabelPoint[] = [];

  constructor() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(LAP_SIDES * 3), 3));
    this.lap = new LineLoop(g, new LineBasicMaterial({ color: new Color(0.85, 0.7, 0.35), transparent: true, opacity: 0.5, depthTest: false, depthWrite: false }));
    this.lap.frustumCulled = false;
    this.lap.visible = false;
    this.scene.add(this.lap);
    const h = new BufferGeometry();
    h.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
    h.setAttribute("aColor", new BufferAttribute(new Float32Array([1, 0.85, 0.4]), 3));
    h.setAttribute("aSize", new BufferAttribute(new Float32Array([9]), 1));
    h.setAttribute("aAlpha", new BufferAttribute(new Float32Array([1]), 1));
    this.home = new Points(h, starMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    this.home.frustumCulled = false;
    this.home.visible = false;
    this.scene.add(this.home);
    const ring = (rgb: [number, number, number], opacity: number) => {
      const r = new BufferGeometry();
      r.setAttribute("position", new BufferAttribute(new Float32Array(LAP_SIDES * 3), 3));
      const l = new LineLoop(r, new LineBasicMaterial({ color: new Color(...rgb), transparent: true, opacity, depthTest: false, depthWrite: false }));
      l.frustumCulled = false;
      l.visible = false;
      this.scene.add(l);
      return l;
    };
    this.equator = ring([0.55, 0.75, 1], 0.55);
    this.bubble = [ring([0.6, 1, 0.75], 0.7), ring([0.6, 1, 0.75], 0.45), ring([0.6, 1, 0.75], 0.45)];
    const c = new BufferGeometry();
    c.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
    c.setAttribute("aColor", new BufferAttribute(new Float32Array([1, 0.6, 0.9]), 3));
    c.setAttribute("aSize", new BufferAttribute(new Float32Array([11]), 1));
    c.setAttribute("aAlpha", new BufferAttribute(new Float32Array([1]), 1));
    this.centre = new Points(c, starMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    this.centre.frustumCulled = false;
    this.centre.visible = false;
    this.scene.add(this.centre);
  }

  /** Journeys 6 and 7's marks, seen from the eye (GALAXY, parsecs). */
  private drawMarks(ctx: GalaxyCtx): void {
    const m = ctx.marks ?? {};
    const e = ctx.eye;
    const { x, y, z } = galacticAxesEcl();
    const shown: string[] = [];
    const labels: LabelPoint[] = [];
    const dirTo = (p: readonly number[]): [number, number, number] => {
      const dx = p[0]! - e[0];
      const dy = p[1]! - e[1];
      const dz = p[2]! - e[2];
      const d = Math.hypot(dx, dy, dz) || 1;
      return [dx / d, dy / d, dz / d];
    };
    const at = (u: readonly number[]) => ({ x: u[0]!, y: u[2]!, z: -u[1]! });
    // The galactic equator: the directions along the Galaxy's plane (b = 0), as seen from home.
    this.equator.visible = m.equator === true;
    if (m.equator) {
      const a = this.equator.geometry.getAttribute("position").array as Float32Array;
      for (let k = 0; k < LAP_SIDES; k++) {
        const t = (2 * Math.PI * k) / LAP_SIDES;
        toThree(a, k, Math.cos(t) * x[0] + Math.sin(t) * y[0], Math.cos(t) * x[1] + Math.sin(t) * y[1], Math.cos(t) * x[2] + Math.sin(t) * y[2]);
      }
      this.equator.geometry.getAttribute("position").needsUpdate = true;
      shown.push("equator");
    }
    // The centre: the GALAXY frame's origin (SPEC-SKY 17).
    this.centre.visible = m.centre === true;
    if (m.centre) {
      const u = dirTo([0, 0, 0]);
      toThree(this.centre.geometry.getAttribute("position").array as Float32Array, 0, u[0], u[1], u[2]);
      this.centre.geometry.getAttribute("position").needsUpdate = true;
      const p = at(u);
      labels.push({ id: "zone.galacticCentre", position: new Vector3(p.x, p.y, p.z), alpha: 0.9 });
      shown.push("centre");
    }
    // The bubble: three rings of radius LAD-eye round the Sun, in the Galaxy's plane and across it.
    const sun = sunInGalaxyAt(ctx.deepYears);
    const planes: [readonly number[], readonly number[]][] = [
      [x, y],
      [x, z],
      [y, z],
    ];
    this.bubble.forEach((ring, j) => {
      ring.visible = m.bubble === true;
      if (!m.bubble) return;
      const [u, v] = planes[j]!;
      const a = ring.geometry.getAttribute("position").array as Float32Array;
      for (let k = 0; k < LAP_SIDES; k++) {
        const t = (2 * Math.PI * k) / LAP_SIDES;
        const c = EYE_BUBBLE_PC * Math.cos(t);
        const s = EYE_BUBBLE_PC * Math.sin(t);
        const d = dirTo([sun[0] + c * u[0]! + s * v[0]!, sun[1] + c * u[1]! + s * v[1]!, sun[2] + c * u[2]! + s * v[2]!]);
        toThree(a, k, d[0], d[1], d[2]);
      }
      ring.geometry.getAttribute("position").needsUpdate = true;
    });
    if (m.bubble) {
      const p = at(dirTo([sun[0] + EYE_BUBBLE_PC * z[0], sun[1] + EYE_BUBBLE_PC * z[1], sun[2] + EYE_BUBBLE_PC * z[2]]));
      labels.push({ id: "zone.eyeBubble", position: new Vector3(p.x, p.y, p.z), alpha: 0.9 });
      shown.push("bubble");
    }
    this.marksShown = shown;
    this.labels = labels;
  }

  private build(n: number): void {
    this.mw = milkyWay(n, MW_SEED);
    if (this.points) {
      this.scene.remove(this.points);
      this.points.geometry.dispose();
    }
    // Each particle's place in GALAXY (three's axes, parsecs) is fixed in the buffer; the GPU turns it into a
    // direction and a brightness from the eye every frame (U4: no per-frame work on the CPU while the eye moves).
    const g = new BufferGeometry();
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) toThree(pos, i, this.mw.pos[3 * i]!, this.mw.pos[3 * i + 1]!, this.mw.pos[3 * i + 2]!);
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aColor", new BufferAttribute(new Float32Array(this.mw.colour), 3));
    this.points = new Points(g, milkyWayMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.key = "";
  }

  /**
   * The CPU's part, remade only now and then: the eye adapts to the Galaxy's own light (a particle of the median
   * brightness is drawn at alpha 0.18, the rest by the square root of their light, so the far band still shows from
   * inside), and how many particles show (for the HUD's honesty list and the tests).
   */
  private remake(e: readonly [number, number, number], glow: number): void {
    const mw = this.mw!;
    const n = mw.count;
    const flux = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const dx = mw.pos[3 * i]! - e[0];
      const dy = mw.pos[3 * i + 1]! - e[1];
      const dz = mw.pos[3 * i + 2]! - e[2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      flux[i] = nearFade(d) / (d * d);
    }
    const sample = Array.from(flux.filter((f, i) => i % 7 === 0 && f > 0)).sort((a, b) => a - b);
    const ref = sample[Math.floor(sample.length / 2)] || 1;
    let shown = 0;
    const lit = new Int32Array(n);
    for (let i = 0; i < n; i++) if (glow * Math.min(0.7, 0.18 * Math.sqrt(flux[i]! / ref)) > 0.004) lit[shown++] = i;
    this.shown = shown;
    this.lit = lit.subarray(0, shown);
    this.litEye = [e[0], e[1], e[2]];
    this.seenKey = "";
    const u = (this.points!.material as ReturnType<typeof milkyWayMaterial>).uniforms;
    u.uRef!.value = ref;
    this.madeMs = typeof performance === "undefined" ? Date.now() : performance.now();
    this.sinceMade = 0;
  }

  /** The canvas's own pixel ratio (the tier's cap), for every point material of the layer. */
  setPixelRatio(r: number): void {
    this.scene.traverse((o) => {
      const m = (o as { material?: unknown }).material as { uniforms?: Record<string, { value: unknown }> } | undefined;
      if (m?.uniforms?.uPixelRatio) m.uniforms.uPixelRatio.value = r;
    });
  }

  /**
   * How many lit particles lie in the camera's view (U4 audit S2: the honesty list names the Milky Way only where it
   * is on screen). Counted again when the view or the picture changes.
   */
  seenCount(): number {
    if (this.shown === 0 || !this.mw || !this.points?.visible) return 0;
    const c = this.camera;
    const q = c.quaternion;
    const key = [q.x, q.y, q.z, q.w].map((v) => v.toFixed(3)).join("|") + `|${c.fov.toFixed(2)}|${c.aspect.toFixed(3)}|${this.madeMs}`;
    if (key === this.seenKey) return this.seen;
    // While the view turns, counted again only every REMAKE_FRAMES frames; at once when it stops.
    const moving = key !== this.seenAsked && this.seenKey !== "";
    this.seenAsked = key;
    if (moving && ++this.sinceSeen < REMAKE_FRAMES) return this.seen;
    this.sinceSeen = 0;
    this.seenKey = key;
    const inv = q.clone().invert();
    const ty = Math.tan((c.fov * Math.PI) / 360);
    const tx = ty * c.aspect;
    const v = new Vector3();
    const p = this.mw.pos;
    const [ex, ey, ez] = this.litEye;
    let n = 0;
    for (const i of this.lit) {
      // GALAXY (ecliptic axes) to three's: (x, z, −y); then into the camera's frame.
      v.set(p[3 * i]! - ex, p[3 * i + 2]! - ez, -(p[3 * i + 1]! - ey)).applyQuaternion(inv);
      if (v.z >= 0) continue;
      if (Math.abs(v.x) <= -v.z * tx && Math.abs(v.y) <= -v.z * ty) n++;
    }
    this.seen = n;
    return n;
  }

  update(ctx: GalaxyCtx): void {
    const n = MW_PARTICLES[ctx.tier];
    const glow = ctx.allowed ? glowFor(ctx.limitMag) : 0;
    const e = ctx.eye;
    this.drawMarks(ctx);
    if (!this.mw || this.mw.count !== n) this.build(n);
    const u = (this.points!.material as ReturnType<typeof milkyWayMaterial>).uniforms;
    (u.uEye!.value as Vector3).set(e[0], e[2], -e[1]);
    u.uGlow!.value = glow;
    // Remade at once when the eye is at rest, else at most every REMAKE_MS and REMAKE_FRAMES while it moves.
    const key = [e[0].toPrecision(5), e[1].toPrecision(5), e[2].toPrecision(5), glow.toFixed(2), n].join("|");
    const now = typeof performance === "undefined" ? Date.now() : performance.now();
    this.sinceMade++;
    if (key !== this.key && (key === this.lastKey || this.madeMs === -Infinity || (now - this.madeMs >= REMAKE_MS && this.sinceMade >= REMAKE_FRAMES))) {
      this.key = key;
      this.remake(e, glow);
    }
    this.lastKey = key;
    this.points!.visible = this.shown > 0;
    const lapKey = [e[0].toPrecision(5), e[1].toPrecision(5), e[2].toPrecision(5), ctx.allowed, ctx.deepYears].join("|");
    if (lapKey === this.lapKey) return;
    this.lapKey = lapKey;

    // Home, and the Sun's lap round the centre, once the eye is out in the Galaxy.
    const sun = sunInGalaxyAt(ctx.deepYears);
    const far = Math.hypot(sun[0] - e[0], sun[1] - e[1], sun[2] - e[2]) > HOME_MARK_FROM_PC;
    this.homeMarked = far && ctx.allowed;
    this.home.visible = this.homeMarked;
    this.lap.visible = this.homeMarked;
    if (far) {
      const hp = this.home.geometry.getAttribute("position").array as Float32Array;
      const d = Math.hypot(sun[0] - e[0], sun[1] - e[1], sun[2] - e[2]);
      toThree(hp, 0, (sun[0] - e[0]) / d, (sun[1] - e[1]) / d, (sun[2] - e[2]) / d);
      this.home.geometry.getAttribute("position").needsUpdate = true;
      const { x, y } = galacticAxesEcl();
      const lp = this.lap.geometry.getAttribute("position").array as Float32Array;
      for (let k = 0; k < LAP_SIDES; k++) {
        const a = (2 * Math.PI * k) / LAP_SIDES;
        const c = -GAL_R0_PC * Math.cos(a);
        const s = GAL_R0_PC * Math.sin(a);
        const px = c * x[0] + s * y[0] - e[0];
        const py = c * x[1] + s * y[1] - e[1];
        const pz = c * x[2] + s * y[2] - e[2];
        const dd = Math.hypot(px, py, pz) || 1;
        toThree(lp, k, px / dd, py / dd, pz / dd);
      }
      this.lap.geometry.getAttribute("position").needsUpdate = true;
    }
  }
}
