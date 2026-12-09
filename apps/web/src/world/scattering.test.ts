import { describe, expect, it } from "vitest";
import { EARTH_AIR, SCATTERING, densities, horizonTint, opticalDepth, skyRadiance, transmittanceToTop } from "./scattering.ts";

const DEG = Math.PI / 180;
const enu = (altDeg: number, azDeg: number) => ({
  x: Math.cos(altDeg * DEG) * Math.sin(azDeg * DEG),
  y: Math.cos(altDeg * DEG) * Math.cos(azDeg * DEG),
  z: Math.sin(altDeg * DEG),
});
const Y = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

describe("the Earth's air, from its source (Hillaire 2020; STATUS step 12)", () => {
  it("holds the source's numbers", () => {
    expect(EARTH_AIR.bottomKm).toBe(6360);
    expect(EARTH_AIR.topKm).toBe(6460);
    expect(EARTH_AIR.rayleighPerKm).toEqual([0.005802, 0.013558, 0.0331]);
    expect(EARTH_AIR.rayleighScaleKm).toBe(8);
    expect(EARTH_AIR.mieScatteringPerKm).toBe(0.003996);
    expect(EARTH_AIR.mieExtinctionPerKm).toBe(0.00444);
    expect(EARTH_AIR.mieScaleKm).toBe(1.2);
    expect(EARTH_AIR.mieG).toBe(0.8);
    expect(EARTH_AIR.ozonePerKm).toEqual([0.00065, 0.001881, 0.000085]);
  });

  it("ozone is a tent: none at 10 and 40 km, whole at 25 km", () => {
    expect(densities(10).ozone).toBeCloseTo(0, 12);
    expect(densities(25).ozone).toBeCloseTo(1, 12);
    expect(densities(40).ozone).toBeCloseTo(0, 12);
    expect(densities(5).ozone).toBe(0);
    expect(densities(17.5).ozone).toBeCloseTo(0.5, 12);
  });

  it("the optical depth straight up from the ground is the closed form: β·H for air and haze, β·15 km for ozone", () => {
    const a = EARTH_AIR;
    // Exponential layers cut at 100 km: β·H·(1 − e^(−100/H)).
    const ray = a.rayleighPerKm.map((b) => b * a.rayleighScaleKm * (1 - Math.exp(-100 / a.rayleighScaleKm)));
    const mie = a.mieExtinctionPerKm * a.mieScaleKm;
    const expected = [0, 1, 2].map((i) => ray[i]! + mie + a.ozonePerKm[i]! * 15);
    const got = opticalDepth(0, 1);
    for (let i = 0; i < 3; i++) expect(got[i]).toBeCloseTo(expected[i]!, 4);
    // Blue light is taken out about five times as much as red (Rayleigh's λ⁻⁴).
    expect(got[2] / got[0]).toBeGreaterThan(4);
  });

  it("a ray that meets the ground lets nothing through", () => {
    expect(transmittanceToTop(0, -0.1)).toEqual([0, 0, 0]);
    expect(transmittanceToTop(10, Math.cos(92 * DEG))[0]).toBeGreaterThan(0); // from 10 km up the horizon dips 3.2°: 2° below level clears the ground
    expect(transmittanceToTop(10, Math.cos(95 * DEG))).toEqual([0, 0, 0]);
  });

  it("reddens the setting Sun: at the horizon red gets through far better than blue", () => {
    const t = transmittanceToTop(0.002, 0);
    expect(t[0]).toBeGreaterThan(0.01);
    expect(t[2]).toBeLessThan(t[0] / 50);
    const high = transmittanceToTop(0.002, Math.sin(60 * DEG));
    expect(high[1]).toBeGreaterThan(0.8);
  });
});

