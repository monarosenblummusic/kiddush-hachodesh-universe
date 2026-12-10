/**
 * Build-time validation of a lesson (ARCHITECTURE 7.6): the schema, every i18n key present in Hebrew and
 * English, narration of at most 45 words, and every overlay, goal, action and check function registered.
 * Returns a list of problems; empty means the lesson is sound.
 */
import { LessonSchema, type Lesson } from "./schema.ts";

export const MAX_WORDS = 45;

/** The app's tables a lesson may name. The package knows only their names. */
export type Registry = { overlays: readonly string[]; goals: readonly string[]; actions: readonly string[]; checks: readonly string[] };
export type Locale = Readonly<Record<string, string>>;

/** Words, in any script: runs of letters or digits. Punctuation and dashes are not words. */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Every i18n key a lesson uses, and which of them are narration. */
function keyUses(l: Lesson): { key: string; narration: boolean }[] {
  const out = [{ key: l.titleKey, narration: false }];
  for (const s of l.steps) {
    out.push({ key: s.say, narration: true });
    if (s.afterChoice) out.push({ key: s.afterChoice.say, narration: true });
    const a = s.act;
    if (!a) continue;
    if (a.kind === "tap" || a.kind === "stop") out.push({ key: a.hint, narration: false }, { key: a.alt, narration: false });
    if (a.kind === "press") out.push({ key: a.button, narration: false });
    if (a.kind === "choose") {
      for (const o of a.options) out.push({ key: o.label, narration: false });
      if (a.reveal) out.push({ key: a.reveal, narration: true });
    }
  }
  return out;
}

export const keysOf = (l: Lesson): string[] => [...new Set(keyUses(l).map((u) => u.key))];

const HEBREW = /[֐-׿]/;

export function validateLesson(raw: unknown, locales: { he: Locale; en: Locale }, reg: Registry): string[] {
  const parsed = LessonSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map((i) => `schema: ${i.path.join(".") || "lesson"}: ${i.message}`);
  const l = parsed.data;
  const problems: string[] = [];
  const uses = keyUses(l);
  const used = new Set(uses.map((u) => u.key));

  for (const lang of ["he", "en"] as const) {
    const loc = locales[lang];
    for (const { key, narration } of uses) {
      const text = loc[key];
      if (typeof text !== "string" || text.trim() === "") {
        problems.push(`${lang}: missing ${key}`);
        continue;
      }
      if (lang === "he" && !HEBREW.test(text)) problems.push(`he: ${key} has no Hebrew letters`);
      const n = wordCount(text);
      if (narration && n > MAX_WORDS) problems.push(`${lang}: ${key} has ${n} words (at most ${MAX_WORDS})`);
    }
    for (const k of Object.keys(loc)) if (!used.has(k)) problems.push(`${lang}: unused ${k}`);
  }

  const known = (list: readonly string[]) => new Set(list);
  const overlays = known(reg.overlays);
  const goals = known(reg.goals);
  const actions = known(reg.actions);
  const checks = known(reg.checks);
  for (const s of l.steps) {
    for (const o of [...(s.show ?? []), ...(s.hide ?? [])]) if (!overlays.has(o)) problems.push(`${s.id}: overlay ${o} is not registered`);
    if (s.act?.kind === "stop" && !goals.has(s.act.goal)) problems.push(`${s.id}: goal ${s.act.goal} is not registered`);
    if (s.act?.kind === "press" && !actions.has(s.act.action)) problems.push(`${s.id}: action ${s.act.action} is not registered`);
    for (const c of s.check ?? []) if (!checks.has(c.fn)) problems.push(`${s.id}: check ${c.fn} is not in the check runner`);
  }
  return problems;
}
