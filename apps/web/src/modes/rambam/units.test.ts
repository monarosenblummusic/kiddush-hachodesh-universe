/**
 * Unit D (RAMBAM-SECTION-PLAN 6, phase R2): every figure a beat states is a check that CI runs, every number in a
 * beat's words is one of those checked values, the halachot are in content/sources with an English rendering, and
 * the words follow the owner's writing rule.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { visibility } from "@khu/calendar";
import { CONSTANTS, TOLERANCES } from "@khu/rambam-model";
import { AssertionSchema } from "@khu/lessons";
import { CHECKS, runCheck } from "../learn/checks.ts";
import { formatAngle } from "../calculator/format.ts";
import { RAMBAM_SECTION_CHECKS } from "./checks.ts";
import { ENLARGE_SUN, apogeeRow } from "./logic.ts";
import { HALACHOT, halacha, rendering } from "./sources.ts";
import { SUN_EXAMPLE_N, UNITS, UNIT_D } from "./units.ts";
import { showValue } from "./values.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";
import renderings from "./locales/renderings.en.json";

const placeholders = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!);

describe("Unit D's checks (CLAUDE.md: every factual claim has a check CI runs)", () => {
  it("the section's checks are in the check runner, under the calendar's name, without taking another's place", () => {
    for (const [k, fn] of Object.entries(RAMBAM_SECTION_CHECKS)) {
      expect(k).toMatch(/^calendar\./);
      expect(CHECKS[k], k).toBe(fn);
    }
  });

  it("every value and check of every beat is a valid assertion and passes", () => {
    let count = 0;
    for (const b of UNIT_D) {
      for (const a of [...Object.values(b.values).map((v) => v.a), ...b.checks]) {
        expect(AssertionSchema.safeParse(a).success, `${b.id} ${a.fn}`).toBe(true);
        const r = runCheck(a);
        expect(r.ok, `${b.id}: ${r.message}`).toBe(true);
        count++;
      }
    }
    expect(count).toBeGreaterThan(45);
  });

  it("the govah's line types the calendar's daily thirds, in both languages (R2 audit S3)", () => {
    const daily = RAMBAM_SECTION_CHECKS["calendar.apogeeDailyThirds"]!();
    expect(daily).toBe(9);
    for (const loc of [en, he]) expect(loc.rambam.line.apogee).toContain(`× ${daily}‴`);
  });

  it("each figure a beat quotes from the Rambam is in the halacha's Hebrew (R2 audit S3)", () => {
    const quotes = UNIT_D.flatMap((b) => (b.quotes ?? []).map(([id, phrase]) => ({ b: b.id, id, phrase })));
    expect(quotes.length).toBeGreaterThanOrEqual(5);
    for (const q of quotes) expect(halacha(q.id).text, `${q.b} ${q.id}`).toContain(q.phrase);
  });

  it("the check runner does not carry the halachot into the main bundle (R2 re-check N1)", () => {
    const src = readFileSync(new URL("./checks.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/from "\.\/sources|content\/sources/);
  });

  it("each beat that states a figure has checks, and only beats that say so are text only", () => {
    for (const b of UNIT_D) {
      const n = Object.keys(b.values).length + b.checks.length;
      if (b.textOnly) expect(n, b.id).toBe(0);
      else expect(n, b.id).toBeGreaterThan(0);
    }
  });

  it("every number in a beat's words is a placeholder filled by a checked value, in both languages", () => {
    for (const b of UNIT_D) {
      for (const loc of [en, he]) {
        const d = loc.rambam.d[b.id as keyof typeof loc.rambam.d];
        const used = placeholders(d.say).concat(b.predict ? placeholders(loc.rambam.predict.reveal) : []);
        for (const p of used) expect(b.values[p], `${b.id} {{${p}}}`).toBeDefined();
      }
      const usedEn = placeholders(en.rambam.d[b.id as keyof typeof en.rambam.d].say).concat(b.predict ? placeholders(en.rambam.predict.reveal) : []);
      for (const k of Object.keys(b.values)) expect(usedEn, `${b.id} value ${k} is never shown`).toContain(k);
    }
  });

  it("the worked example shows the calendar's true Sun for 14 Tammuz 4938, 104°59′25″", () => {
    const d8 = UNIT_D.find((b) => b.id === "d8")!;
    const v = visibility(4938, 4, 14);
    expect(v.N).toBe(SUN_EXAMPLE_N);
    expect(showValue(d8.values.trueSun!)).toBe(formatAngle(v.trueSun));
    expect(showValue(d8.values.trueSun!)).toBe("104°59′25″");
    expect(showValue(d8.values.meanSun!)).toBe(formatAngle(v.meanSun));
  });

  it("formats a value as the beat shows it", () => {
    const d3 = UNIT_D.find((b) => b.id === "d3")!;
    expect(showValue(d3.values.fit!)).toBe("0.50");
    expect(showValue(d3.values.greatest!)).toBe("1°59′18″");
    expect(showValue(UNIT_D.find((b) => b.id === "d6")!.values.years!)).toBe("66");
    expect(showValue(UNIT_D.find((b) => b.id === "d4")!.values.eday!)).toBe("1,803,407");
  });

  // R3 audit S7: the size is now 2;04,54 (owner, 16 December 2026). The title cannot be renamed under the guard.
  it("the cards' fixed claims hold: 1°59′ at most, within 1′, 2;04,45, 1½″ in ten days, six times", () => {
    expect(runCheck({ fn: "calendar.sunEquation", args: [90], equals: "1°59′" }).ok).toBe(true);
    expect(en.rambam.card.equation.text).toContain("1°59′");
    expect(TOLERANCES.sunEquationFit_arcmin).toBe(1);
    expect(en.rambam.card.eccentric.sizes).toContain("within 1′");
    expect(CONSTANTS.sunEccentricity).toBeCloseTo(2 + 4 / 60 + 54 / 3600, 12);
    expect(en.rambam.card.eccentric.sizes).toContain("2;04,54");
    // The size is the Rambam's table's, so no outside author is named for it (owner, 16 December 2026).
    for (const loc of [en, he]) expect(JSON.stringify(loc)).not.toMatch(/Battani|בתאני/);
    expect(apogeeRow(10)).toBe(90);
    expect(en.rambam.card.govah.text).toContain("1½″ in ten days");
    expect(ENLARGE_SUN.sun).toBe(6);
    expect(en.rambam.scale.enlargedNote).toContain("six times");
    expect(en.rambam.why.enlarged).toContain("six times");
  });
});

describe("Unit D's halachot (content/sources)", () => {
  const shown = UNIT_D.flatMap((b) => b.halachot);
  it("covers chapters 11 to 13 in order, every halacha once", () => {
    const want = [...HALACHOT.values()].filter((h) => h.chapter >= 11 && h.chapter <= 13).map((h) => h.id);
    expect(shown).toEqual(want);
    expect(shown).toHaveLength(30);
  });

  it("each is the Rambam's Hebrew, not yet proofread, with a fresh English rendering", () => {
    for (const id of shown) {
      const h = halacha(id);
      expect(h.text).toMatch(/[א-ת]/);
      expect(h.proofread).toBe(false);
      expect(rendering(id), id).toMatch(/\w/);
    }
    expect(Object.keys(renderings).filter((k) => !k.startsWith("_")).sort()).toEqual([...shown].sort());
  });

  it("the renderings keep the Rambam's figures of the worked examples", () => {
    expect(rendering("kh.13.10")).toContain("104 degrees, 59 minutes and 25 seconds");
    expect(rendering("kh.12.2")).toContain("105 degrees, 37 minutes and 25 seconds");
    expect(rendering("kh.13.7")).toContain("one degree and 46 minutes");
    expect(rendering("kh.11.12")).toContain("259°29′50″");
  });
});

describe("units A–G (plan 6)", () => {
  // R3 audit S7: since R3 Units D and E are built. The title cannot be renamed under the guard.
  it("lists the seven units in order; R2 builds only Unit D", () => {
    expect(UNITS.map((u) => u.id)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["b", "c", "d", "e", "f"]);
    expect(UNIT_D.length).toBeGreaterThanOrEqual(5);
    expect(UNIT_D.length).toBeLessThanOrEqual(8);
    expect(UNIT_D.filter((b) => b.predict)).toHaveLength(1);
  });
});

describe("the owner's writing rule (CLAUDE.md, 10 December 2026)", () => {
  const leaves = (o: object): string[] => Object.values(o).flatMap((v) => (typeof v === "object" && v !== null ? leaves(v) : [String(v)]));
  const all = [...leaves(en), ...leaves(he), ...Object.entries(renderings as Record<string, string>).filter(([k]) => !k.startsWith("_")).map(([, v]) => v)];
  it("has no exclamation marks and no praise for the reader", () => {
    for (const s of all) {
      expect(s, s).not.toContain("!");
      expect(s, s).not.toMatch(/well done|great job|excellent|good job|כל הכבוד|יפה מאוד|מצוין/i);
    }
  });

  it("names no author of the last hundred years (owner's rule of 16 December 2026)", () => {
    for (const s of all) expect(s, s).not.toMatch(/Neugebauer|Touger|Kapach|Feldman|Ajdler|Rabinovitch|Kanievsky|Chazon Ish|Gandz|Goldstein|Chabás/i);
  });
});
