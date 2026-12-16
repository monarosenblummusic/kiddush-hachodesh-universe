/** U5: the planet card's numbers for people. */
import { describe, expect, it } from "vitest";
import { durationParts, numberText, sigText, timesText } from "./cardFormat.ts";

const strip = (s: string) => s.replace(/[⁦-⁩]/g, "");

describe("the planet card's numbers", () => {
  it("writes large and small numbers as powers of ten, three figures", () => {
    expect(sigText(1.89813e27, "en")).toBe("1.90 × 10²⁷");
    expect(sigText(3.828e26, "en")).toBe("3.83 × 10²⁶");
    expect(sigText(9.9996e6, "en")).toBe("1.00 × 10⁷");
    expect(sigText(0.00005, "en")).toBe("5.00 × 10⁻⁵");
  });

  it("writes ordinary numbers to three figures", () => {
    expect(sigText(1361.2, "en")).toBe("1,360");
    expect(sigText(9.82, "en")).toBe("9.82");
    expect(sigText(23.9345, "en")).toBe("23.9");
    expect(sigText(0.62, "en")).toBe("0.62");
  });

  it("keeps whole kilometres and counts whole, and temperature ranges as a range", () => {
    expect(strip(numberText({ key: "diameter", group: "size", value: 142984, unit: "km", tag: "real", timesEarth: null }, "en"))).toBe("142,984");
    expect(strip(numberText({ key: "moons", group: "motion", value: 293, unit: "count", tag: "real", timesEarth: null }, "en"))).toBe("293");
    expect(strip(numberText({ key: "temperature", group: "energy", value: 95, value2: 390, unit: "kelvin", tag: "real", timesEarth: null }, "en"))).toBe("95–390");
  });

  it("writes the ratio to the Earth to two figures under ten", () => {
    expect(strip(timesText(11.209, "en"))).toBe("11.2");
    expect(strip(timesText(0.3825, "en"))).toBe("0.38");
    expect(strip(timesText(317.83, "en"))).toBe("318");
  });

  it("writes how long the Sun takes in hours, days or years", () => {
    expect(durationParts(6.9e6)).toEqual({ n: 6.9e6 / 86400, unit: "days" });
    expect(durationParts(3600).unit).toBe("hours");
    expect(durationParts(1e9).unit).toBe("years");
  });
});
