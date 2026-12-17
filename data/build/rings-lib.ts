/**
 * V3 (docs/V3-DESIGN.md D1): Saturn's rings as one radial profile, from the C ring's inner edge to the A ring's outer
 * edge, with a normal optical depth τ per sample. Pure functions; data/build/rings.ts writes the files.
 *
 * The Cassini occultation profiles of the PDS Ring-Moon Systems Node were the planned source; on 17 December 2026 the
 * node answered 521 (origin down) all day. Until a profile is read there, τ is built from:
 *   - each ring's typical normal optical depth, from published ranges (below; a value inside each range is chosen);
 *   - the named gaps, from the NSSDC ring fact sheet as given in en.wikipedia.org "Rings of Saturn" (read 17 Dec 2026);
 *   - the fine structure inside each ring from the Solar System Scope strip's own transparency (the map author's),
 *     scaled so each ring's mean is the chosen value.
 * So the result is an Illustration with measured averages, not a measured profile.
 */

/** The profile's span, km from Saturn's centre (NSSDC: C ring inner edge, A ring outer edge). */
export const PROFILE_IN_KM = 74_658;
export const PROFILE_OUT_KM = 136_775;
/** Samples across the span (about 15 km each, under the Keeler Gap's 35 km). */
export const PROFILE_SAMPLES = 4096;
/** τ is stored as round(255 √(τ / TAU_MAX)), so the thin C ring keeps a few per cent of precision in 8 bits. */
export const TAU_MAX = 8;

export type RingRegion = { name: string; innerKm: number; outerKm: number; tau: number; source: string };

/**
 * Each ring's normal optical depth. The value drawn is inside the published range; where the range is wide the choice
 * is stated.
 */
export const RING_REGIONS: readonly RingRegion[] = [
  { name: "C", innerKm: 74_658, outerKm: 92_000, tau: 0.1, source: "0.05–0.12 (en.wikipedia.org \"Rings of Saturn\", C Ring)" },
  { name: "B", innerKm: 92_000, outerKm: 117_580, tau: 2.5, source: "0.4 to over 5; 1.5 to almost 5 at its density waves (Hedman and Nicholson 2016, Icarus 279, arXiv 1601.07955). 2.5 chosen" },
  { name: "Cassini Division", innerKm: 117_580, outerKm: 122_170, tau: 0.1, source: "like the C ring in character (en.wikipedia.org \"Rings of Saturn\"); the C ring's value" },
  { name: "A", innerKm: 122_170, outerKm: 136_775, tau: 0.6, source: "0.4–0.9 (Hedman and Nicholson 2016)" },
];

/** Gaps drawn empty: centre and width, km (NSSDC via en.wikipedia.org; the Huygens Gap's width given as 285–400 km). */
export const RING_GAPS: readonly { name: string; centreKm: number; widthKm: number }[] = [
  { name: "Colombo", centreKm: 77_870, widthKm: 150 },
  { name: "Maxwell", centreKm: 87_491, widthKm: 270 },
  { name: "Huygens", centreKm: 117_680, widthKm: 340 },
  { name: "Encke", centreKm: 133_589, widthKm: 325 },
  { name: "Keeler", centreKm: 136_505, widthKm: 35 },
];

/**
 * Where the Solar System Scope strip (4,096 samples, `saturn-rings.png`) sits in radius. Fitted on 17 Dec 2026 to two
 * sharp edges in its transparency: the B ring's outer edge (sample 2753, 117,580 km) and the A ring's outer edge
 * (sample 3852, 136,775 km). The fit then puts the Encke Gap's dip (sample 3670) at 133,600 km, the Keeler Gap's
 * (3836) at 136,500 km and the strip's first light (293) at 74,614 km, each within three samples of NSSDC
 * (checked in rings-lib.test.ts against the file itself).
 */
export const STRIP_KM_PER_SAMPLE = (136_775 - 117_580) / (3852 - 2753);
export const stripRadiusKm = (i: number): number => 117_580 + (i - 2753) * STRIP_KM_PER_SAMPLE;
export const stripIndex = (rKm: number): number => 2753 + (rKm - 117_580) / STRIP_KM_PER_SAMPLE;

