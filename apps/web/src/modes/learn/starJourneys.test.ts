/**
 * Journeys 4 and 5 (JOURNEYS 6, U3), every commit, held to the rules journeys.test.ts and journeyWords.test.ts
 * hold Journeys 1–3 to: valid scripts in both languages, 6 to 9 beats from the hilltop and back, every check holds
 * and states the number of docs/reference/journeys-numbers.json with its tolerance, every J4 and J5 number is stated
 * or listed with a reason, and every number in the words is a check's number. Plus what a place among the stars
 * needs: each beat in space faces its star, and deep time is set and then put back.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STAR_JOURNEYS } from "@khu/content/journeys";
import { parseLesson, validateLesson, type Assertion } from "@khu/lessons";
import { CHECKS, runCheck } from "./checks.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";
import { ACTION_IDS, GOAL_IDS, OVERLAY_IDS } from "./registry.ts";
import { contextAt, resolveTime, targetObserver } from "./cues.ts";
import { LESSON_LIST, learnPath } from "./runtime.ts";

type Entry = { id: string; value: unknown; tolerance: number | number[] };
const NUMBERS = (JSON.parse(readFileSync(new URL("../../../../../docs/reference/journeys-numbers.json", import.meta.url), "utf8")) as { numbers: Entry[] }).numbers;
const entry = (id: string) => NUMBERS.find((e) => e.id === id);
const REGISTRY = { overlays: OVERLAY_IDS, goals: GOAL_IDS, actions: ACTION_IDS, checks: [...Object.keys(CHECKS), ...Object.keys(JOURNEY_CHECKS)] };

/** Ids Journeys 4 and 5 do not state, and why. */
const NOT_STATED: Record<string, string> = {
  "J5-side-1000": "Journey 5's beats stop at 500 light-years, where the figure is already gone (JOURNEYS 6, Journey 5 beat 4)",
};

/** Numbers in the words that are not measurements: `journey/step:number` → why. */
const DATE = "a date the step's time cue sets";
const NOT_MEASURED: Record<string, string> = {
  "j4-sun-as-star/noon:1": DATE,
  "j4-sun-as-star/noon:5787": DATE,
  "j4-sun-as-star/out:100": "a distance of the flight, the argument of J4-sun-100, checked in the step",
  "j4-sun-as-star/out:1,000": "a distance of the flight, the argument of J4-sun-1000, checked in the step",
  "j4-sun-as-star/out:10,000": "a distance of the flight, the argument of J4-sun-10000, checked in the step",
  "j4-sun-as-star/sirius:-1.44": "Sirius's magnitude from home (HYG v4.1), the argument of J4-as-sirius, checked in the step",
  "j4-sun-as-star/time:1": DATE,
  "j4-sun-as-star/time:5787": DATE,
  "j4-sun-as-star/fade:6.5": "the naked-eye limit (SPEC-SKY), the argument of J4-limit, checked in the step",
  "j5-orion/gone:100": "the step's distance, the argument of J5-side-100, checked in the step",
  "j5-orion/gone:500": "the step's distance, the argument of J5-side-500, checked in the step",
  "j5-orion/dipper:100": "the step's distance, the argument of J5-dipper-100, checked in the step",
  "j5-orion/deep:100,000": "the deep-time dial's setting, the step's own time cue",
};

