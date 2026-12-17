/**
 * The Rambam section's strings (ARCHITECTURE 10), loaded with the section and added to the app's own i18next
 * instance, so the main bundle does not carry them. Hebrew and English ship together; locales.test.ts checks
 * that both have the same keys.
 */
import i18n from "i18next";
import { formatHebrewNumber } from "@khu/time";
import en from "./locales/en.json";
import he from "./locales/he.json";

let added = false;
export function addRambamStrings(): void {
  if (added) return;
  i18n.addResourceBundle("en", "translation", en, true, false);
  i18n.addResourceBundle("he", "translation", he, true, false);
  added = true;
}

/** A chapter-and-halacha reference for the language: "13:2–8" in English, יג, ב–ח in Hebrew letters. */
export function formatRef(ref: string, lang: string): string {
  if (lang !== "he") return ref;
  // A list of references, "14:1; 15:4": each on its own (R3).
  if (ref.includes(";")) return ref.split(/;\s*/).map((r) => formatRef(r, lang)).join("; ");
  const [ch, rest] = ref.split(":");
  if (!rest) return ref;
  const n = (x: string) => formatHebrewNumber(Number(x));
  return `${n(ch!)}, ${rest
    .split("–")
    .map((x) => n(x))
    .join("–")}`;
}

/** Wrap a number for a sentence in either direction (first strong isolate … pop). */
export const iso = (s: string | number) => `⁨${s}⁩`;

/**
 * The reference for a list of halacha ids, as the reader's title: each run of consecutive halachot of one chapter
 * on its own, "11:13; 13:1–2", so the title never joins halachot of different chapters (R2 audit S4).
 */
export function readerRef(ids: readonly string[], lang: string): string {
  const runs: { ch: number; from: number; to: number }[] = [];
  for (const id of ids) {
    const [, ch, h] = id.split(".").map(Number) as [number, number, number];
    const last = runs[runs.length - 1];
    if (last && last.ch === ch && h === last.to + 1) last.to = h;
    else runs.push({ ch, from: h, to: h });
  }
  return runs.map((r) => formatRef(r.from === r.to ? `${r.ch}:${r.from}` : `${r.ch}:${r.from}–${r.to}`, lang)).join("; ");
}
