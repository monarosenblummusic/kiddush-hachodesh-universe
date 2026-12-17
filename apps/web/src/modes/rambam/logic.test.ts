/**
 * The Rambam section's logic (phase R2): the day clock, the rows as the calendar holds them, dragging the mean Sun,
 * the honesty tags, and the rule that the section never touches the app's clock or the universe.
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEG, EPOCH_EDAY, hebrewToEday, meanPositions, visibility, visibilityForN } from "@khu/calendar";
import { CONSTANTS } from "@khu/rambam-model";
import { formatAngle } from "../calculator/format.ts";
import {
  DAILY_SUN_DEG,
  DEFAULT_LAYERS,
  ENLARGE_SUN,
  apogeeRow,
  decompose,
  eveningOfN,
  mazalOf,
  meanSunSum,
  nForMeanSun,
  nFromHebrew,
  sectionTag,
  sunEquationOf,
  sunItems,
  sunRow,
  sunView,
  trueSunTenDays,
  yearWindow,
} from "./logic.ts";
import { RAMBAM_DEFAULT_N, rambamLink } from "./nav.ts";

describe("the section's day clock (plan 5.3)", () => {
  it("counts whole days from the evening that begins 3 Nisan 4938", () => {
    expect(nFromHebrew(4938, 1, 3)).toBe(0);
    expect(nFromHebrew(4938, 2, 2)).toBe(29);
    expect(nFromHebrew(4938, 4, 14)).toBe(100);
    expect(nFromHebrew(5787, 7, 1)).toBe(hebrewToEday(5787, 7, 1) - EPOCH_EDAY);
  });

  it("refuses a date before the epoch or a date that does not exist", () => {
    expect(nFromHebrew(4938, 1, 2)).toBeNull();
    expect(nFromHebrew(4000, 7, 1)).toBeNull();
    expect(nFromHebrew(5786, 13, 1)).toBeNull();
    expect(nFromHebrew(5787, 1, 31)).toBeNull();
    expect(nFromHebrew(4938.5, 1, 3)).toBeNull();
  });

  it("names the evening: 14 Tammuz 4938 begins on the night of Shabbat, the epoch on the night of Thursday", () => {
    expect(eveningOfN(100)).toEqual({ y: 4938, m: 4, d: 14, weekday: 6 });
    expect(eveningOfN(0)).toEqual({ y: 4938, m: 1, d: 3, weekday: 4 });
    for (const n of [0, 1, 29, 100, 365, 12345, 300000]) {
      const h = eveningOfN(n);
      expect(nFromHebrew(h.y, h.m, h.d)).toBe(n);
    }
  });

  it("the slider spans the Hebrew year of the evening, clipped at the epoch", () => {
    expect(yearWindow(100)).toEqual({ start: 0, end: hebrewToEday(4939, 7, 1) - EPOCH_EDAY - 1 });
    for (const n of [0, 177, 178, 1000, 54321]) {
      const w = yearWindow(n);
      expect(w.start).toBeLessThanOrEqual(n);
      expect(w.end).toBeGreaterThanOrEqual(n);
      expect(w.end - w.start).toBeLessThan(386);
    }
  });

  it("opens on the Rambam's example for the Sun, and writes its fields for the address bar", () => {
    expect(RAMBAM_DEFAULT_N).toBe(nFromHebrew(4938, 4, 14));
    expect(rambamLink({ unit: null, n: 5, step: 3 })).toEqual({ rn: 5 });
    expect(rambamLink({ unit: "d", n: 100, step: 7 })).toEqual({ ru: "d", rn: 100, rs: 7 });
  });
});

describe("the rows of 12:1–2, as the calendar holds them", () => {
  it("one day of the mean Sun is 59′08″ and of the govah 9 thirds", () => {
    expect(sunRow(1)).toBe(59 * 60 + 8);
    expect(apogeeRow(10)).toBe(90);
    expect(DAILY_SUN_DEG).toBeCloseTo(3548 / 3600, 12);
  });

  it("adds the rows as the calendar does, so the line's total is the calendar's mean Sun", () => {
    expect(decompose(12345)).toEqual([
      { period: 10000, count: 1 },
      { period: 1000, count: 2 },
      { period: 100, count: 3 },
      { period: 29, count: 1 },
      { period: 10, count: 1 },
      { period: 1, count: 6 },
    ]);
    expect(decompose(100)).toEqual([{ period: 100, count: 1 }]);
    for (const n of [0, 1, 9, 29, 100, 354, 1000, 12345, 999999, 2000000]) expect(meanSunSum(n).total).toBe(meanPositions(n).meanSun);
    expect(formatAngle(meanSunSum(100).total)).toBe("105°37′25″");
  });

  it("reads the table as the calendar does", () => {
    expect(sunEquationOf(65)).toBe(106 * 60);
    expect(sunEquationOf(200)).toBe(sunEquationOf(160));
    for (const n of [0, 100, 1234, 5678]) {
      const v = visibilityForN(n);
      expect(Math.abs(v.sunEq)).toBe(sunEquationOf(v.sunCourseDeg));
    }
  });

  it("places a longitude in its mazal (11:8–9)", () => {
    expect(mazalOf(70 * DEG + 30 * 60 + 40)).toEqual({ sign: 2, within: 10 * DEG + 30 * 60 + 40 });
    expect(mazalOf(320 * DEG)).toEqual({ sign: 10, within: 20 * DEG });
  });

  it("the true Sun moves slowest near the govah and fastest opposite it", () => {
    expect(trueSunTenDays(0)).toBeLessThan(sunRow(10));
    expect(trueSunTenDays(180)).toBeGreaterThan(sunRow(10));
  });

  it("names one stretch for each: the course from 5° before to 5° after, by the table of 13:4 (R2 audit S2)", () => {
    // Around the govah the equation goes from added to subtracted; around the opposite point, the other way.
    expect(trueSunTenDays(0)).toBe(sunRow(10) - sunEquationOf(355) - sunEquationOf(5));
    expect(trueSunTenDays(180)).toBe(sunRow(10) + sunEquationOf(175) + sunEquationOf(185));
    expect(trueSunTenDays(0)).toBe(9 * DEG + 31 * 60 + 23);
    expect(trueSunTenDays(180)).toBe(10 * DEG + 13 * 60 + 23);
  });
});

describe("the Sun of 14 Tammuz 4938 (13:9–10)", () => {
  it("is the calendar's 104°59′25″, drawn by packages/rambam-model", () => {
    const s = sunView(100, false);
    expect(s.v).toEqual(visibility(4938, 4, 14));
    expect(formatAngle(s.v.trueSun)).toBe("104°59′25″");
    expect(s.model.arcs.find((a) => a.id === "sun.true")!.value).toBe(s.v.trueSun);
    expect(s.model.closureArcsec).not.toBeNull();
  });

  it("enlarged, the eccentricity is six times al-Battani's and the arcs at the Earth are not to scale", () => {
    expect(ENLARGE_SUN.sun).toBe(6);
    expect(ENLARGE_SUN.sun).toBe(CONSTANTS.enlarge.sun);
    const s = sunView(100, true);
    expect(s.model.eccentricity).toBeCloseTo(6 * CONSTANTS.sunEccentricity, 12);
    expect(s.model.arcs.find((a) => a.id === "sun.equation")!.toScale).toBe(false);
    expect(s.model.arcs.find((a) => a.id === "sun.true")!.value).toBe(s.v.trueSun);
    expect(s.model.closureArcsec).toBeNull();
  });
});

describe("dragging the mean Sun chooses another evening (plan 5.5; SPEC-RAMBAM-MODEL 9.4)", () => {
  const meanDeg = (n: number) => meanPositions(n).meanSun / DEG;
  it("lands on the evening whose mean Sun is at the dragged direction", () => {
    for (const n of [0, 100, 365, 4000, 123456]) {
      for (const from of [n - 150, n - 30, n, n + 1, n + 90, n + 170]) {
        if (from < 0) continue;
        expect(nForMeanSun(meanDeg(n), from)).toBe(n);
      }
    }
  });

  it("between two evenings, takes the nearer, and never goes before the epoch", () => {
    const half = (meanDeg(100) + meanDeg(101)) / 2;
    expect([100, 101]).toContain(nForMeanSun(half, 100));
    expect(nForMeanSun(meanDeg(100) + 0.1, 90)).toBe(100);
    expect(nForMeanSun(meanDeg(0) - 30, 0)).toBeGreaterThanOrEqual(0);
  });
});

describe("honesty: the tag is computed from what is on screen (SPEC-RAMBAM-MODEL 9.1)", () => {
  it("the Rambam's figures stand beside the drawn tag; circles at true proportions are a Model", () => {
    const t = sectionTag(sunItems(DEFAULT_LAYERS, false, true));
    expect(t.rambam).toBe(true);
    expect(t.drawn).toBe("model");
  });

  it("enlarged, the weakest item is an Illustration, and it heads the list", () => {
    const t = sectionTag(sunItems(DEFAULT_LAYERS, true, true));
    expect(t.drawn).toBe("illustration");
    expect(t.list[0]).toEqual({ tag: "illustration", why: "enlarged" });
    expect(t.list[t.list.length - 1]!.tag).toBe("rambam");
    // Enlarged, the list no longer says the angles are drawn at his figures (R2 audit S4).
    expect(t.list[t.list.length - 1]!.why).toBe("figuresEnlarged");
  });

  it("with only his figures on screen, only the Rambam's calculation shows", () => {
    const t = sectionTag(sunItems({ mazalot: false, circles: false, arcs: true, labels: true }, false, true));
    expect(t).toEqual({ rambam: true, drawn: null, list: [{ tag: "rambam", why: "figures" }] });
  });

  it("an enlarged view with nothing drawn at the enlarged size is not an Illustration", () => {
    expect(sectionTag(sunItems({ mazalot: true, circles: false, arcs: false, labels: true }, true, true)).drawn).toBe("model");
  });
});

describe("the section stands apart from the universe (ARCHITECTURE 6.4)", () => {
  const dir = new URL(".", import.meta.url);
  const files = readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts"));
  it("no file of the section imports the world, the clock, the renderer, three or the ephemeris", () => {
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) {
      const src = readFileSync(new URL(f, dir), "utf8");
      const imports = [...src.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]!);
      for (const i of imports) {
        expect(i, `${f} imports ${i}`).not.toMatch(/world\/|render\/|^three|@react-three|@khu\/ephemeris|@khu\/sky/);
      }
    }
  });

  it("the main bundle reaches the section only through a dynamic import", () => {
    const app = readFileSync(new URL("../../App.tsx", import.meta.url), "utf8");
    expect(app).toMatch(/lazy\(\(\) => import\("\.\/modes\/rambam\/RambamMode\.tsx"\)\)/);
    expect(app).not.toMatch(/from "\.\/modes\/rambam\/RambamMode/);
  });
});

describe("the spheres view is the section's own small scene (ARCHITECTURE 6.4, Rambam row)", () => {
  const dir = new URL("./spheres/", import.meta.url);
  it("only the spheres folder imports three, and it imports nothing of the universe", () => {
    const files = readdirSync(dir).filter((f) => /\.tsx?$/.test(f));
    expect(files).toEqual(["Spheres3D.tsx"]);
    const src = readFileSync(new URL("Spheres3D.tsx", dir), "utf8");
    const imports = [...src.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]!);
    expect(imports).toContain("@react-three/fiber");
    for (const i of imports) expect(i, i).not.toMatch(/world\/|render\/|@khu\/ephemeris|@khu\/sky|\.\.\/\.\.\//);
  });

  it("is reached only through a dynamic import, so it stays out of the section's first load", () => {
    const mode = readFileSync(new URL("./RambamMode.tsx", import.meta.url), "utf8");
    expect(mode).toMatch(/lazy\(\(\) => import\("\.\/spheres\/Spheres3D\.tsx"\)\)/);
    expect(mode).not.toMatch(/from "\.\/spheres\//);
  });
});
