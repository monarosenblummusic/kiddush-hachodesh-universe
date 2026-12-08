/**
 * Every lesson, every commit (ARCHITECTURE 12.3 "Lesson facts" and "Lesson shape"): the script is valid, both
 * languages are complete, narration is at most 45 words, every name is registered, and every check holds.
 * An engine change that would make a lesson false fails here.
 */
import { describe, expect, it } from "vitest";
import { LESSONS } from "@khu/content";
import { parseLesson, validateLesson } from "@khu/lessons";
import { CHECKS, runCheck } from "./checks.ts";
import { ACTION_IDS, GOAL_IDS, OVERLAY_IDS } from "./registry.ts";

const REGISTRY = { overlays: OVERLAY_IDS, goals: GOAL_IDS, actions: ACTION_IDS, checks: Object.keys(CHECKS) };

describe("the lessons of Phase 3", () => {
  it("are the Prologue and Lessons 1–3, in order, with distinct ids", () => {
    expect(LESSONS.map((f) => f.lesson.id)).toEqual(["00-prologue", "01-month", "02-molad", "03-seeing"]);
    expect(LESSONS.map((f) => f.lesson.number)).toEqual([0, 1, 2, 3]);
  });

  for (const f of LESSONS) {
    describe(f.lesson.id, () => {
      it("is valid: schema, both languages, narration length, registered names", () => {
        expect(validateLesson(f.lesson, { he: f.he, en: f.en }, REGISTRY)).toEqual([]);
      });

      const lesson = parseLesson(f.lesson);
      for (const step of lesson.steps) {
        for (const [i, c] of (step.check ?? []).entries()) {
          it(`${step.id} check ${i + 1}: ${c.fn}${c.path ? `.${c.path}` : ""}`, () => {
            const r = runCheck(c);
            expect(r.ok, r.message).toBe(true);
          });
        }
      }
    });
  }
});

describe("PHASE3-AUDIT S7: citations and dates", () => {
  it("chapter 17 of the Rambam is cited by chapter only, as SPEC-RAMBAM section 0 does", () => {
    for (const f of LESSONS) for (const s of f.lesson.steps) for (const r of s.sources ?? []) if (r.work === "rambam") expect(r.ref, `${f.lesson.id}#${s.id}`).not.toMatch(/^17:/);
  });

  it("a civil year before 1582 in the narration is labelled Julian, in both languages (ARCHITECTURE 3)", () => {
    for (const f of LESSONS) {
      // A year stands alone: "1178", not part of a molad sign such as 7-2-1063.
      for (const [lang, text, word] of [["en", f.en, /Julian/], ["he", f.he, /יוליאני/]] as const) {
        for (const [k, v] of Object.entries(text as Record<string, string>)) {
          const early = [...v.matchAll(/(?<![-\d,])(1[0-5]\d\d)(?![-\d,])/g)].some((m) => Number(m[1]) < 1582 && Number(m[1]) > 999);
          if (early) expect(v, `${f.lesson.id} ${lang} ${k}`).toMatch(word);
        }
      }
    }
  });
});
