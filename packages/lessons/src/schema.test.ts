/** The lesson schema (ARCHITECTURE 7.6): what a script may say, and what it may not. */
import { describe, expect, it } from "vitest";
import { LessonSchema, StepSchema, observerOf, parseLesson, type Lesson } from "./index.ts";

const step = (over: Record<string, unknown> = {}) => ({ id: "s1", say: "s1.say", next: "tap", ...over });
const lesson = (steps: unknown[], over: Record<string, unknown> = {}) => ({ id: "01-month", number: 1, titleKey: "title", minutes: 6, steps, ...over });

describe("Step", () => {
  it("accepts the smallest step", () => {
    expect(StepSchema.safeParse(step()).success).toBe(true);
  });

  it("accepts every cue the architecture names", () => {
    const full = step({
      sources: [{ work: "rambam", ref: "6:3" }],
      time: { civil: "2028-04-25", at: "sunset", offsetMin: 20, rate: 0, playing: false },
      observer: { ctl: "stand", site: "jerusalem", look: { az: 280, alt: 8 }, fov: 45, durationS: 3 },
      show: ["thread"],
      hide: ["ecliptic"],
      world: "real",
      act: { kind: "tap", target: "Moon", hint: "s1.hint", alt: "s1.alt" },
      check: [{ fn: "ephemeris.crescent", args: ["2028-04-25"], path: "lagMin", near: 52, tol: 0.5 }],
      next: "goal",
    });
    const r = StepSchema.safeParse(full);
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  });

  it("PHASE3-AUDIT S3: a step may hide the sky's labels while the learner looks for something", () => {
    expect(StepSchema.safeParse(step({ labels: "hidden" })).success).toBe(true);
    expect(StepSchema.safeParse(step({ labels: "shown" })).success).toBe(true);
    expect(StepSchema.safeParse(step({ labels: false })).success).toBe(false);
  });

  it("Phase 4b (P4b-A2): a choice may go on somewhere else and say one more thing there; nothing else may", () => {
    const choose = { kind: "choose", options: [{ id: "a", label: "s1.a" }, { id: "b", label: "s1.b" }], reveal: "s1.reveal" };
    const after = { observer: { ctl: "stand", body: "Pluto", site: { lat: 10, lon: 0 }, look: { body: "Charon" } }, say: "s1.after" };
    expect(StepSchema.safeParse(step({ act: choose, next: "goal", afterChoice: after })).success).toBe(true);
    expect(StepSchema.safeParse(step({ afterChoice: after })).success).toBe(false);
    expect(StepSchema.safeParse(step({ act: choose, next: "goal", afterChoice: { say: "s1.after" } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ act: choose, next: "goal", afterChoice: { ...after, extra: 1 } })).success).toBe(false);
  });

  it("refuses a step with no narration key or no way on", () => {
    expect(StepSchema.safeParse({ id: "s1", next: "tap" }).success).toBe(false);
    expect(StepSchema.safeParse({ id: "s1", say: "x" }).success).toBe(false);
    expect(StepSchema.safeParse(step({ next: "later" })).success).toBe(false);
  });

  it("refuses two dates in one time cue", () => {
    expect(StepSchema.safeParse(step({ time: { civil: "2028-04-25", hebrew: { y: 5788, m: 1, d: 30 } } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ time: { civil: "2028-04-25", jd: 2461887 } })).success).toBe(false);
  });

  it("refuses a malformed date, an unknown instant and an overlay id with capitals", () => {
    expect(StepSchema.safeParse(step({ time: { civil: "25/4/2028" } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ time: { civil: "2028-04-25", at: "noon" } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ show: ["Thread"] })).success).toBe(false);
  });

  it("allows the molad as an instant only with a Hebrew date", () => {
    expect(StepSchema.safeParse(step({ time: { hebrew: { y: 5787, m: 7, d: 1 }, at: "molad" } })).success).toBe(true);
    expect(StepSchema.safeParse(step({ time: { civil: "2026-09-12", at: "molad" } })).success).toBe(false);
  });

  it("checks: a known engine namespace, and exactly one kind of expectation", () => {
    const c = (a: Record<string, unknown>) => StepSchema.safeParse(step({ check: [a] })).success;
    expect(c({ fn: "calendar.molad", args: [5787, 0], equals: 54776713303 })).toBe(true);
    expect(c({ fn: "calendar.molad", args: [5787, 0], min: 1, max: 2 })).toBe(true);
    expect(c({ fn: "web.anything", equals: 1 })).toBe(false); // the check runner reaches engines only (7.6)
    expect(c({ fn: "calendar.molad", args: [5787, 0] })).toBe(false); // nothing expected
    expect(c({ fn: "calendar.molad", near: 1 })).toBe(false); // near needs tol
    expect(c({ fn: "calendar.molad", equals: 1, near: 1, tol: 1 })).toBe(false); // two expectations
  });

  it("an observer cue stands or orbits; the version 1 camera cue still reads, as an Orbit", () => {
    expect(StepSchema.safeParse(step({ observer: { ctl: "orbit", focus: "Earth", distanceMeters: 1e9 } })).success).toBe(true);
    expect(StepSchema.safeParse(step({ observer: { ctl: "walk" } })).success).toBe(false);
    const s = StepSchema.parse(step({ camera: { focus: "Moon", distanceMeters: 5e7, az: 1, el: 0.2, durationS: 2 } }));
    expect(observerOf(s)).toEqual({ ctl: "orbit", focus: "Moon", distanceMeters: 5e7, az: 1, el: 0.2, durationS: 2 });
    expect(observerOf(StepSchema.parse(step()))).toBeUndefined();
  });

  it("a choice has two to four options", () => {
    const opt = (id: string) => ({ id, label: `o.${id}` });
    expect(StepSchema.safeParse(step({ act: { kind: "choose", options: [opt("a")] } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ act: { kind: "choose", options: [opt("a"), opt("b")], reveal: "r" } })).success).toBe(true);
  });
});

