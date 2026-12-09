/**
 * `scattering` (ARCHITECTURE 5.6): the Earth's air on the CPU, by the method of Hillaire (2020). Air (Rayleigh) and
 * haze (Mie) scatter sunlight, ozone absorbs it; light scattered more than once is Hillaire's approximation, a
 * geometric series over a uniform phase. Pure functions: no three, no DOM. The GLSL in render/materials/atmosphere.ts
 * is the same arithmetic on the GPU; these functions are what the tests check and what the eye uses.
 *
 * Units: kilometres for the air, heights above the ground; radiance per lux of sunlight, so multiplying by the
 * sunlight in lux gives cd/m². Three channels, red, green and blue, as in the source (680, 550 and 440 nm).
 * Directions are in east-north-up axes.
 */
import type { Vec3 } from "@khu/frames";
import { magnitudeToLux, sunMagnitude } from "@khu/sky";
import type { Atmosphere, Rgb } from "./sky.ts";

/**
 * The Earth's air. Source: Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique",
 * Computer Graphics Forum 39(4), 2020, doi 10.1111/cgf.14050; values as in its reference code (`SetupEarthAtmosphere`,
 * github.com/sebh/UnrealEngineSkyAtmosphere, MIT, read 9 December 2026), after Bruneton (2017).
 */
export const EARTH_AIR = {
  bottomKm: 6360,
  topKm: 6460,
  rayleighPerKm: [0.005802, 0.013558, 0.0331] as Rgb,
  rayleighScaleKm: 8,
  mieScatteringPerKm: 0.003996,
  mieExtinctionPerKm: 0.00444,
  mieScaleKm: 1.2,
  mieG: 0.8,
  ozonePerKm: [0.00065, 0.001881, 0.000085] as Rgb,
  /** Ozone: rising from 10 km to a peak at 25 km, gone by 40 km. */
  ozone: { from: 10, peak: 25, to: 40 },
  groundAlbedo: 0,
} as const;

const A = EARTH_AIR;
const PI = Math.PI;
const UNIFORM_PHASE = 1 / (4 * PI);

/** How much air, haze and ozone there is at a height, relative to their reference amounts. */
export function densities(hKm: number): { rayleigh: number; mie: number; ozone: number } {
  const o = A.ozone;
  const ozone = hKm <= o.from || hKm >= o.to ? 0 : hKm < o.peak ? (hKm - o.from) / (o.peak - o.from) : (o.to - hKm) / (o.to - o.peak);
  return { rayleigh: Math.exp(-hKm / A.rayleighScaleKm), mie: Math.exp(-hKm / A.mieScaleKm), ozone };
}

type Medium = { scattering: Rgb; extinction: Rgb; rayleigh: Rgb; mie: number };
function medium(hKm: number): Medium {
  const d = densities(hKm);
  const rayleigh: Rgb = [A.rayleighPerKm[0] * d.rayleigh, A.rayleighPerKm[1] * d.rayleigh, A.rayleighPerKm[2] * d.rayleigh];
  const mie = A.mieScatteringPerKm * d.mie;
  const mieExt = A.mieExtinctionPerKm * d.mie;
  return {
    rayleigh,
    mie,
    scattering: [rayleigh[0] + mie, rayleigh[1] + mie, rayleigh[2] + mie],
    extinction: [0, 1, 2].map((i) => rayleigh[i]! + mieExt + A.ozonePerKm[i]! * d.ozone) as unknown as Rgb,
  };
}

/** Distance along a ray from radius r (km) with cosine-of-zenith mu to a sphere of radius R; null if it misses. */
function toSphere(r: number, mu: number, R: number, far: boolean): number | null {
  const disc = r * r * (mu * mu - 1) + R * R;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  const t = far ? -r * mu + s : -r * mu - s;
  return t >= 0 ? t : null;
}
/** Whether a ray from radius r with cosine mu meets the ground. */
const hitsGround = (r: number, mu: number) => mu < 0 && r * r * (mu * mu - 1) + A.bottomKm * A.bottomKm >= 0;

