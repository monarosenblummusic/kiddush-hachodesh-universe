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

// ---- V1b: the highlight floor (ARCHITECTURE 5.5 amendment, VISUAL-PLAN V-A3; docs/V1B-DESIGN.md D3, D4) ----

/** The display value of an albedo-1 surface facing the Sun at the floor: just under the tone curve's shoulder. */
export const WHITE = 1.2;
/** Lit pixels at which a disc's sunlit part counts in full towards the floor. */
export const LIT_PX2 = 4;
/** The largest sunlight a body's shader is given, in display units: an albedo-1 surface never above 64. */
export const E_MAX = 64 * Math.PI;

/** A disc drawn on screen, as the floor sees it. */
export type LitDisc = {
  id: string;
  /** DRAWN diameter, pixels (enlargement included). */
  sizePx: number;
  /** 0..1, how much of it is in view (as Source.inView). */
  inView: number;
  /** An albedo-1 surface facing the Sun at this body, cd/m²: sunlight lux ÷ π. */
  sunWhite: number;
  /** The lit share of the disc as seen, (1 + cos phase) ÷ 2. */
  litShare: number;
  /** A moon: its planet's light at the moon ÷ π, cd/m². */
  shineWhite?: number;
  /** Its own light, cd/m² (city lights, when drawn). */
  glow?: number;
  /** V2-DESIGN D6: the disc's phase gain (default 1); the floor's reference is its sunlit white times it (Q1). */
  gain?: number;
  /**
   * The share of the disc's pixels that are both sunlit and in view, 0..1, where the caller knows it. Without it the
   * whole disc's lit part counts, in view or not, and a large disc with a sliver lit off screen set the floor in full.
   */
  litInView?: number;
};

/** The share of a disc's pixels, sunlit and in view, at which its sunlit part counts in full (V1B-AUDIT S3a). */
export const LIT_SHARE_FULL = 0.02;

/** V2-DESIGN D8: the floor and the disc that sets it (null when none counts). */
export function highlightFloorBy(discs: readonly LitDisc[]): { floor: number; by: LitDisc | null } {
  let floor = 0;
  let by: LitDisc | null = null;
  for (const d of discs) {
    const f = highlightFloor([d]);
    if (f > floor) [floor, by] = [f, d];
  }
  return { floor, by };
}

/**
 * V2-DESIGN D8 (V1b-11, RS1): what the worlds' exposure follows apart from the floor. The eye counts a disc's whole
 * light even when none of its sunlit part is on screen; for the worlds that one disc is left out in step with how much
 * of it is lit and in view (w = litInView ÷ LIT_SHARE_FULL, clamped), a geometric blend so nothing steps.
 */
export function worldsBase(withIt: number, without: number, by: LitDisc | null): number {
  if (!by || by.litInView === undefined) return withIt;
  const w = Math.min(1, Math.max(0, by.litInView / LIT_SHARE_FULL));
  if (w >= 1) return withIt;
  const a = Math.max(withIt, 1e-9);
  const b = Math.max(without, 1e-9);
  return Math.exp(w * Math.log(a) + (1 - w) * Math.log(b));
}

/**
 * V2-DESIGN D8 with the floor (found building step 2): the worlds' target as the floor's disc moves out of the light.
 * The floor's own sunlit term falls linearly with litInView, and litInView comes in steps of one grid cell, so a
 * sliver's last cell stepped the exposure 300-fold (the new Moon: 214 to 0.72 cd/m² in 0.01 rad of turn). Both ends
 * are taken whole, the eye's base and the floor at none and at full lit share, and blended geometrically on w.
 */
export function worldsTarget(discs: readonly LitDisc[], by: LitDisc | null, withIt: number, without: number): number {
  const floor = highlightFloor(discs);
  if (!by || by.litInView === undefined || by.litInView >= LIT_SHARE_FULL) return Math.max(withIt, floor);
  const w = Math.max(0, by.litInView / LIT_SHARE_FULL);
  const at = (share: number) => highlightFloor(discs.map((d) => (d === by ? { ...d, litInView: share } : d)));
  const t0 = Math.max(without, at(0), 1e-9);
  const t1 = Math.max(withIt, at(LIT_SHARE_FULL), 1e-9);
  return Math.exp((1 - w) * Math.log(t0) + w * Math.log(t1));
}

/**
 * The adaptation luminance below which the worlds' exposure never goes (cd/m²; 0 when no disc counts): KEY ÷ WHITE of
 * the brightest lit disc's albedo-1 luminance, so an albedo-1 surface facing the Sun is drawn at WHITE and each world
 * as dark as its surface is. The Sun's own disc is left out; it may clip, as in any photograph. A point sets no floor;
 * a disc enters it smoothly with its size and as it comes into view. The eclipse factor is not in it: a shadow does
 * not raise the exposure.
 */
export function highlightFloor(discs: readonly LitDisc[]): number {
  let best = 0;
  for (const d of discs) {
    if (d.id === "Sun") continue;
    const wSize = discness(d.sizePx);
    const wView = Math.min(1, Math.max(0, 4 * d.inView));
    const litPx2 = Math.max(0, d.litShare) * Math.PI * (d.sizePx / 2) ** 2;
    const wLit = Math.min(1, litPx2 / LIT_PX2, d.litInView === undefined ? 1 : d.litInView / LIT_SHARE_FULL);
    const ref = Math.max(d.sunWhite * (d.gain ?? 1) * wLit, d.shineWhite ?? 0, d.glow ?? 0);
    best = Math.max(best, wSize * wView * ref);
  }
  return (KEY / WHITE) * best;
}
