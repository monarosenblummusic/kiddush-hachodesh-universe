// Plain text helpers of the lesson panels (no React), so that unit tests can reach them.
import type { TFunction } from "i18next";

export const YEAR_MIN = 2;
export const YEAR_MAX = 9999;

/** A civil date ("2026-09-12", "-3759-09-27") in the reader's language. Dates before 15 October 1582 are Julian and say so. */
export function civilDateText(t: TFunction, lang: string, iso: string): string {
  const m = /^(-?\d+)-(\d\d)-(\d\d)$/.exec(iso);
  if (!m) return iso;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const loc = lang === "he" ? "he-IL" : "en-GB";
  const at = new Date(Date.UTC(2000, mo - 1, d, 12));
  const gregorian = y > 1582 || (y === 1582 && (mo > 10 || (mo === 10 && d >= 15)));
  if (gregorian) {
    at.setUTCFullYear(y);
    return new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(at);
  }
  const dm = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", timeZone: "UTC" }).format(at);
  const yr = y <= 0 ? t("overlay.date.bce", { y: 1 - y }) : String(y);
  return t("overlay.date.julian", { date: `${dm} ${yr}` });
}
/**
 * A Hebrew year typed by hand. The field keeps whatever is being typed (empty, part of a number);
 * the panel acts only on a whole year from 2 to 9999, and says so while the text is not one.
 */
export const parseHebrewYear = (text: string): number | null => {
  const v = text.trim();
  if (!/^\d{1,4}$/.test(v)) return null;
  const y = Number(v);
  return y >= YEAR_MIN && y <= YEAR_MAX ? y : null;
};