/** Optical depth from a height up to the top of the air along a ray with cosine-of-zenith mu (rays meeting the ground stop there). */
export function opticalDepth(hKm: number, mu: number, steps = 400): Rgb {
  const r = A.bottomKm + Math.max(0, hKm);
  const ground = hitsGround(r, mu) ? toSphere(r, mu, A.bottomKm, false) : null;
  const len = ground ?? toSphere(r, mu, A.topKm, true) ?? 0;
  const dt = len / steps;
  const out = [0, 0, 0];
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) * dt;
    const h = Math.sqrt(r * r + t * t + 2 * r * t * mu) - A.bottomKm;
    const m = medium(h);
    for (let c = 0; c < 3; c++) out[c]! += m.extinction[c]! * dt;
  }
  return out as unknown as Rgb;
}

/** How much sunlight gets from the top of the air down to a height, along the direction mu (0 where the ground is in the way). */
export function transmittanceToTop(hKm: number, mu: number): Rgb {
  const r = A.bottomKm + Math.max(0, hKm);
  if (hitsGround(r, mu)) return [0, 0, 0];
  const d = opticalDepth(hKm, mu, 64);
  return [Math.exp(-d[0]), Math.exp(-d[1]), Math.exp(-d[2])];
}

// ---------------------------------------------------------------- lookup tables, as the GPU keeps them
const T_W = 128;
const T_H = 48;
const MS_N = 24;
let tLut: Float64Array | null = null;
let msLut: Float64Array | null = null;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Bruneton's (2017) parametrisation of the transmittance table: rays that reach the top of the air, by height and angle. */
function tParams(u: number, v: number): { r: number; mu: number } {
  const H = Math.sqrt(A.topKm * A.topKm - A.bottomKm * A.bottomKm);
  const rho = H * v;
  const r = Math.sqrt(rho * rho + A.bottomKm * A.bottomKm);
  const dMin = A.topKm - r;
  const dMax = rho + H;
  const d = dMin + u * (dMax - dMin);
  const mu = d === 0 ? 1 : Math.max(-1, Math.min(1, (H * H - rho * rho - d * d) / (2 * r * d)));
  return { r, mu };
}
function tUv(r: number, mu: number): [number, number] {
  const H = Math.sqrt(A.topKm * A.topKm - A.bottomKm * A.bottomKm);
  const rho = Math.sqrt(Math.max(0, r * r - A.bottomKm * A.bottomKm));
  const d = Math.max(0, -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + A.topKm * A.topKm)));
  const dMin = A.topKm - r;
  const dMax = rho + H;
  return [clamp01((d - dMin) / (dMax - dMin)), clamp01(rho / H)];
}
function bilinear(lut: Float64Array, w: number, h: number, u: number, v: number, out: number[]): void {
  const x = clamp01(u) * (w - 1);
  const y = clamp01(v) * (h - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  for (let c = 0; c < 3; c++) {
    const a = lut[(y0 * w + x0) * 3 + c]! * (1 - fx) + lut[(y0 * w + x1) * 3 + c]! * fx;
    const b = lut[(y1 * w + x0) * 3 + c]! * (1 - fx) + lut[(y1 * w + x1) * 3 + c]! * fx;
    out[c] = a * (1 - fy) + b * fy;
  }
}
function transmittanceLut(): Float64Array {
  if (tLut) return tLut;
  const lut = new Float64Array(T_W * T_H * 3);
  for (let j = 0; j < T_H; j++)
    for (let i = 0; i < T_W; i++) {
      const { r, mu } = tParams(i / (T_W - 1), j / (T_H - 1));
      const d = opticalDepth(r - A.bottomKm, mu, 64);
      for (let c = 0; c < 3; c++) lut[(j * T_W + i) * 3 + c] = Math.exp(-d[c]!);
    }
  return (tLut = lut);
}
/** Sunlight reaching radius r from the direction mu, from the table; 0 behind the Earth. */
function sunTransmittance(r: number, mu: number, out: number[]): void {
  if (hitsGround(r, mu)) {
    out[0] = out[1] = out[2] = 0;
    return;
  }
  const [u, v] = tUv(r, mu);
  bilinear(transmittanceLut(), T_W, T_H, u, v, out);
}

/** Hillaire's multiple scattering at a height for a Sun at cosine-of-zenith muS: Ψ_ms = L₂ / (1 − f_ms), per lux. */
function multipleScatteringAt(r: number, muS: number): Rgb {
  const SQRT = 8;
  const STEPS = 20;
  const sunDir = [Math.sqrt(Math.max(0, 1 - muS * muS)), 0, muS];
  const L2 = [0, 0, 0];
  const fms = [0, 0, 0];
  const ts = [0, 0, 0];
  for (let a = 0; a < SQRT; a++)
    for (let b = 0; b < SQRT; b++) {
      // An even spread of directions over the sphere.
      const phi = (2 * PI * (a + 0.5)) / SQRT;
      const cosT = 1 - (2 * (b + 0.5)) / SQRT;
      const sinT = Math.sqrt(1 - cosT * cosT);
      const dir = [sinT * Math.cos(phi), sinT * Math.sin(phi), cosT];
      const ground = hitsGround(r, cosT) ? toSphere(r, cosT, A.bottomKm, false) : null;
      const len = ground ?? toSphere(r, cosT, A.topKm, true) ?? 0;
      const dt = len / STEPS;
      const T = [1, 1, 1];
      for (let i = 0; i < STEPS; i++) {
        const t = (i + 0.5) * dt;
        const p = [dir[0]! * t, dir[1]! * t, r + dir[2]! * t];
        const pr = Math.hypot(p[0]!, p[1]!, p[2]!);
        const m = medium(pr - A.bottomKm);
        const sunMu = (p[0]! * sunDir[0]! + p[2]! * sunDir[2]!) / pr;
        sunTransmittance(pr, sunMu, ts);
        for (let c = 0; c < 3; c++) {
          const e = Math.max(m.extinction[c]!, 1e-12);
          const stepT = Math.exp(-e * dt);
          const integ = (1 - stepT) / e; // ∫ over the step of the transmittance from its start
          L2[c]! += T[c]! * m.scattering[c]! * UNIFORM_PHASE * ts[c]! * integ;
          fms[c]! += T[c]! * m.scattering[c]! * integ;
          T[c]! *= stepT;
        }
      }
    }
  const n = SQRT * SQRT;
  return [0, 1, 2].map((c) => L2[c]! / n / (1 - fms[c]! / n)) as unknown as Rgb;
}
function msLutGet(): Float64Array {
  if (msLut) return msLut;
  const lut = new Float64Array(MS_N * MS_N * 3);
  for (let j = 0; j < MS_N; j++)
    for (let i = 0; i < MS_N; i++) {
      const muS = -1 + (2 * i) / (MS_N - 1);
      const r = A.bottomKm + ((A.topKm - A.bottomKm) * j) / (MS_N - 1);
      const v = multipleScatteringAt(r, muS);
      for (let c = 0; c < 3; c++) lut[(j * MS_N + i) * 3 + c] = v[c]!;
    }
  return (msLut = lut);
}

const rayleighPhase = (cos: number) => (3 / (16 * PI)) * (1 + cos * cos);
/** Cornette and Shanks's phase for haze; `cos` is the cosine of the angle between the view and the Sun. */
function miePhase(cos: number, g = A.mieG): number {
  const k = ((3 / (8 * PI)) * (1 - g * g)) / (2 + g * g);
  return (k * (1 + cos * cos)) / Math.pow(1 + g * g - 2 * g * cos, 1.5);
}

const norm = (v: Vec3): [number, number, number] => {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return [v.x / l, v.y / l, v.z / l];
};

/** The sky's radiance in a direction, per lux of sunlight (multiply by the sunlight for cd/m²), seen from a height. */
export function skyRadiance(hKm: number, viewDir: Vec3, sunDir: Vec3, steps = 40): Rgb {
  const v = norm(viewDir);
  const s = norm(sunDir);
  const r = A.bottomKm + Math.max(0.001, hKm);
  const mu = v[2];
  const ground = hitsGround(r, mu) ? toSphere(r, mu, A.bottomKm, false) : null;
  const len = ground ?? toSphere(r, mu, A.topKm, true) ?? 0;
  const cos = v[0] * s[0] + v[1] * s[1] + v[2] * s[2];
  const pr = rayleighPhase(cos);
  const pm = miePhase(cos);
  const L = [0, 0, 0];
  const T = [1, 1, 1];
  const ts = [0, 0, 0];
  const ms = [0, 0, 0];
  const msTable = msLutGet();
  // Steps crowd near the eye, where the air is thickest.
  let t0 = 0;
  for (let i = 0; i < steps; i++) {
    const t1 = len * ((i + 1) / steps) ** 2;
    const dt = t1 - t0;
    const t = (t0 + t1) / 2;
    t0 = t1;
    const p = [v[0] * t, v[1] * t, r + v[2] * t];
    const prad = Math.hypot(p[0]!, p[1]!, p[2]!);
    const h = prad - A.bottomKm;
    const m = medium(h);
    const sunMu = (p[0]! * s[0] + p[1]! * s[1] + p[2]! * s[2]) / prad;
    sunTransmittance(prad, sunMu, ts);
    bilinear(msTable, MS_N, MS_N, (sunMu + 1) / 2, h / (A.topKm - A.bottomKm), ms);
    for (let c = 0; c < 3; c++) {
      const S = ts[c]! * (m.rayleigh[c]! * pr + m.mie * pm) + ms[c]! * m.scattering[c]!;
      const e = Math.max(m.extinction[c]!, 1e-12);
      const stepT = Math.exp(-e * dt);
      L[c]! += T[c]! * S * ((1 - stepT) / e);
      T[c]! *= stepT;
    }
  }
  return L as unknown as Rgb;
}

/** Sunlight at the Earth, lux: the Sun at 1 AU by SPEC-SKY's magnitude rule (126,382 lux). */
export const SUN_LUX_1AU = magnitudeToLux(sunMagnitude(1));

/** The Earth's air, behind ARCHITECTURE 5.6's interface. Model. */
export const SCATTERING: Atmosphere = {
  tag: "model",
  colour() {
    // The ground sky's colours come from the GPU on the tiers that draw `scattering`; this is for the interface only.
    return [0, 0, 0];
  },
  skyLuminance(viewDir, sunDir, heightM) {
    const r = skyRadiance(heightM / 1000, viewDir, sunDir);
    return [r[0] * SUN_LUX_1AU, r[1] * SUN_LUX_1AU, r[2] * SUN_LUX_1AU];
  },
  transmittance(viewDir, heightM) {
    return transmittanceToTop(Math.max(0.001, heightM / 1000), norm(viewDir)[2]);
  },
};

/** The air's transmittance from a site 2 m up toward an altitude, relative to the zenith's, every quarter degree. */
let tintTable: Float64Array | null = null;
const TINT_STEP = 0.25;
/**
 * How the air dims and reddens the Sun, the Moon and the stars at `altDeg` (apparent altitude), relative to overhead:
 * the bodies' drawn colours already stand for how they look high in the sky (ARCHITECTURE 5.6).
 */
export function horizonTint(altDeg: number): Rgb {
  if (!tintTable) {
    const n = Math.round(90 / TINT_STEP) + 1;
    tintTable = new Float64Array(n * 3);
    const zen = SCATTERING.transmittance({ x: 0, y: 0, z: 1 }, 2);
    for (let i = 0; i < n; i++) {
      const a = (i * TINT_STEP * PI) / 180;
      const t = SCATTERING.transmittance({ x: 0, y: Math.cos(a), z: Math.sin(a) }, 2);
      for (let c = 0; c < 3; c++) tintTable[i * 3 + c] = Math.min(1, t[c]! / zen[c]!);
    }
  }
  const x = Math.min(90, Math.max(0, altDeg)) / TINT_STEP;
  const i = Math.min(Math.floor(x), Math.round(90 / TINT_STEP) - 1);
  const f = x - i;
  const g = (c: number) => tintTable![i * 3 + c]! * (1 - f) + tintTable![(i + 1) * 3 + c]! * f;
  return [g(0), g(1), g(2)];
}
