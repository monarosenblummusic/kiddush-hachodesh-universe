/**
 * Numbers written in Hebrew letters in the lessons (PHASE3-AUDIT B2). A `check` proves the engine's value, not the
 * letters in the sentence, so the signs the narration writes in letters are read back here and compared with the engine.
 */
import { describe, expect, it } from "vitest";
import { LESSONS } from "@khu/content";
import { runCheck } from "./checks.ts";

const VALUE: Record<string, number> = {
  א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ל: 30, מ: 40, נ: 50, ס: 60, ע: 70, פ: 80, צ: 90,
  ק: 100, ר: 200, ש: 300, ת: 400,
};

/** The value of a Hebrew numeral such as תתרס"ג or ז', its letters added (no thousands marker). */
export function gematria(s: string): number {
  return [...s.replace(/["'״׳]/g, "")].reduce((n, ch) => {
    const v = VALUE[ch];
    if (v === undefined) throw new Error(`not a numeral letter: ${ch}`);
    return n + v;
  }, 0);
}

/** "ז' ב' תתרס"ג" → "7-2-1063": a molad sign written as three Hebrew numerals. */
const signOf = (letters: string) => letters.trim().split(/\s+/).map(gematria).join("-");

const he = (id: string) => LESSONS.find((f) => f.lesson.id === id)!.he as Record<string, string>;
const SIGN = /([א-ת]+['׳]) ([א-ת"״'׳]+) ([א-ת]+["״][א-ת])/g;

describe("Hebrew numerals in the lessons (PHASE3-AUDIT B2)", () => {
  it("reads numerals", () => {
    expect(gematria('תתרס"ג')).toBe(1063);
    expect(gematria('תתקס"ג')).toBe(963);
    expect(gematria('תשצ"ג')).toBe(793);
    expect(gematria("ז'")).toBe(7);
    expect(gematria('י"ב')).toBe(12);
  });

  it("Lesson 2's molad of Tishrei 5787 and its month, in letters, are the engine's", () => {
    const signs = [...he("02-molad")["add.say"]!.matchAll(SIGN)].map((m) => signOf(`${m[1]} ${m[2]} ${m[3]}`));
    const month = runCheck({ fn: "calendar.month", args: [], equals: 765433 }).actual as number;
    const weeksDropped = `${Math.floor(month / 25920) % 7}-${Math.floor((month % 25920) / 1080)}-${month % 1080}`;
    expect(signs).toEqual([runCheck({ fn: "calendar.moladSign", args: [5787, 0], equals: "7-2-1063" }).actual, weeksDropped]);
  });
});
