/**
 * The Milky Way model (ARCHITECTURE 9 and 12.5 U4 item 1; tagged Model): a seeded cloud of light in the GALAXY frame,
 * an exponential disc with four logarithmic arms, a bar and a bulge. No one has seen the Galaxy from outside; the
 * shape is built from measurements made inside it, and the numbers below are round values from Bland-Hawthorn &
 * Gerhard (2016) where they give one. The Sun sits where the frame tree puts it (SPEC-SKY 17, GAL-03).
 */
import { galacticAxesEcl, sunPathInYears, GAL_R0_PC, type Vec3 } from "@khu/sky";

/** Disc scale length (Bland-Hawthorn & Gerhard 2016: 2.6 ± 0.5 kpc). */
export const MW_DISC_SCALE_PC = 2600;
/** Thin-disc scale height (ibid.: 300 ± 50 pc). */
export const MW_DISC_HEIGHT_PC = 300;
/** Bar: half-length and angle to the line from the Sun to the centre (ibid.: about 5 kpc, 28–33°; the long bar 27°). */
export const MW_BAR_HALF_PC = 5000;
export const MW_BAR_ANGLE_DEG = 27;
/** Arms: four logarithmic spirals of this pitch, the Sun between the Sagittarius and the Perseus arm. */
export const MW_ARM_PITCH_DEG = 12;
const ARM_AT_SUN_PC = 7000;
const DISC_EDGE_PC = 16000;
/** Light nearer the eye than this is faded out: up close, the stars layer shows the real stars. */
export const MW_NEAR_FADE_PC: readonly [number, number] = [150, 600];

export type MilkyWay = {
  count: number;
  /** GALAXY frame (J2000 ecliptic axes, origin the centre), parsecs. */
  pos: Float64Array;
  /** 0 disc, 1 bar and bulge, 2 arm. */
  part: Uint8Array;
  colour: Float32Array;
};

/** mulberry32: small, fast, seeded. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Galactic axes (x toward the centre from the Sun, y toward longitude 90°, z the north pole) → GALAXY frame. */
function fromGalactic(g: readonly [number, number, number]): Vec3 {
  const { x, y, z } = galacticAxesEcl();
  return [g[0] * x[0] + g[1] * y[0] + g[2] * z[0], g[0] * x[1] + g[1] * y[1] + g[2] * z[1], g[0] * x[2] + g[1] * y[2] + g[2] * z[2]];
}

/** A GALAXY-frame place in galactic axes about the centre. */
export function galactocentric(p: readonly [number, number, number]): [number, number, number] {
  const { x, y, z } = galacticAxesEcl();
  return [p[0] * x[0] + p[1] * x[1] + p[2] * x[2], p[0] * y[0] + p[1] * y[1] + p[2] * y[2], p[0] * z[0] + p[1] * z[1] + p[2] * z[2]];
}

/** Height above the galactic plane (toward the north galactic pole), parsecs, of a GALAXY-frame place. */
export const heightAbovePlanePc = (p: readonly [number, number, number]): number => galactocentric(p)[2];

/**
 * The Sun's place on its lap, `years` from now (Model; SPEC-SKY 17.2): round the centre at 8,200 pc, toward galactic
 * longitude 90°. The frame tree keeps the Sun fixed; this is what the Galaxy layer draws under deep time.
 */
export function sunInGalaxyAt(years: number): Vec3 {
  const a = (sunPathInYears(years).angleDeg * Math.PI) / 180;
  // At a = 0 the Sun is at (−R0, 0, 0); it moves toward +y.
  return fromGalactic([-GAL_R0_PC * Math.cos(a), GAL_R0_PC * Math.sin(a), 0]);
}

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const laplace = (r: () => number, s: number) => (r() < 0.5 ? 1 : -1) * -s * Math.log(1 - r());

