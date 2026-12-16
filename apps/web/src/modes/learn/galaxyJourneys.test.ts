/**
 * Journeys 6 and 7 (JOURNEYS 6, U4), every commit, held to the rules Journeys 1–5 are held to: valid scripts in both
 * languages, 6 to 9 beats from the hilltop and back, every check holds and states the number of
 * docs/reference/journeys-numbers.json with its tolerance, every J6 and J7 number is stated or listed with a reason,
 * and every number in the words is a check's number. Plus what the places out in the Galaxy need: each is an Orbit
 * about a free point that holds what the beat is about in view, and deep time is set and then put back.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GALAXY_JOURNEYS, JOURNEYS } from "@khu/content/journeys";
import { parseLesson, validateLesson, type Assertion } from "@khu/lessons";
import { PC_M } from "@khu/frames";
import { GAL_R0_PC, galacticAxesEcl } from "@khu/sky";
import { CHECKS, runCheck } from "./checks.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";
import { ACTION_IDS, GALAXY_OVERLAYS, GOAL_IDS, OVERLAY_IDS } from "./registry.ts";
import { contextAt, goalTarget, resolveTime, targetObserver } from "./cues.ts";
import { LESSON_LIST, learnPath } from "./runtime.ts";
import { EYE_BUBBLE_PC, FAR_PLACES, farPlace } from "../../world/farPlaces.ts";
import { civilFromJd } from "@khu/time";

type Entry = { id: string; value: unknown; tolerance: number | number[] };
const NUMBERS = (JSON.parse(readFileSync(new URL("../../../../../docs/reference/journeys-numbers.json", import.meta.url), "utf8")) as { numbers: Entry[] }).numbers;
const entry = (id: string) => NUMBERS.find((e) => e.id === id);
const REGISTRY = { overlays: OVERLAY_IDS, goals: GOAL_IDS, actions: ACTION_IDS, checks: [...Object.keys(CHECKS), ...Object.keys(JOURNEY_CHECKS)] };

/** Numbers in the words that are not measurements: `journey/step:number` → why. */
const NOT_MEASURED: Record<string, string> = {};

/** The eye's place for a far beat, parsecs from the Sun (LOCAL), and the point it looks at. */
function eyeOf(o: ReturnType<typeof farPlace>) {
  if (o.anchor.kind !== "point" || o.controller.kind !== "orbit") throw new Error("not an Orbit about a point");
  const p = o.anchor.position as unknown as { x: number; y: number; z: number };
  const d = o.controller.distanceMeters / PC_M;
  const a = o.controller.azimuth;
  const e = o.controller.elevation;
  return { centre: [p.x, p.y, p.z], eye: [p.x + d * Math.cos(e) * Math.cos(a), p.y + d * Math.cos(e) * Math.sin(a), p.z + d * Math.sin(e)] };
}
/** The angle at the eye between the point it looks at and `q`, degrees. */
function offAxis(o: ReturnType<typeof farPlace>, q: number[]): number {
  const { centre, eye } = eyeOf(o);
  const u = centre.map((c, i) => c - eye[i]!);
  const v = q.map((c, i) => c - eye[i]!);
  const dot = u.reduce((s, x, i) => s + x * v[i]!, 0);
  return (Math.acos(Math.max(-1, Math.min(1, dot / Math.hypot(...u) / Math.hypot(...v)))) * 180) / Math.PI;
}

