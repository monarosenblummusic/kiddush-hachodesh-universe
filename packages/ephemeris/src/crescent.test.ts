import { describe, expect, it } from "vitest";
import { jdFromCivil } from "@khu/time";
import { JERUSALEM, crescent, horizontal, refraction, yallopArcv, yallopBand, yallopQ } from "./index.ts";

const DEG = Math.PI / 180;
/** Morning of a civil date in UT; crescent() takes the first sunset after it. */
const morning = (year: number, month: number, day: number) => jdFromCivil({ year, month, day, hour: 6 });

describe("Yallop's q-test (NAO Technical Note 69, checked 8 December 2026)", () => {
  // Bruin's geocentric width, equation 3.4: W = 15′ (1 − cos ARCL).
  const bruinW = (arclDeg: number) => 15 * (1 - Math.cos(arclDeg * DEG));

  it("the polynomial of equation 6.1", () => {
    expect(yallopArcv(0)).toBe(11.8371);
    expect(yallopArcv(1)).toBeCloseTo(11.8371 - 6.3226 + 0.7319 - 0.1018, 12);
  });

  it("the paper's derivations of the band limits (section 6): ARCL 12°, 8.5° and 8°, DAZ 0", () => {
    expect(yallopQ(12, bruinW(12))).toBeCloseTo(0.216, 3);
    expect(Math.abs(yallopQ(8.5, bruinW(8.5)) - -0.232)).toBeLessThan(0.001); // the paper gives three decimals
    expect(yallopQ(8, bruinW(8))).toBeCloseTo(-0.293, 3);
  });

  it.each([
    [0.5, "A"],
    [0.2161, "A"],
    [0.216, "B"],
    [0, "B"],
    [-0.014, "C"],
    [-0.16, "D"],
    [-0.232, "E"],
    [-0.293, "F"],
    [-1, "F"],
  ] as const)("q = %s is band %s (Table 5; a limit belongs to the band below it)", (q, band) => {
    expect(yallopBand(q)).toBe(band);
  });
});

describe("refraction", () => {
  it("is the lift horizontal() applies", () => {
    const t = morning(2028, 4, 25) + 0.5;
    const withAir = horizontal("Moon", t, JERUSALEM, true).alt;
    const airless = horizontal("Moon", t, JERUSALEM, false).alt;
    expect(withAir - airless).toBeCloseTo(refraction(airless), 6);
  });

  it("is about 34′ at the horizon and small high up", () => {
    expect(refraction(0) * 60).toBeGreaterThan(28);
    expect(refraction(0) * 60).toBeLessThan(36);
    expect(refraction(45) * 60).toBeLessThan(1.2);
    expect(refraction(89)).toBeGreaterThanOrEqual(0);
  });
});

describe("crescent(): the Prologue's evening, 25 April 2028 (STORYBOARDS 2)", () => {
  const r = crescent(morning(2028, 4, 25), JERUSALEM);

  it("the Moon is 10.0° from the Sun along the ecliptic, 9.2° high at sunset", () => {
    expect(r.deltaLonDeg).toBeCloseTo(10.0, 1);
    expect(r.moonAltDeg).toBeCloseTo(9.2, 1);
  });

  it("it sets 52 minutes after the Sun and is 20½ hours old", () => {
    expect(Math.round(r.lagMin!)).toBe(52);
    expect(r.ageH).toBeCloseTo(20.5, 1);
  });

  it("Yallop's best time is sunset plus four ninths of the lag", () => {
    expect(r.bestTime! - r.sunset).toBeCloseTo((4 / 9) * (r.moonset! - r.sunset), 9);
  });

  it("is a band where the crescent can be seen without a telescope", () => {
    expect(["A", "B"]).toContain(r.band);
  });

  it("the bright edge faces the Sun: the Sun is below the Moon, a little to the left (south)", () => {
    expect(Math.abs(r.brightLimbDeg)).toBeLessThan(45);
    expect(r.brightLimbDeg).toBeLessThan(0);
    expect(r.sunAzDeg).toBeLessThan(r.moonAzDeg);
  });

  it("the angle on the sky is smaller from the ground than from the Earth's centre (parallax)", () => {
    expect(r.elongationDeg).toBeLessThan(r.arclDeg);
    expect(r.arclDeg - r.elongationDeg).toBeGreaterThan(0.5);
    expect(r.arclDeg - r.elongationDeg).toBeLessThan(1.1);
  });
});

describe("crescent(): Lesson 3's other evening, 30 October 2027 (STORYBOARDS 3, Lesson 3)", () => {
  const r = crescent(morning(2027, 10, 30), JERUSALEM);

  it("the older Moon, 13.3° from the Sun and 25 hours old, is only 2.8° high", () => {
    expect(r.deltaLonDeg).toBeCloseTo(13.3, 1);
    expect(Math.round(r.ageH)).toBe(25);
    expect(r.moonAltDeg).toBeCloseTo(2.8, 1);
  });

  it("sets 19 minutes after the Sun, and Yallop says it cannot be seen", () => {
    expect(Math.round(r.lagMin!)).toBe(19);
    expect(r.band).toBe("F");
  });
});

describe("crescent(): when the Moon sets first", () => {
  it("the evening before a new moon has a negative lag and no q", () => {
    // New moon of 2024-04-08 18:21 UT; that evening the Moon sets with or before the Sun.
    const r = crescent(morning(2024, 4, 7), JERUSALEM);
    expect(r.lagMin!).toBeLessThan(0);
    expect(r.q).toBeNull();
    expect(r.band).toBeNull();
  });
});