describe("the Journeys of U3", () => {
  it("are Journeys 4 and 5, in order, each a lesson of kind journey, and the player lists them after Journeys 1–3", () => {
    expect(STAR_JOURNEYS.map((f) => f.lesson.id)).toEqual(["j4-sun-as-star", "j5-orion"]);
    for (const f of STAR_JOURNEYS) expect(parseLesson(f.lesson).kind).toBe("journey");
    expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(learnPath("/journey/j5-orion", "#deep")).toEqual({ lesson: "j5-orion", step: "deep" });
  });

  for (const f of STAR_JOURNEYS) {
    const lesson = parseLesson(f.lesson);
    describe(lesson.id, () => {
      it("is valid: schema, both languages, narration length, registered names", () => {
        expect(validateLesson(f.lesson, { he: f.he, en: f.en }, REGISTRY)).toEqual([]);
      });
      it("has 6 to 9 beats, starts and ends on the hilltop (JOURNEYS 1.2 rule 5)", () => {
        const steps = lesson.steps;
        expect(steps.length).toBeGreaterThanOrEqual(6);
        expect(steps.length).toBeLessThanOrEqual(9);
        const hill = (s: (typeof steps)[number]) => s.observer?.ctl === "stand" && s.observer.site === "jerusalem";
        expect(hill(steps[0]!)).toBe(true);
        expect(hill(steps[steps.length - 1]!)).toBe(true);
      });
      it("each beat that stands on the Earth and faces a body has it above the ground (U2-AUDIT B3)", () => {
        for (const [i, step] of lesson.steps.entries()) {
          const cue = step.observer;
          if (!cue || cue.ctl !== "stand" || !cue.look || !("body" in cue.look)) continue;
          const jd = resolveTime(contextAt(lesson, i).time!, 0).jd!;
          const o = targetObserver(cue, jd).controller;
          if (o.kind === "stand") expect(o.lookAltDeg, `${step.id}: ${cue.look.body}`).toBeGreaterThan(5);
        }
      });
      it("each beat in space is a free point among the stars, and the star it faces is in the middle of the view", () => {
        for (const [i, step] of lesson.steps.entries()) {
          const cue = step.observer;
          if (cue?.ctl !== "space") continue;
          const jd = resolveTime(contextAt(lesson, i).time!, 0).jd!;
          const o = targetObserver(cue, jd);
          expect(o.anchor.kind, step.id).toBe("point");
          expect(o.controller).toMatchObject({ kind: "orbit", distanceMeters: 0 });
        }
      });
      it("deep time is a Journey's own: any beat that sets it is followed by one that puts it back to today", () => {
        let deep = 0;
        for (const step of lesson.steps) if (step.time?.deepYears !== undefined) deep = step.time.deepYears;
        expect(deep).toBe(0);
      });
      for (const step of lesson.steps) {
        for (const [i, c] of (step.check ?? []).entries()) {
          it(`${step.id} check ${i + 1}: ${c.id ?? c.fn}${c.path ? `.${c.path}` : ""}`, () => {
            const r = runCheck(c);
            expect(r.ok, r.message).toBe(true);
            if (c.id) matchesJson(c);
          });
        }
      }
      for (const lang of ["en", "he"] as const) {
        it(`every number in the words is a check's number (${lang})`, () => {
          const text = f[lang] as Record<string, string>;
          const stray: string[] = [];
          for (const step of lesson.steps) {
            const values = (step.check ?? []).flatMap((c) => [c.near, typeof c.equals === "number" ? c.equals : undefined]).filter((v): v is number => typeof v === "number");
            const words = (step.check ?? []).map((c) => c.equals).filter((v): v is string => typeof v === "string");
            for (const k of Object.keys(text).filter((k) => k.startsWith(`${step.id}.`))) {
              for (const tok of text[k]!.match(/−?\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []) {
                const n = Number(tok.replace(/,/g, "").replace("−", "-"));
                const d = (tok.split(".")[1] ?? "").length;
                const shown = values.some((v) => Math.abs(Number(Math.abs(v).toFixed(d)) - Math.abs(n)) < 1e-9) || words.some((w) => w.includes(tok));
                const at = `${lesson.id}/${step.id}:${tok.replace("−", "-")}`;
                if (!shown && !(at in NOT_MEASURED)) stray.push(at);
              }
            }
          }
          expect(stray).toEqual([]);
        });
      }
    });
  }

  it("every number of Journeys 4 and 5 in journeys-numbers.json is stated and checked, or listed with a reason", () => {
    const cited = new Set(STAR_JOURNEYS.flatMap((f) => parseLesson(f.lesson).steps.flatMap((s) => (s.check ?? []).map((c) => c.id).filter(Boolean))));
    const missing = NUMBERS.map((e) => e.id).filter((id) => /^J[45]-/.test(id) && !cited.has(id) && !(id in NOT_STATED));
    expect(missing).toEqual([]);
  });
});

/** The value a check states is the JSON's value (or one of its values), with the JSON's tolerance. */
function matchesJson(c: Assertion) {
  const e = entry(c.id!);
  expect(e, `${c.id} is in journeys-numbers.json`).toBeDefined();
  const values = Array.isArray(e!.value) ? (e!.value as unknown[]) : [e!.value];
  const tols = Array.isArray(e!.tolerance) ? e!.tolerance : values.map(() => e!.tolerance as number);
  if (c.equals !== undefined) {
    expect(values, `${c.id}: ${String(c.equals)}`).toContain(c.equals);
    return;
  }
  const i = values.findIndex((v) => typeof v === "number" && Math.abs(v - c.near!) < 1e-9);
  expect(i, `${c.id}: ${c.near} is one of ${JSON.stringify(values)}`).toBeGreaterThanOrEqual(0);
  expect(c.tol, `${c.id}: the tolerance is the JSON's`).toBe(tols[i]);
}
