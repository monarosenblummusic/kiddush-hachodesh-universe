/**
 * The planet card's facts (U5, docs/U5-PLAN.md section 3). Read on 16 December 2026 from:
 * - NASA NSSDC planetary fact sheets (each planet's own sheet, the Moon's and the Sun's): mass, diameter (equatorial),
 *   density, gravity, escape speed, flattening, sidereal rotation (negative: backwards), length of day (sunrise to
 *   sunrise), axial tilt, year (sidereal; tropical where given), nearest and farthest distance from the Sun, Bond
 *   albedo, moment-of-inertia factor, temperature. For the giants the sheets give no surface gravity in the per-planet
 *   table that matches the overview, so the overview table's value is used.
 * - JPL Solar System Dynamics, "Planetary Satellite Discovery Circumstances" (IAU-recognised moons): 460 in all
 *   (Mars 2, Jupiter 115, Saturn 293, Uranus 29, Neptune 16, Pluto 5).
 * - The Sun's power: IAU 2015 Resolution B3 nominal solar luminosity, 3.828 × 10²⁶ W; effective temperature 5772 K.
 * - The giants' heat from inside, as the ratio of the power they give off to the sunlight they absorb:
 *   Pearl and Conrath 1991 (J. Geophys. Res. 96, 18921): Jupiter 1.67, Saturn 1.78, Uranus 1.06, Neptune 2.61
 *   (flag U5-A6: to be checked against the paper by the auditor).
 */
export const FACTS_READ = "16 December 2026";

export type TempKind = "mean" | "oneBar" | "range" | "effective";
export type PlanetFacts = {
  massKg: number;
  /** Equatorial diameter, km (the Sun: twice the IAU nominal radius). */
  diameterKm: number;
  densityKgM3: number;
  gravityMS2: number;
  escapeKmS: number;
  flattening: number;
  /** Sidereal rotation, hours; negative turns backwards. */
  rotationH: number;
  /** Sunrise to sunrise, hours; null for the Sun. */
  dayH: number | null;
  tiltDeg: number;
  /** Once round the Sun against the stars, days (the Moon: once round the Earth); null for the Sun. */
  yearDays: number | null;
  /** The year of the seasons, days, where NSSDC gives one. */
  tropicalDays: number | null;
  /** Nearest and farthest from the Sun (the Moon: from the Earth), km; null for the Sun. */
  periKm: number | null;
  aphKm: number | null;
  moons: number | null;
  bondAlbedo: number | null;
  /** I / (M R²). */
  inertiaFactor: number | null;
  tempK: number;
  tempMaxK: number | null;
  tempKind: TempKind;
  /** Power given off ÷ sunlight absorbed (Pearl and Conrath 1991), for the giants. */
  heatRatio: number | null;
};

export const SUN_LUMINOSITY_W = 3.828e26;