describe("Lesson", () => {
  it("parses, with lesson as the default kind", () => {
    const l: Lesson = parseLesson(lesson([step()]));
    expect(l.kind).toBe("lesson");
    expect(l.steps[0]!.id).toBe("s1");
  });

  it("refuses a lesson without steps, a bad id, or a Journey-only cue in a lesson", () => {
    expect(LessonSchema.safeParse(lesson([])).success).toBe(false);
    expect(LessonSchema.safeParse(lesson([step()], { id: "Month" })).success).toBe(false);
    // Deep time belongs to Journeys; a lesson about the calendar may not use it (7.6).
    expect(LessonSchema.safeParse(lesson([step({ time: { deepYears: -2000 } })])).success).toBe(false);
    expect(LessonSchema.safeParse(lesson([step({ time: { deepYears: -2000 } })], { kind: "journey" })).success).toBe(true);
  });

  it("a space cue (U3, Journeys only) goes some light-years toward a star, or across Orion, and faces a star", () => {
    const space = { ctl: "space", toward: "71456", ly: 4.31, look: { star: "Sun" }, durationS: 6 };
    expect(StepSchema.safeParse(step({ observer: space })).success).toBe(true);
    expect(StepSchema.safeParse(step({ observer: { ctl: "space", toward: "orion-side", ly: 500, look: { star: "26246" } } })).success).toBe(true);
    expect(StepSchema.safeParse(step({ observer: { ctl: "space", toward: "71456", au: 1000, look: { star: "Sun" } } })).success).toBe(true);
    // A place needs a distance, a star is named by its HYG id, and it faces a star, not a compass direction.
    expect(StepSchema.safeParse(step({ observer: { ctl: "space", toward: "71456", look: { star: "Sun" } } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ observer: { ctl: "space", toward: "Sirius", ly: 1, look: { star: "Sun" } } })).success).toBe(false);
    expect(StepSchema.safeParse(step({ observer: { ctl: "space", toward: "71456", ly: 1, look: { az: 10, alt: 0 } } })).success).toBe(false);
    expect(LessonSchema.safeParse(lesson([step({ observer: space })])).success).toBe(false);
    expect(LessonSchema.safeParse(lesson([step({ observer: space })], { kind: "journey" })).success).toBe(true);
  });

  it("a check may name a journeys-numbers.json id with a decimal point, as J4-sun-30.07, and nothing looser", () => {
    const c = (id: string) => step({ check: [{ id, fn: "sky.sunMagnitude", args: [30.07], near: -19.35, tol: 0.01 }] });
    expect(StepSchema.safeParse(c("J4-sun-30.07")).success).toBe(true);
    expect(StepSchema.safeParse(c("J5-side-4.32")).success).toBe(true);
    for (const bad of ["J4.", "J4-sun-30.07.1", "J4 sun", ".J4"]) expect(StepSchema.safeParse(c(bad)).success, bad).toBe(false);
  });

  it("refuses two steps with one id, and a goal step with nothing to do", () => {
    expect(LessonSchema.safeParse(lesson([step(), step()])).success).toBe(false);
    expect(LessonSchema.safeParse(lesson([step({ next: "goal" })])).success).toBe(false);
  });
});

describe("Phase 4: a source may be a folio of the Gemara", () => {
  it("accepts 59b and 20a, and refuses 59c", () => {
    expect(StepSchema.safeParse(step({ sources: [{ work: "berachot", ref: "59b" }] })).success).toBe(true);
    expect(StepSchema.safeParse(step({ sources: [{ work: "rhGemara", ref: "20a" }] })).success).toBe(true);
    expect(StepSchema.safeParse(step({ sources: [{ work: "berachot", ref: "59c" }] })).success).toBe(false);
  });
});