/** `n` particles of equal light, seeded. Disc 45%, arms 35%, bar and bulge 20%. */
export function milkyWay(n: number, seed = 1): MilkyWay {
  const r = rng(seed);
  const pos = new Float64Array(n * 3);
  const part = new Uint8Array(n);
  const colour = new Float32Array(n * 3);
  const k = Math.tan((MW_ARM_PITCH_DEG * Math.PI) / 180);
  const bar = ((180 - MW_BAR_ANGLE_DEG) * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const u = r();
    let g: [number, number, number];
    let c: [number, number, number];
    if (u < 0.2) {
      // Bar (two thirds) and a round bulge.
      if (r() < 0.67) {
        const a = Math.max(-MW_BAR_HALF_PC, Math.min(MW_BAR_HALF_PC, gauss(r) * 1800));
        const b = gauss(r) * 600;
        g = [a * Math.cos(bar) - b * Math.sin(bar), a * Math.sin(bar) + b * Math.cos(bar), gauss(r) * 350];
      } else {
        g = [gauss(r) * 700, gauss(r) * 700, gauss(r) * 500];
      }
      part[i] = 1;
      c = [1.0, 0.82, 0.6];
    } else {
      // Exponential disc: radius from a gamma(2) draw, cut at the edge.
      let rad: number;
      do rad = -MW_DISC_SCALE_PC * Math.log((1 - r()) * (1 - r()));
      while (rad > DISC_EDGE_PC || rad < 2500);
      let phi: number;
      if (u < 0.55) {
        const arm = Math.floor(r() * 4);
        phi = Math.PI + Math.log(rad / ARM_AT_SUN_PC) / k - (arm * Math.PI) / 2 + (gauss(r) * 350) / rad;
        part[i] = 2;
        c = [0.72, 0.82, 1.0];
      } else {
        phi = r() * 2 * Math.PI;
        part[i] = 0;
        c = [1.0, 0.94, 0.85];
      }
      g = [rad * Math.cos(phi), rad * Math.sin(phi), laplace(r, MW_DISC_HEIGHT_PC)];
    }
    const p = fromGalactic(g);
    pos.set(p, i * 3);
    colour.set(c, i * 3);
  }
  return { count: n, pos, part, colour };
}

/** How much light from 0 to 1 a particle at distance `d` pc keeps: faded out up close (MW_NEAR_FADE_PC). */
export function nearFade(d: number): number {
  const [a, b] = MW_NEAR_FADE_PC;
  const t = Math.max(0, Math.min(1, (d - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * The model's light on the sky from `eye` (GALAXY frame), per steradian: within 10° of the galactic equator and beyond
 * 30° of it; within 20° of the centre and of the anticentre. For the tests and the Journey's checks.
 */
export function bandBrightness(mw: MilkyWay, eye: readonly [number, number, number]) {
  const { x, z } = galacticAxesEcl();
  let inBand = 0;
  let offBand = 0;
  let towardCentre = 0;
  let towardAnticentre = 0;
  const c20 = Math.cos((20 * Math.PI) / 180);
  for (let i = 0; i < mw.count; i++) {
    const dx = mw.pos[i * 3]! - eye[0];
    const dy = mw.pos[i * 3 + 1]! - eye[1];
    const dz = mw.pos[i * 3 + 2]! - eye[2];
    const d = Math.hypot(dx, dy, dz);
    const f = nearFade(d) / (d * d);
    if (f === 0) continue;
    const sb = (dx * z[0] + dy * z[1] + dz * z[2]) / d;
    const cx = (dx * x[0] + dy * x[1] + dz * x[2]) / d;
    if (Math.abs(sb) < Math.sin((10 * Math.PI) / 180)) inBand += f;
    else if (Math.abs(sb) > 0.5) offBand += f;
    if (cx > c20) towardCentre += f;
    if (cx < -c20) towardAnticentre += f;
  }
  const cap = 2 * Math.PI * (1 - c20);
  return { inBand: inBand / (4 * Math.PI * Math.sin((10 * Math.PI) / 180)), offBand: offBand / (2 * Math.PI), towardCentre: towardCentre / cap, towardAnticentre: towardAnticentre / cap };
}
