/**
 * Saturn's rings (ARCHITECTURE 5.7): flat annuli in Saturn's equator plane. Radii from the NASA NSSDC Saturnian
 * rings fact sheet (read 8 December 2026). How much light each ring lets through needs a sourced profile; until then
 * the opacities below are drawing choices, and the rings are tagged Illustration.
 */
import { vec3, type Vec3 } from "@khu/frames";
import { SATURN_POLE_RADEC, equToEcl, radecToUnit } from "@khu/sky";

export type Ring = { name: "C" | "B" | "A"; innerKm: number; outerKm: number; opacity: number; colour: string };
export const SATURN_RINGS: readonly Ring[] = [
  { name: "C", innerKm: 74_658, outerKm: 92_000, opacity: 0.25, colour: "#8f8578" },
  { name: "B", innerKm: 92_000, outerKm: 117_580, opacity: 0.85, colour: "#d9c9a8" },
  // The Cassini Division, 117,580–122,170 km, is left open.
  { name: "A", innerKm: 122_170, outerKm: 136_775, opacity: 0.6, colour: "#c4b597" },
];
export const SATURN_RINGS_SOURCE = "NASA NSSDC Saturnian Rings Fact Sheet (ring radii), read 8 December 2026";

/** The rings' plane normal: Saturn's north pole (IAU, SPEC-SKY 5.2), on the J2000 ecliptic. */
export function saturnRingNormal(): Vec3 {
  const [x, y, z] = equToEcl(radecToUnit(SATURN_POLE_RADEC[0], SATURN_POLE_RADEC[1]));
  return vec3(x, y, z);
}

/** The outermost ring edge in Saturn radii: a depth item for Saturn must reach this far. */
export const RING_REACH = (r: number) => SATURN_RINGS[SATURN_RINGS.length - 1]!.outerKm / r;

/**
 * V3 (docs/V3-DESIGN.md D1): one radial profile from the C ring's inner edge to the A ring's outer edge
 * (data/build/rings-lib.ts builds it; the same numbers, checked there). τ is the normal optical depth, stored as
 * round(255 √(τ / RING_TAU_MAX)).
 */
export const RING_PROFILE_IN_KM = 74_658;
export const RING_PROFILE_OUT_KM = 136_775;
export const RING_TAU_MAX = 8;
export const ringTauDecode = (v01: number): number => RING_TAU_MAX * v01 * v01;

/**
 * The rings as a thin layer of particles that scatter once (Chandrasekhar's single-scattering layer), with the same
 * normalisation as the worlds' law (body shader, L = 1: 2μ₀/(μ₀+μ)), so an opaque ring is lit like a Lommel–Seeliger
 * surface of its colour. μ₀ and μ are the sines of the Sun's and the eye's heights above the ring plane.
 *   seen through:  share of what is behind it hidden   1 − e^(−τ/μ)
 *   lit face:      2μ₀/(μ₀+μ) · (1 − e^(−τ(1/μ₀ + 1/μ)))
 *   unlit face:    2μ₀/(μ₀−μ) · (e^(−τ/μ₀) − e^(−τ/μ))      (→ 2(τ/μ) e^(−τ/μ) as μ → μ₀)
 *   its shadow:    sunlight passed  e^(−τ/μ₀)
 * The particles' own phase function is not drawn.
 */
export const ringCover = (tau: number, mu: number): number => 1 - Math.exp(-tau / Math.max(mu, 1e-3));
export function ringLit(tau: number, mu0: number, mu: number): number {
  const a = Math.max(mu0, 1e-4);
  const b = Math.max(mu, 1e-3);
  return ((2 * a) / (a + b)) * (1 - Math.exp(-tau * (1 / a + 1 / b)));
}
export function ringUnlit(tau: number, mu0: number, mu: number): number {
  const a = Math.max(mu0, 1e-4);
  const b = Math.max(mu, 1e-3);
  if (Math.abs(a - b) < 1e-4) return 2 * (tau / b) * Math.exp(-tau / b);
  return ((2 * a) / (a - b)) * (Math.exp(-tau / a) - Math.exp(-tau / b));
}
export const ringShadow = (tau: number, mu0: number): number => Math.exp(-tau / Math.max(mu0, 1e-4));

/**
 * Light scattered more than once. Single scattering leaves a thick ring's unlit face black, which Cassini's pictures
 * from the unlit side do not show: light also diffuses through. Added to the unlit face only, as a Model.
 * The faces above are written as F in radiance (E/π)·colour·F, and for Chandrasekhar's isotropic single-scattering
 * layer that is (E/π)·(ϖ/4)·μ₀/(μ₀+μ)·(…), so the colour stands for ϖ/8. A diffuse flux leaving the unlit face as a
 * share f of the flux that falls on the ring (E·μ₀) has radiance (E/π)·μ₀·f, so F = 8μ₀f/ϖ (V3A-AUDIT B1). Here
 *   f = (1 − e^(−τ/μ₀)) · ϖ · ½ · (T(τ/2) − e^(−τ))
 * the light taken from the beam, the share the particles scatter (ϖ, their single-scattering albedo), the half sent
 * downward, and the share that diffuses through the half of the ring below the middle, T from the hemispheric-mean
 * two-stream solution for a slab of isotropic scatterers, T = 2k / ((k + γ₁)e^(kτ) + (k − γ₁)e^(−kτ)), γ₁ = 2 − ϖ,
 * k = 2√(1 − ϖ) (1/(1+τ) when ϖ = 1), less what crosses that half unscattered (e^(−τ/2 / ½), the mean slant of diffuse
 * light), which single scattering already counts. So F = 4μ₀ (1 − e^(−τ/μ₀)) (T(τ/2) − e^(−τ)): it goes to 0 with the
 * Sun in the ring plane, as both single-scattering faces do.
 * ϖ = 0.5 is a drawing choice for icy ring particles (V3-DESIGN D1, flag V3-3).
 */
export const RING_PARTICLE_ALBEDO = 0.5;
export function twoStreamT(tau: number, w: number): number {
  const k = 2 * Math.sqrt(Math.max(0, 1 - w));
  if (k < 1e-6) return 1 / (1 + tau);
  const g1 = 2 - w;
  return (2 * k) / ((k + g1) * Math.exp(k * tau) + (k - g1) * Math.exp(-k * tau));
}
export const ringDiffuse = (tau: number, mu0: number, w = RING_PARTICLE_ALBEDO): number => {
  const m = Math.max(mu0, 1e-4);
  return 4 * m * (1 - Math.exp(-tau / m)) * Math.max(0, twoStreamT(tau / 2, w) - Math.exp(-tau));
};
/** The B ring's colour before V3 (#d9c9a8), linear luminance; and the profile's B ring mean (data/build rings test). */
export const RING_OLD_B_LUM = 0.5935;
export const RING_STRIP_B_LUM = 0.1629;
