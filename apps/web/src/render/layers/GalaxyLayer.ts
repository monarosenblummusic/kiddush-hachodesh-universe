/**
 * Layer 5, Galaxy (ARCHITECTURE 4.3, U4): the Milky Way model (world/milkyWay.ts, Model) seen from the observer's true
 * place in GALAXY, drawn as directions behind the stars. From home it is the band on the sky, from outside the disc.
 * Out in the Galaxy it marks home, and under deep time the Sun's place on its lap round the centre (Model).
 */
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineLoop, PerspectiveCamera, Points, Scene } from "three";
import { GAL_R0_PC, galacticAxesEcl } from "@khu/sky";
import { milkyWay, nearFade, sunInGalaxyAt, type MilkyWay } from "../../world/milkyWay.ts";
import { starMaterial } from "../materials/stars.ts";
import type { Tier } from "../tier.ts";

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
  /** Particles drawn with any light in the last update (0: nothing shown). */
  shown = 0;
  /** Home marked and the lap drawn in the last update. */
  homeMarked = false;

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
  }

  private build(n: number): void {
    this.mw = milkyWay(n, MW_SEED);
    if (this.points) {
      this.scene.remove(this.points);
      this.points.geometry.dispose();
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aColor", new BufferAttribute(new Float32Array(this.mw.colour), 3));
    g.setAttribute("aSize", new BufferAttribute(new Float32Array(n).fill(2.2), 1));
    g.setAttribute("aAlpha", new BufferAttribute(new Float32Array(n), 1));
    this.points = new Points(g, starMaterial(typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  update(ctx: GalaxyCtx): void {
    const n = MW_PARTICLES[ctx.tier];
    const glow = ctx.allowed ? glowFor(ctx.limitMag) : 0;
    const e = ctx.eye;
    const key = [e[0].toPrecision(5), e[1].toPrecision(5), e[2].toPrecision(5), glow.toFixed(2), n, ctx.deepYears].join("|");
    if (key === this.key) return;
    this.key = key;
    if (!this.mw || this.mw.count !== n) this.build(n);
    const mw = this.mw!;
    const g = this.points!.geometry;
    const pos = g.getAttribute("position").array as Float32Array;
    const alpha = g.getAttribute("aAlpha").array as Float32Array;
    const flux = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const dx = mw.pos[3 * i]! - e[0];
      const dy = mw.pos[3 * i + 1]! - e[1];
      const dz = mw.pos[3 * i + 2]! - e[2];
      const d = Math.hypot(dx, dy, dz) || 1;
      toThree(pos, i, dx / d, dy / d, dz / d);
      flux[i] = nearFade(d) / (d * d);
    }
    // The eye adapts to the Galaxy's own light: a particle of the median brightness is drawn at alpha 0.18, the
    // rest by the square root of their light, so the far band still shows from inside.
    const sample = Array.from(flux.filter((f, i) => i % 7 === 0 && f > 0)).sort((a, b) => a - b);
    const ref = sample[Math.floor(sample.length / 2)] || 1;
    let shown = 0;
    for (let i = 0; i < n; i++) {
      const a = glow * Math.min(0.7, 0.18 * Math.sqrt(flux[i]! / ref));
      alpha[i] = a;
      if (a > 0.004) shown++;
    }
    this.shown = shown;
    this.points!.visible = shown > 0;
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("aAlpha").needsUpdate = true;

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
