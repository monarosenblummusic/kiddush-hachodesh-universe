/**
 * The galaxies from anywhere (ARCHITECTURE 9, U4): directions and Ks brightness from the eye, picking, the card, and
 * where "Not mapped here" is written. Positions are the catalogue file's: J2000 ecliptic from the Sun, megaparsecs.
 */
import { galacticToEcl, type Vec3 } from "@khu/sky";
import type { DistanceFrom, GalaxyFile } from "@khu/catalog";

export const MLY_PER_MPC = 3.261563777;
/** A galaxy with no Ks is drawn as a typical bright galaxy at its distance (2MRS galaxies are mostly about this). */
export const TYPICAL_ABS_K = -23;
/** Past this distance from the Sun (parsecs) the map of galaxies is drawn; nearer only when a Journey asks. */
export const GALAXIES_FROM_PC = 1000;
/** "Not mapped here" is written on the galactic equator, this far from the Sun (Mpc), at longitudes 90° and 270°. */
const NOT_MAPPED_MPC = 100;

/** `maxK`: the faintest Ks from the eye that is drawn (the tier's cap, ARCHITECTURE 11); fainter ones cannot be picked. */
export type GalaxySky = { count: number; dir: Float32Array; kEye: Float32Array; dist: Float64Array; maxK?: number };

export function galaxySky(file: GalaxyFile, eyeMpc: readonly [number, number, number]): GalaxySky {
  const n = file.count;
  const dir = new Float32Array(n * 3);
  const kEye = new Float32Array(n);
  const dist = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = file.pos[i * 3]!;
    const y = file.pos[i * 3 + 1]!;
    const z = file.pos[i * 3 + 2]!;
    const dx = x - eyeMpc[0];
    const dy = y - eyeMpc[1];
    const dz = z - eyeMpc[2];
    const d = Math.hypot(dx, dy, dz) || 1e-9;
    dir[i * 3] = dx / d;
    dir[i * 3 + 1] = dy / d;
    dir[i * 3 + 2] = dz / d;
    dist[i] = d;
    const k = file.kmag[i]!;
    const dSun = Math.hypot(x, y, z);
    kEye[i] = Number.isNaN(k) ? TYPICAL_ABS_K + 5 * Math.log10(d * 1e6) - 5 : k + 5 * Math.log10(d / dSun);
  }
  return { count: n, dir, kEye, dist };
}

/** The brightest galaxy within `radiusRad` of the ray, or null. */
export function pickGalaxy(s: GalaxySky, ray: Vec3, radiusRad: number): number | null {
  const c = Math.cos(radiusRad);
  let best: number | null = null;
  for (let i = 0; i < s.count; i++) {
    const dot = s.dir[i * 3]! * ray[0] + s.dir[i * 3 + 1]! * ray[1] + s.dir[i * 3 + 2]! * ray[2];
    if (dot < c) continue;
    if (s.maxK !== undefined && s.kEye[i]! > s.maxK) continue;
    if (best === null || s.kEye[i]! < s.kEye[best]!) best = i;
  }
  return best;
}

export type GalaxyCard = { fromEyeMly: number; fromSunMly: number; from: DistanceFrom; tag: "real" | "model"; kmag: number | null };

/** A galaxy's card: how far, how that is known (measured: Real data; from its redshift: Model). */
export function galaxyCard(file: GalaxyFile, i: number, eyeMpc: readonly [number, number, number]): GalaxyCard {
  const x = file.pos[i * 3]!;
  const y = file.pos[i * 3 + 1]!;
  const z = file.pos[i * 3 + 2]!;
  const from = file.source(i);
  const k = file.kmag[i]!;
  return {
    fromEyeMly: Math.hypot(x - eyeMpc[0], y - eyeMpc[1], z - eyeMpc[2]) * MLY_PER_MPC,
    fromSunMly: Math.hypot(x, y, z) * MLY_PER_MPC,
    from,
    tag: from === "redshift" ? "model" : "real",
    kmag: Number.isNaN(k) ? null : k,
  };
}

/** Where "Not mapped here" is written: on the galactic equator seen from the Sun, either side of the sky. */
export function notMappedPlaces(): Vec3[] {
  return [90, 270].map((l) => {
    const u = galacticToEcl(l, 0);
    return [u[0] * NOT_MAPPED_MPC, u[1] * NOT_MAPPED_MPC, u[2] * NOT_MAPPED_MPC] as Vec3;
  });
}

export const galaxiesShown = (eyeFromSunPc: number, overlays: readonly string[]): boolean => eyeFromSunPc > GALAXIES_FROM_PC || overlays.includes("galaxies");

/** The featured galaxies' size on a screen of this size (CSS px): full from 800 px on the shorter side, half on a phone. */
export const featureScale = (width: number, height: number): number => Math.min(1, Math.max(0.5, Math.min(width, height) / 800));

/**
 * Where the Milky Way's glow may be drawn (U4-A4, as Fable's audit S1 has it). Explore: wherever the stars are, in
 * Orbit and Fly as well as standing (dimmed by the eye's limit as the stars are). The Calculator: never (its sky is
 * locked, ARCHITECTURE 3.1). The lessons: out past the Sun's reach, or when a Journey asks for it (overlay
 * `milky-way`), since the Phase 3 lessons' pictures are tested as they are. A Journey can turn it off (`milky-way-off`).
 */
export function milkyWayAllowed(s: { mode: string; pastSun: boolean; standing: boolean; overlays: readonly string[] }): boolean {
  if (s.mode === "calculator" || s.overlays.includes("milky-way-off")) return false;
  if (s.mode === "explore") return true;
  return s.pastSun || (s.standing && s.overlays.includes("milky-way"));
}

/**
 * The edge of the observable universe (U4, LAD-universe): how far light has come since the beginning, 4.37 × 10²⁶ m
 * (Planck 2018, a Model), in megaparsecs. It is centred on the Earth (on the Sun, at this scale).
 */
export const UNIVERSE_EDGE_MPC = 4.37e26 / 3.085677581491367e22;

/**
 * Where that edge shows from the eye (`eyeMpc` from the Sun): the direction of its centre and the angle from it to the
 * edge's outline (the sphere's silhouette, asin(R / D)). Null inside it, where it is all round and not drawn.
 */
export function universeEdge(eyeMpc: readonly [number, number, number]): { centre: [number, number, number]; angleRad: number } | null {
  const d = Math.hypot(eyeMpc[0], eyeMpc[1], eyeMpc[2]);
  if (d <= UNIVERSE_EDGE_MPC) return null;
  return { centre: [-eyeMpc[0] / d, -eyeMpc[1] / d, -eyeMpc[2] / d], angleRad: Math.asin(UNIVERSE_EDGE_MPC / d) };
}

/** ARCHITECTURE 11's tier table: galaxies drawn at once (the brightest from the eye); high draws every one. */
export const GALAXIES_DRAWN: Record<"low" | "mid" | "high", number> = { low: 10_000, mid: 43_533, high: Number.POSITIVE_INFINITY };

/** The faintest Ks from the eye among the `cap` brightest (+∞ when all are drawn). */
export function brightestCut(kEye: Float32Array, cap: number): number {
  if (cap >= kEye.length) return Number.POSITIVE_INFINITY;
  const sorted = Float32Array.from(kEye).sort();
  return sorted[cap - 1]!;
}
