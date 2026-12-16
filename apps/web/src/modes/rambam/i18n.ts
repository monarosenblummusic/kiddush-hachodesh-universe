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
