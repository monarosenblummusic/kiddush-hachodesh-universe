/**
 * Journeys 1–3 (JOURNEYS 6), every commit: valid scripts in both languages, every check holds, and every number a
 * Journey states is the number of docs/reference/journeys-numbers.json with that entry's tolerance (JOURNEYS 0.2).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JOURNEYS } from "@khu/content/journeys";
import { parseLesson, validateLesson, type Assertion } from "@khu/lessons";
import { CHECKS, runCheck } from "./checks.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";
import { ACTION_IDS, GOAL_IDS, OVERLAY_IDS } from "./registry.ts";
import { learnPath } from "./runtime.ts";
import { contextAt, resolveTime, targetObserver } from "./cues.ts";

type Entry = { id: string; value: unknown; tolerance: number | number[] };
const NUMBERS = (JSON.parse(readFileSync(new URL("../../../../../docs/reference/journeys-numbers.json", import.meta.url), "utf8")) as { numbers: Entry[] }).numbers;
const entry = (id: string) => NUMBERS.find((e) => e.id === id);
const REGISTRY = { overlays: OVERLAY_IDS, goals: GOAL_IDS, actions: ACTION_IDS, checks: [...Object.keys(CHECKS), ...Object.keys(JOURNEY_CHECKS)] };

/** Ids the U2 Journeys do not state, and why. */
const NOT_STATED: Record<string, string> = {
  "J1-AlphaCen": "the star catalogue joins the check runner in U3; Journey 1 beat 7 leaves the nearest star to the ladder, whose rung is dark in U2",
  "J2-area-ratio": "Journey 2 gives the Earth's width as 3.67 Moons (J2-width-ratio) rather than the area",
  "J2-example-civil": "Journey 2 names the Rambam's evening by its Hebrew date only, within the 45-word limit",
  "J2-example-elong": "Journey 2 gives that evening's phase only (J2-example-moon-lit), within the 45-word limit",
  "J2-le-sep": "Journey 2 gives the two radii, which show the Sun hidden, not the centre-to-centre distance",
  "J2-new-elong": "Journey 2 gives the true new Moon's time and the Earth's phase, not the miss distance",
  "J2-se-moon-dist": "Journey 2 gives the spot's size and distance on the sky, not the Moon's distance in km",
  "J2-se-umbra-len": "as J2-se-moon-dist",
  "J3-mars-earth-dist": "Journey 3 gives the distance as light time, 14.9 minutes (J3-mars-lighttime)",
  "J3-sun-Earth": "Journey 3 measures the Sun from the hilltop with the ruler (J2-sun-diam)",
  "J3-sun-Venus": "Journey 3 stops at Mercury, Mars, Jupiter, Saturn, Uranus and Neptune; Venus is in the table for the Sun-from-anywhere card",
  "J3-sun-Uranus": "the Uranus beat is about tilt; the 45-word limit leaves no room for the Sun",
  "J3-sun-Pluto": "Journey 3 ends at Neptune, the last planet",
};

describe("the Journeys of U2", () => {
  it("are Journeys 1–3, in order, each a lesson of kind journey", () => {
    expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion", "j6-milky-way", "j7-galaxies-hide", "j8-rocks-ice", "j9-day-month-year"]);
    for (const f of JOURNEYS) expect(parseLesson(f.lesson).kind).toBe("journey");
  });

  it("live at /journey/<journey>#<step>", () => {
    expect(learnPath("/journey/j2-molad-moon", "#turn")).toEqual({ lesson: "j2-molad-moon", step: "turn" });
  });

  for (const f of JOURNEYS) {
    describe(f.lesson.id, () => {
      it("is valid: schema, both languages, narration length, registered names", () => {
        expect(validateLesson(f.lesson, { he: f.he, en: f.en }, REGISTRY)).toEqual([]);
      });
      it("has 6 to 9 beats, starts and ends on the hilltop (JOURNEYS 1.2 rule 5)", () => {
        const steps = parseLesson(f.lesson).steps;
        expect(steps.length).toBeGreaterThanOrEqual(6);
        expect(steps.length).toBeLessThanOrEqual(9);
        const hill = (s: (typeof steps)[number]) => s.observer?.ctl === "stand" && s.observer.site === "jerusalem";
        expect(hill(steps[0]!)).toBe(true);
        expect(hill(steps[steps.length - 1]!)).toBe(true);
      });
      it("each beat that stands on a world and faces a body has that body above the ground (U2-AUDIT B3)", () => {
        const steps = parseLesson(f.lesson).steps;
        for (const [i, step] of steps.entries()) {
          const cue = step.observer;
          if (!cue || cue.ctl !== "stand" || !cue.look || !("body" in cue.look)) continue;
          const ctx = contextAt(parseLesson(f.lesson), i);
          const jd = resolveTime(ctx.time!, 0).jd!;
          const o = targetObserver(cue, jd);
          expect(o.controller.kind).toBe("stand");
          if (o.controller.kind === "stand") expect(o.controller.lookAltDeg, `${step.id}: ${cue.look.body}`).toBeGreaterThan(5);
        }
      });
      it("and the body is still there when the flight lands and for 20 s after, however the clock runs (U2-REAUDIT R2)", () => {
        const steps = parseLesson(f.lesson).steps;
        const DEG = Math.PI / 180;
        const dir = (az: number, alt: number) => [Math.cos(alt * DEG) * Math.sin(az * DEG), Math.cos(alt * DEG) * Math.cos(az * DEG), Math.sin(alt * DEG)];
        for (const [i, step] of steps.entries()) {
          const cue = step.observer;
          if (!cue || cue.ctl !== "stand" || !cue.look || !("body" in cue.look)) continue;
          const t = contextAt(parseLesson(f.lesson), i).time!;
          const jd = resolveTime(t, 0).jd!;
          const runs = t.playing === true ? (t.rate ?? 0) : 0;
          const faced = targetObserver(cue, jd).controller;
          const later = targetObserver(cue, jd + runs * ((cue.durationS ?? 0) + 20)).controller;
          if (faced.kind !== "stand" || later.kind !== "stand") continue;
          const a = dir(faced.lookAzDeg, faced.lookAltDeg);
          const b = dir(later.lookAzDeg, later.lookAltDeg);
          const sep = Math.acos(Math.min(1, a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!)) / DEG;
          expect(sep, `${step.id}: ${cue.look.body} moves ${sep.toFixed(1)}° from where you face it`).toBeLessThan(15);
          expect(later.lookAltDeg, `${step.id}: ${cue.look.body} still up`).toBeGreaterThan(5);
        }
      });
      const lesson = parseLesson(f.lesson);
      for (const step of lesson.steps) {
        for (const [i, c] of (step.check ?? []).entries()) {
          it(`${step.id} check ${i + 1}: ${c.id ?? c.fn}${c.path ? `.${c.path}` : ""}`, () => {
            const r = runCheck(c);
            expect(r.ok, r.message).toBe(true);
            if (c.id) matchesJson(c);
          });
        }
      }
    });
  }

  it("every number of Journeys 1–3 in journeys-numbers.json is stated and checked, or listed with a reason", () => {
    const cited = new Set(JOURNEYS.flatMap((f) => parseLesson(f.lesson).steps.flatMap((s) => (s.check ?? []).map((c) => c.id).filter(Boolean))));
    const missing = NUMBERS.map((e) => e.id).filter((id) => /^J[123]-/.test(id) && !cited.has(id) && !(id in NOT_STATED));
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