describe("the sky it makes (ARCHITECTURE 5.6)", () => {
  const sunAt = (alt: number) => enu(alt, 180);
  const lumAt = (viewAlt: number, viewAz: number, sunAlt: number) => Y(SCATTERING.skyLuminance(enu(viewAlt, viewAz), sunAt(sunAlt), 2));

  it("is tagged Model", () => {
    expect(SCATTERING.tag).toBe("model");
  });

  it("a clear day sky: the zenith is about a thousand cd/m² with the Sun 45° up, and blue", () => {
    const z = SCATTERING.skyLuminance(enu(90, 0), sunAt(45), 2);
    // Single scattering by clean air alone, by hand: E·β·H·phase·T = 126,382 × 0.108 × 0.0895 × 0.85 ≈ 1,040 cd/m² in
    // green. Hazier real skies measure a few thousand; this source's air is clean and its ground black.
    expect(Y(z)).toBeGreaterThan(900);
    expect(Y(z)).toBeLessThan(5000);
    expect(z[2]).toBeGreaterThan(z[0] * 1.5);
  });

  it("is paler and brighter low down than overhead, away from the Sun", () => {
    const zenith = SCATTERING.skyLuminance(enu(90, 0), sunAt(30), 2);
    const low = SCATTERING.skyLuminance(enu(5, 0), sunAt(30), 2);
    expect(Y(low)).toBeGreaterThan(Y(zenith));
    expect(low[2] / low[0]).toBeLessThan(zenith[2] / zenith[0]);
  });

  it("is brightest near the Sun (the haze's forward glow)", () => {
    expect(lumAt(30, 180, 25)).toBeGreaterThan(2 * lumAt(30, 0, 25));
  });

  it("darkens as the Sun sinks, and by astronomical night is far below a dark sky's 2×10⁻⁴ cd/m² of starlight and airglow", () => {
    let last = Infinity;
    for (let sunAlt = 30; sunAlt >= -20; sunAlt -= 2) {
      const l = lumAt(90, 0, sunAlt);
      expect(l).toBeLessThan(last);
      last = l;
    }
    // Civil twilight's end (Sun 6° down): the zenith is a few cd/m².
    expect(lumAt(90, 0, -6)).toBeGreaterThan(0.1);
    expect(lumAt(90, 0, -6)).toBeLessThan(50);
    expect(lumAt(90, 0, -18)).toBeLessThan(2e-4);
  });

  it("after sunset the glow sits low over the place the Sun went down", () => {
    expect(lumAt(3, 180, -3)).toBeGreaterThan(lumAt(3, 0, -3));
  });

  it("transmittance follows the same air", () => {
    const t = SCATTERING.transmittance(enu(0.5, 0), 2);
    expect(t[2]).toBeLessThan(t[0]);
    expect(SCATTERING.transmittance(enu(90, 0), 2)[1]).toBeGreaterThan(0.85);
  });

  it("radiance scales with the sunlight: skyRadiance is per lux of sunlight", () => {
    const r = skyRadiance(0.002, enu(90, 0), sunAt(45));
    const l = SCATTERING.skyLuminance(enu(90, 0), sunAt(45), 2);
    expect(l[1] / r[1]).toBeCloseTo(126382, -1);
  });
});

describe("horizonTint: the Sun, Moon and stars low in the sky (ARCHITECTURE 5.6)", () => {
  it("is 1 overhead and falls toward the horizon, never below 0", () => {
    const z = horizonTint(90);
    for (const c of z) expect(c).toBeCloseTo(1, 6);
    let last = [2, 2, 2];
    for (let alt = 90; alt >= 0; alt -= 1) {
      const t = horizonTint(alt);
      for (let c = 0; c < 3; c++) {
        expect(t[c]).toBeLessThanOrEqual(last[c]! + 1e-9);
        expect(t[c]).toBeGreaterThanOrEqual(0);
      }
      last = [...t];
    }
  });
  it("reddens: at 2° up blue is dimmed far more than red, and it is the air's own transmittance relative to the zenith", () => {
    const t = horizonTint(2);
    expect(t[2]).toBeLessThan(t[0] / 3);
    const direct = SCATTERING.transmittance(enu(30, 0), 2);
    const zenith = SCATTERING.transmittance(enu(90, 0), 2);
    const tint = horizonTint(30);
    for (let c = 0; c < 3; c++) expect(tint[c]).toBeCloseTo(direct[c]! / zenith[c]!, 2);
  });
  it("below the horizon it holds the horizon's value (what is drawn there is hidden by the ground)", () => {
    expect(horizonTint(-3)).toEqual(horizonTint(0));
  });
});