describe("the Journeys of U4", () => {
  it("are Journeys 6 and 7, in order, each a lesson of kind journey, and the player lists them after Journeys 1–5", () => {
    expect(GALAXY_JOURNEYS.map((f) => f.lesson.id)).toEqual(["j6-milky-way", "j7-galaxies-hide"]);
    expect(JOURNEYS.slice(5, 7).map((f) => f.lesson.id)).toEqual(["j6-milky-way", "j7-galaxies-hide"]);
    for (const f of GALAXY_JOURNEYS) expect(parseLesson(f.lesson).kind).toBe("journey");
    expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(learnPath("/journey/j7-galaxies-hide", "#wedges")).toEqual({ lesson: "j7-galaxies-hide", step: "wedges" });
  });

  it("the Galaxy's overlays are registered sky overlays, and only Journeys 6 and 7 use them", () => {
    for (const id of GALAXY_OVERLAYS) expect(OVERLAY_IDS as readonly string[]).toContain(id);
    const users = JOURNEYS.filter((f) => parseLesson(f.lesson).steps.some((s) => [...(s.show ?? []), ...(s.hide ?? [])].some((x) => (GALAXY_OVERLAYS as readonly string[]).includes(x))));
    expect(users.map((f) => f.lesson.id)).toEqual(["j6-milky-way", "j7-galaxies-hide"]);
  });

  it("a place out in the Galaxy is for Journeys only (the schema refuses it in a lesson)", () => {
    const l = parseLesson(GALAXY_JOURNEYS[0]!.lesson);
    expect(() => parseLesson({ ...GALAXY_JOURNEYS[0]!.lesson, kind: "lesson" })).toThrow(/Journeys only/);
    expect(l.steps.some((s) => s.observer?.ctl === "far")).toBe(true);
  });

  it("Journey 6's goal: the clock stops on the moment the Sun passes the centre, 19 December 2026 03:15 UT (J6-sun-at-centre)", () => {
    const ref = resolveTime({ civil: "2026-12-01", offsetMin: 720 }, 0).jd!;
    const t = goalTarget("sun-at-centre", ref);
    const c = civilFromJd(t);
    expect(c).toMatchObject({ year: 2026, month: 12, day: 19, hour: 3 });
    expect(Math.abs(c.minute + c.second / 60 - 15)).toBeLessThan(1);
  });

  for (const f of GALAXY_JOURNEYS) {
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
      it("each beat out in the Galaxy is an Orbit about a free point, out past the Sun's neighbourhood", () => {
        for (const [i, step] of lesson.steps.entries()) {
          const cue = step.observer;
          if (cue?.ctl !== "far") continue;
          const jd = resolveTime(contextAt(lesson, i).time!, 0).jd!;
          const o = targetObserver(cue, jd);
          expect(o.anchor.kind, step.id).toBe("point");
          expect(o.controller.kind, step.id).toBe("orbit");
          expect(Math.hypot(...eyeOf(o).eye), step.id).toBeGreaterThan(100);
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

  it("every number of Journeys 6 and 7 in journeys-numbers.json is stated and checked", () => {
    const cited = new Set(GALAXY_JOURNEYS.flatMap((f) => parseLesson(f.lesson).steps.flatMap((s) => (s.check ?? []).map((c) => c.id).filter(Boolean))));
    const missing = NUMBERS.map((e) => e.id).filter((id) => /^J[67]-/.test(id) && !cited.has(id));
    expect(missing).toEqual([]);
  });
});

describe("the places out in the Galaxy (world/farPlaces.ts)", () => {
  const { x } = galacticAxesEcl() as unknown as { x: number[] };
  const centre = x.map((c) => c * GAL_R0_PC);
  it("each is an Orbit about a free point in LOCAL", () => {
    for (const p of FAR_PLACES) {
      const o = farPlace(p);
      expect(o.anchor.kind, p).toBe("point");
      expect(o.controller.kind, p).toBe("orbit");
    }
  });
  it("the bubble: home in the middle of the view, the bubble (LAD-eye, 328 pc) well inside it", () => {
    const o = farPlace("bubble");
    expect(EYE_BUBBLE_PC).toBeCloseTo(327.3, 0);
    expect(Math.hypot(...eyeOf(o).eye)).toBeCloseTo(4 * EYE_BUBBLE_PC, 6);
    expect(offAxis(o, [0, 0, 0])).toBeLessThan(1e-4);
  });
  it("the centre: home and the Galaxy's centre both inside a 45° view", () => {
    const o = farPlace("centre");
    expect(offAxis(o, [0, 0, 0])).toBeLessThan(20);
    expect(offAxis(o, centre)).toBeLessThan(20);
  });
  it("above: out of the disc, looking down on the centre, with home in view", () => {
    const o = farPlace("above");
    const { eye } = eyeOf(o);
    const { z } = galacticAxesEcl() as unknown as { z: number[] };
    const height = eye.reduce((s, c, i) => s + (c - centre[i]!) * z[i]!, 0);
    expect(height).toBeGreaterThan(4 * GAL_R0_PC);
    expect(offAxis(o, [0, 0, 0])).toBeLessThan(15);
  });
  it("wedges: in the Galaxy's plane, past the whole map, looking back at home", () => {
    const o = farPlace("wedges");
    const { eye } = eyeOf(o);
    const { z } = galacticAxesEcl() as unknown as { z: number[] };
    expect(Math.abs(eye.reduce((s, c, i) => s + c * z[i]!, 0))).toBeLessThan(1e-3 * Math.hypot(...eye));
    expect(Math.hypot(...eye) * PC_M).toBeGreaterThan(2 * 1.12e25);
    expect(offAxis(o, [0, 0, 0])).toBeLessThan(1e-4);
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