export const profileRadiusKm = (i: number): number => PROFILE_IN_KM + ((i + 0.5) / PROFILE_SAMPLES) * (PROFILE_OUT_KM - PROFILE_IN_KM);

export const regionAt = (rKm: number): RingRegion | undefined => RING_REGIONS.find((g) => rKm >= g.innerKm && rKm < g.outerKm);
/** A gap empties only the region its centre lies in: the Huygens Gap's quoted width would reach 70 km into the B ring (V3A-AUDIT N3). */
export const inGap = (rKm: number): boolean => RING_GAPS.some((g) => Math.abs(rKm - g.centreKm) <= g.widthKm / 2 && regionAt(rKm) === regionAt(g.centreKm));

/** The strip's transparency read as a face-on optical depth: α = 1 − e^(−τ). */
export const tauFromAlpha = (a: number): number => (a > 0 ? -Math.log(1 - Math.min(a, 0.995)) : 0);

/** Linear interpolation into a strip of samples. */
function sampleAt(strip: ArrayLike<number>, x: number): number {
  const n = strip.length;
  const i = Math.max(0, Math.min(n - 1, x));
  const i0 = Math.floor(i);
  const i1 = Math.min(n - 1, i0 + 1);
  return strip[i0]! + (strip[i1]! - strip[i0]!) * (i - i0);
}

/**
 * The profile: τ per sample. `alpha` is the strip's transparency, 0–1 per sample. Within each region the strip's own
 * structure is kept and scaled so the region's mean (gaps left out) is the region's τ.
 */
export function buildTau(alpha: ArrayLike<number>): Float64Array {
  const shape = new Float64Array(PROFILE_SAMPLES);
  for (let i = 0; i < PROFILE_SAMPLES; i++) shape[i] = tauFromAlpha(sampleAt(alpha, stripIndex(profileRadiusKm(i))));
  const tau = new Float64Array(PROFILE_SAMPLES);
  for (const g of RING_REGIONS) {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < PROFILE_SAMPLES; i++) {
      const r = profileRadiusKm(i);
      if (regionAt(r) !== g || inGap(r)) continue;
      sum += shape[i]!;
      n++;
    }
    const k = n > 0 && sum > 0 ? g.tau / (sum / n) : 0;
    for (let i = 0; i < PROFILE_SAMPLES; i++) {
      const r = profileRadiusKm(i);
      if (regionAt(r) === g) tau[i] = inGap(r) ? 0 : Math.min(TAU_MAX, shape[i]! * k);
    }
  }
  return tau;
}

export const encodeTau = (tau: number): number => Math.round(255 * Math.sqrt(Math.max(0, Math.min(tau, TAU_MAX)) / TAU_MAX));
export const decodeTau = (v: number): number => TAU_MAX * (v / 255) ** 2;

/**
 * The colour per profile sample, from the strip (sRGB bytes, 3 per sample). Where the strip is nearly clear its colour
 * is the empty sky's; there the nearest sample with ring in it is used, so filtering at a gap's edge does not darken
 * the ring beside it.
 */
export function buildColour(rgb: ArrayLike<number>, alpha: ArrayLike<number>, clear = 0.15): Uint8Array {
  const n = alpha.length;
  const solid = (i: number) => alpha[i]! >= clear;
  const out = new Uint8Array(PROFILE_SAMPLES * 3);
  for (let i = 0; i < PROFILE_SAMPLES; i++) {
    let j = Math.max(0, Math.min(n - 1, Math.round(stripIndex(profileRadiusKm(i)))));
    if (!solid(j)) {
      for (let d = 1; d < n; d++) {
        if (j - d >= 0 && solid(j - d)) { j -= d; break; }
        if (j + d < n && solid(j + d)) { j += d; break; }
      }
    }
    for (let c = 0; c < 3; c++) out[i * 3 + c] = rgb[j * 3 + c]!;
  }
  return out;
}
