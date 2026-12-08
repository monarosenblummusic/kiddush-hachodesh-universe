/** Build-time validation of a lesson (ARCHITECTURE 7.6): both languages, narration length, registered ids. */
import { describe, expect, it } from "vitest";
import { MAX_WORDS, keysOf, parseLesson, validateLesson, wordCount, type Registry } from "./index.ts";

const REG: Registry = { overlays: ["thread", "ecliptic"], goals: ["siderealReturn"], actions: ["nextEvening"], checks: ["calendar.molad"] };

const raw = {
  id: "01-month",
  number: 1,
  titleKey: "title",
  minutes: 6,
  steps: [
    { id: "a", say: "a.say", next: "tap", show: ["thread"], check: [{ fn: "calendar.molad", args: [5787, 0], equals: 54776713303 }] },
    { id: "b", say: "b.say", next: "goal", act: { kind: "tap", target: "Moon", hint: "b.hint", alt: "b.alt" } },
  ],
};
const en = { title: "The month", "a.say": "One two three.", "b.say": "Find the Moon.", "b.hint": "Look west.", "b.alt": "Show me" };
const he = { title: "החודש", "a.say": "אחת שתיים שלוש.", "b.say": "מצאו את הירח.", "b.hint": "הביטו מערבה.", "b.alt": "הראו לי" };

describe("validateLesson", () => {
  it("passes a good lesson", () => {
    expect(validateLesson(raw, { he, en }, REG)).toEqual([]);
  });

  it("lists every key the lesson uses", () => {
    expect(keysOf(parseLesson(raw)).sort()).toEqual(["a.say", "b.alt", "b.hint", "b.say", "title"]);
  });

  it("reports a key missing or empty in either language", () => {
    const { ["b.hint"]: _, ...enMissing } = en;
    expect(validateLesson(raw, { he, en: enMissing }, REG)).toContain("en: missing b.hint");
    expect(validateLesson(raw, { he: { ...he, title: " " }, en }, REG)).toContain("he: missing title");
  });

  it("reports a key nobody uses", () => {
    expect(validateLesson(raw, { he: { ...he, stray: "x" }, en }, REG)).toContain("he: unused stray");
  });

  it("reports narration over 45 words, in either language", () => {
    const long = Array.from({ length: MAX_WORDS + 1 }, () => "word").join(" ");
    expect(validateLesson(raw, { he, en: { ...en, "a.say": long } }, REG)).toContain(`en: a.say has ${MAX_WORDS + 1} words (at most ${MAX_WORDS})`);
  });

  it("reports Hebrew text with no Hebrew letters", () => {
    expect(validateLesson(raw, { he: { ...he, "b.alt": "Show me" }, en }, REG)).toContain("he: b.alt has no Hebrew letters");
  });

  it("reports unregistered overlays, goals, actions and check functions", () => {
    const bad = structuredClone(raw) as unknown as { steps: Record<string, unknown>[] };
    bad.steps[0]!.show = ["thread", "nope"];
    bad.steps[0]!.check = [{ fn: "calendar.nothing", equals: 1 }];
    bad.steps[1]!.act = { kind: "stop", goal: "never", hint: "b.hint", alt: "b.alt" };
    bad.steps.push({ id: "c", say: "a.say", next: "tap", act: { kind: "press", action: "jump", count: 2, button: "b.alt" } });
    const p = validateLesson(bad, { he, en }, REG);
    expect(p).toContain("a: overlay nope is not registered");
    expect(p).toContain("a: check calendar.nothing is not in the check runner");
    expect(p).toContain("b: goal never is not registered");
    expect(p).toContain("c: action jump is not registered");
  });

  it("reports a schema failure instead of throwing", () => {
    const p = validateLesson({ ...raw, steps: [] }, { he, en }, REG);
    expect(p.length).toBeGreaterThan(0);
    expect(p[0]).toMatch(/^schema: /);
  });
});

describe("wordCount", () => {
  it("counts words, not punctuation, in both scripts", () => {
    expect(wordCount("One two, three.")).toBe(3);
    expect(wordCount("  ")).toBe(0);
    expect(wordCount("29 days, 12 hours — 793 chalakim")).toBe(6);
    expect(wordCount("ראש חודש, מחר.")).toBe(3);
  });
});