export const PLANET_FACTS = {
  Sun: { massKg: 1988400e24, diameterKm: 2 * 695700, densityKgM3: 1408, gravityMS2: 274.0, escapeKmS: 617.6, flattening: 0.00005, rotationH: 609.12, dayH: null, tiltDeg: 7.25, yearDays: null, tropicalDays: null, periKm: null, aphKm: null, moons: null, bondAlbedo: null, inertiaFactor: 0.07, tempK: 5772, tempMaxK: null, tempKind: "effective", heatRatio: null },
  Mercury: { massKg: 0.3301e24, diameterKm: 4881.0, densityKgM3: 5429, gravityMS2: 3.7, escapeKmS: 4.3, flattening: 0.0009, rotationH: 1407.6, dayH: 4222.6, tiltDeg: 0.034, yearDays: 87.969, tropicalDays: 87.968, periKm: 46.0e6, aphKm: 69.818e6, moons: 0, bondAlbedo: 0.068, inertiaFactor: 0.35, tempK: 440, tempMaxK: null, tempKind: "mean", heatRatio: null },
  Venus: { massKg: 4.8673e24, diameterKm: 12103.6, densityKgM3: 5243, gravityMS2: 8.87, escapeKmS: 10.36, flattening: 0, rotationH: -5832.6, dayH: 2802.0, tiltDeg: 177.36, yearDays: 224.701, tropicalDays: 224.695, periKm: 107.48e6, aphKm: 108.941e6, moons: 0, bondAlbedo: 0.77, inertiaFactor: 0.337, tempK: 737, tempMaxK: null, tempKind: "mean", heatRatio: null },
  Earth: { massKg: 5.9722e24, diameterKm: 12756.274, densityKgM3: 5513, gravityMS2: 9.82, escapeKmS: 11.186, flattening: 0.003353, rotationH: 23.9345, dayH: 24.0, tiltDeg: 23.44, yearDays: 365.256, tropicalDays: 365.242, periKm: 147.095e6, aphKm: 152.1e6, moons: 1, bondAlbedo: 0.294, inertiaFactor: 0.3308, tempK: 288, tempMaxK: null, tempKind: "mean", heatRatio: null },
  Moon: { massKg: 0.07346e24, diameterKm: 3476.2, densityKgM3: 3344, gravityMS2: 1.62, escapeKmS: 2.38, flattening: 0.0012, rotationH: 655.72, dayH: 708.7, tiltDeg: 6.68, yearDays: 27.3217, tropicalDays: null, periKm: 0.3633e6, aphKm: 0.4055e6, moons: null, bondAlbedo: 0.11, inertiaFactor: 0.394, tempK: 95, tempMaxK: 390, tempKind: "range", heatRatio: null },
  Mars: { massKg: 0.64169e24, diameterKm: 6792.4, densityKgM3: 3934, gravityMS2: 3.73, escapeKmS: 5.03, flattening: 0.00589, rotationH: 24.6229, dayH: 24.6597, tiltDeg: 25.19, yearDays: 686.98, tropicalDays: 686.972, periKm: 206.65e6, aphKm: 249.261e6, moons: 2, bondAlbedo: 0.25, inertiaFactor: 0.366, tempK: 214, tempMaxK: null, tempKind: "mean", heatRatio: null },
  Jupiter: { massKg: 1898.13e24, diameterKm: 142984, densityKgM3: 1326, gravityMS2: 23.1, escapeKmS: 59.5, flattening: 0.06487, rotationH: 9.925, dayH: 9.9259, tiltDeg: 3.13, yearDays: 4332.589, tropicalDays: 4330.595, periKm: 740.595e6, aphKm: 816.363e6, moons: 115, bondAlbedo: 0.343, inertiaFactor: 0.254, tempK: 165, tempMaxK: null, tempKind: "oneBar", heatRatio: 1.67 },
  Saturn: { massKg: 568.32e24, diameterKm: 120536, densityKgM3: 687, gravityMS2: 9.0, escapeKmS: 35.5, flattening: 0.09796, rotationH: 10.656, dayH: 10.656, tiltDeg: 26.73, yearDays: 10755.699, tropicalDays: 10746.94, periKm: 1357.554e6, aphKm: 1506.527e6, moons: 293, bondAlbedo: 0.342, inertiaFactor: 0.21, tempK: 134, tempMaxK: null, tempKind: "oneBar", heatRatio: 1.78 },
  Uranus: { massKg: 86.811e24, diameterKm: 51118, densityKgM3: 1270, gravityMS2: 8.7, escapeKmS: 21.3, flattening: 0.02293, rotationH: -17.24, dayH: 17.24, tiltDeg: 97.77, yearDays: 30685.4, tropicalDays: 30588.74, periKm: 2732.696e6, aphKm: 3001.39e6, moons: 29, bondAlbedo: 0.3, inertiaFactor: 0.225, tempK: 76, tempMaxK: null, tempKind: "oneBar", heatRatio: 1.06 },
  Neptune: { massKg: 102.409e24, diameterKm: 49528, densityKgM3: 1638, gravityMS2: 11.0, escapeKmS: 23.5, flattening: 0.01708, rotationH: 16.11, dayH: 16.11, tiltDeg: 28.32, yearDays: 60189.018, tropicalDays: 59799.9, periKm: 4471.05e6, aphKm: 4558.857e6, moons: 16, bondAlbedo: 0.29, inertiaFactor: null, tempK: 72, tempMaxK: null, tempKind: "oneBar", heatRatio: 2.61 },
  Pluto: { massKg: 0.01303e24, diameterKm: 2376, densityKgM3: 1854, gravityMS2: 0.62, escapeKmS: 1.21, flattening: 0, rotationH: -153.2928, dayH: 153.282, tiltDeg: 119.51, yearDays: 90560, tropicalDays: null, periKm: 4434.987e6, aphKm: 7304.326e6, moons: 5, bondAlbedo: 0.72, inertiaFactor: null, tempK: 24, tempMaxK: 38, tempKind: "range", heatRatio: null },
} as const satisfies Record<string, PlanetFacts>;

export type FactBodyId = keyof typeof PLANET_FACTS;
export const hasFacts = (id: string): id is FactBodyId => Object.hasOwn(PLANET_FACTS, id);
