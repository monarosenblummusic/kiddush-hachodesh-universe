/**
 * Eye adaptation, computed (ARCHITECTURE 5.5). Pure functions: no three, no DOM, no clock.
 *
 * The constants below are drawing decisions, set against the three scenes of 5.5 (exposure.test.ts):
 * Jerusalem on a moonless night shows stars to 6.5; standing on the Moon by day with the ground in view shows none,
 * and with "Shade your eyes" and the ground out of view shows them; at 100 AU the Sun is one dazzling point with
 * stars beside it.
 */

/** Adaptation luminance of a fully dark-adapted eye, cd/m² (a dark, moonless sky). */
export const L_DARK = 2e-4;
/** Exposure is KEY / L: at L_DARK a magnitude 6.5 star just reaches the display's threshold. */
export const KEY = 0.18;
/** The faintest star a dark-adapted eye sees at the default 45° view. */
export const DARK_LIMIT_MAG = 6.5;
/**
 * Glare: how much a small bright thing counts towards adaptation, per unit of its share of the view. The eye sets
 * itself by the brightest *large* thing; a small one counts this much, a thing filling the view counts in full.
 */
export const GLARE = 1e-4;
/** A body is a lit disc when wider than 2 pixels and a point when narrower than half a pixel (ARCHITECTURE 5.3). */
export const POINT_PX = 0.5;
export const DISC_PX = 2;
/** Seconds: the eye follows a brightening scene with this time constant, and a darkening one with the slower one. */
export const TAU_BRIGHTEN_S = 0.15;
export const TAU_DARKEN_S = 0.35;
/** Settled when within this many magnitudes of its target (drawing then stops, ARCHITECTURE 6.2). */
export const SETTLED_MAG = 0.01;

/** A source of light in view: a body seen as a point or a disc. */
export type Source = {
  id: string;
  /** Light at the eye, lux. */
  lux: number;
  /** Apparent diameter on screen, pixels. */
  sizePx: number;
  /** Its share of the view's solid angle, 0..1 (its disc's solid angle ÷ the view's). */
  share: number;
  /** How much of it is in view, 0..1 (eases in over its edge, so nothing jumps as it enters). */
  inView: number;
};

export type EyeScene = {
  sources: readonly Source[];
  /** The view's solid angle, steradians. */
  viewSr: number;
  /** The sky's brightness above a dark sky's when standing under air, cd/m²; you are inside the air, so it counts whole. */
  skyLuminance: number;
  /** The sunlit ground in view: its brightness (cd/m²) and its share of the view. */
  ground: { luminance: number; share: number } | null;
};

export type Term = { kind: "dark" | "sky" | "ground" | "source"; id?: string; luminance: number };

/** How much a thing that covers `share` of the view counts: GLARE when small, in full when it fills the view. */
export const weight = (share: number): number => GLARE + (1 - GLARE) * Math.min(1, Math.max(0, share));

/** 0 for a point, 1 for a disc, blended in between. */
export function discness(sizePx: number): number {
  return Math.min(1, Math.max(0, (sizePx - POINT_PX) / (DISC_PX - POINT_PX)));
}

/**
 * One source's part of the adaptation luminance, cd/m². A disc: its surface brightness (lux ÷ its solid angle) times
 * its share times its weight, i.e. lux ÷ the view's solid angle × weight. A point: glare, GLARE × lux per steradian
 * of view. The two agree in form, and the blend between them keeps the sum continuous.
 */
export function sourceTerm(s: Source, viewSr: number): number {
  const d = discness(s.sizePx);
  const disc = (s.lux / viewSr) * weight(s.share);
  const point = (GLARE * s.lux) / viewSr;
  return s.inView * (d * disc + (1 - d) * point);
}

/** The adaptation luminance of a scene (cd/m²), and what it is set by. "Shade your eyes" leaves out the brightest source. */
export function adaptation(scene: EyeScene, shade = false): { luminance: number; by: Term } {
  const terms: Term[] = scene.sources.map((s) => ({ kind: "source", id: s.id, luminance: sourceTerm(s, scene.viewSr) }));
  if (shade && terms.length) {
    let k = 0;
    terms.forEach((t, i) => {
      if (t.luminance > terms[k]!.luminance) k = i;
    });
    terms.splice(k, 1);
  }
  if (scene.skyLuminance > 0) terms.push({ kind: "sky", luminance: scene.skyLuminance });
  if (scene.ground && scene.ground.luminance > 0) terms.push({ kind: "ground", luminance: scene.ground.luminance * scene.ground.share * weight(scene.ground.share) });
  let luminance = L_DARK;
  let by: Term = { kind: "dark", luminance: L_DARK };
  for (const t of terms) {
    luminance += t.luminance;
    if (t.luminance > by.luminance) by = t;
  }
  return { luminance, by };
}

/** Exposure: KEY over the adaptation luminance, never above the dark-adapted eye's. */
export const exposure = (luminance: number): number => KEY / Math.max(luminance, L_DARK);

/** The faintest star shown: 6.5 − 2.5·log10(L / L_dark), plus the telescope's gain (passed in). */
export function starLimit(luminance: number, telescopeGainMag = 0): number {
  return DARK_LIMIT_MAG - 2.5 * Math.log10(Math.max(luminance, L_DARK) / L_DARK) + telescopeGainMag;
}

/** The sky luminance that gives a star limit, its inverse (for the Earth's twilight model, ARCHITECTURE 5.6). */
export const luminanceForLimit = (limitMag: number): number => L_DARK * 10 ** ((DARK_LIMIT_MAG - limitMag) / 2.5);

/** One step of adaptation in real seconds, in magnitudes: quick towards brighter, slower towards darker. */
/**
 * The longest step the eye takes in one frame. A slow device draws few frames, and the eye must still settle in real
 * seconds; only a long pause (a hidden tab) is cut short.
 */
export const ADAPT_MAX_DT_S = 1;

export function stepAdaptation(current: number, target: number, dtS: number): number {
  if (!(current > 0)) return target;
  const tau = target > current ? TAU_BRIGHTEN_S : TAU_DARKEN_S;
  const k = 1 - Math.exp(-Math.max(0, dtS) / tau);
  const next = Math.exp(Math.log(current) + (Math.log(target) - Math.log(current)) * k);
  return settled(next, target) ? target : next;
}

/** Whether the eye has reached its target (to SETTLED_MAG). */
export const settled = (current: number, target: number): boolean => Math.abs(2.5 * Math.log10(current / target)) < SETTLED_MAG;

/** A star's exposed peak over the display threshold: above 1 it shows. A magnitude `mag` source, dark-adapted, at the limit, gives 1. */
export function exposedOverThreshold(mag: number, luminance: number): number {
  return 10 ** (-0.4 * (mag - starLimit(luminance)));
}

/** The solid angle of a w × h degree rectilinear view, steradians. */
export function viewSolidAngle(fovVDeg: number, aspect: number): number {
  const v = (fovVDeg * Math.PI) / 180;
  const h = 2 * Math.atan(Math.tan(v / 2) * aspect);
  return 4 * Math.asin(Math.sin(h / 2) * Math.sin(v / 2));
}
