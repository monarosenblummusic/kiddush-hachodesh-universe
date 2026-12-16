/**
 * Journey 9, "Day, month, year" (docs/U5-PLAN.md section 5), every commit, held to the rules Journeys 1–7 are held to:
 * a valid script in both languages, 6 to 9 beats from the hilltop and back, every check holds and states the number
 * of docs/reference/journeys-numbers.json with its tolerance, every J9 number is stated, and every number in the
 * words is a check's number. Plus: the scenes' overlays are registered.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLAY_JOURNEYS } from "@khu/content/journeys";
import { parseLesson, validateLesson, type Assertion } from "@khu/lessons";
import { CHECKS, runCheck } from "./checks.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";
import { ACTION_IDS, GOAL_IDS, OVERLAY_IDS } from "./registry.ts";
import { SCENE_TABLE } from "../../world/playScenes.ts";

type Entry = { id: string; value: unknown; tolerance: number | number[] };
const NUMBERS = (JSON.parse(readFileSync(new URL("../../../../../docs/reference/journeys-numbers.json", import.meta.url), "utf8")) as { numbers: Entry[] }).numbers;
const entry = (id: string) => NUMBERS.find((e) => e.id === id);
const REGISTRY = { overlays: OVERLAY_IDS, goals: GOAL_IDS, actions: ACTION_IDS, checks: [...Object.keys(CHECKS), ...Object.keys(JOURNEY_CHECKS)] };

/** Numbers in the words that are not measurements: `journey/step:number` → why. */
const NOT_MEASURED: Record<string, string> = {};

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

describe("the Journey of U6", () => {
  it("is Journey 9, a lesson of kind journey", () => {
    expect(PLAY_JOURNEYS.map((f) => f.lesson.id)).toEqual(["j9-day-month-year"]);
    expect(parseLesson(PLAY_JOURNEYS[0]!.lesson).kind).toBe("journey");
    expect(PLAY_JOURNEYS[0]!.lesson.number).toBe(9);
  });

  it("the scenes' overlays are registered, and each scene's lines are a beat's", () => {
    const shown = new Set(parseLesson(PLAY_JOURNEYS[0]!.lesson).steps.flatMap((s) => s.show ?? []));
    for (const id of [1, 2, 3] as const) for (const o of SCENE_TABLE[id].overlays) {
      expect(OVERLAY_IDS as readonly string[]).toContain(o);
      if (o !== "molad-marker" || id === 2) expect([...shown]).toContain(o);
    }
  });

  for (const f of PLAY_JOURNEYS) {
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
      it("the clock stops before the hilltop: the last beat's clock does not run", () => {
        const last = lesson.steps.at(-1)!;
        expect(last.time?.playing).toBe(false);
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

  it("every number of Journey 9 in journeys-numbers.json is stated and checked", () => {
    const cited = new Set(PLAY_JOURNEYS.flatMap((f) => parseLesson(f.lesson).steps.flatMap((s) => (s.check ?? []).map((c) => c.id).filter(Boolean))));
    const missing = NUMBERS.map((e) => e.id).filter((id) => /^J9-/.test(id) && !cited.has(id));
    expect(missing).toEqual([]);
  });
});
