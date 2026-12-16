/**
 * The planet card's numbers for people (U5): three significant figures, large and small numbers as "1.90 × 10²⁷",
 * the unit in words from i18n. Numbers stay left to right inside Hebrew (isolated).
 */
import type { CardLine, CardUnit } from "../world/planetCard.ts";

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const locale = (lang: string) => (lang === "he" ? "he-IL" : "en-GB");

/** A number to `sig` significant figures; from a million up, or below 0.001, as a power of ten. */
export function sigText(x: number, lang: string, sig = 3): string {
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) {
    let exp = Math.floor(Math.log10(a));
    let mant = Number((x / 10 ** exp).toPrecision(sig));
    // 9.996 × 10⁵ rounds to 10.0: carry.
    if (Math.abs(mant) >= 10) {
      exp += 1;
      mant = Number((x / 10 ** exp).toPrecision(sig));
    }
    const m = mant.toLocaleString(locale(lang), { minimumFractionDigits: sig - 1, maximumFractionDigits: sig - 1 });
    return `${m} × 10${String(exp).replace(/./g, (c) => SUP[c] ?? c)}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
  return Number(x.toPrecision(sig)).toLocaleString(locale(lang), { maximumFractionDigits: digits });
}

/** Whole numbers (counts, kilometres of a diameter) with grouping. */
const whole = (x: number, lang: string) => Math.round(x).toLocaleString(locale(lang));

/** The i18n key of each unit's phrase ({{n}} is the number). */
export const UNIT_KEY: Record<CardUnit, string> = {
  km: "pcard.unit.km", kg: "pcard.unit.kg", kgm3: "pcard.unit.kgm3", ms2: "pcard.unit.ms2", kms: "pcard.unit.kms", ratio: "pcard.unit.ratio",
  hours: "pcard.unit.hours", days: "pcard.unit.days", deg: "pcard.unit.deg", count: "pcard.unit.count", wm2: "pcard.unit.wm2", watts: "pcard.unit.watts",
  kelvin: "pcard.unit.kelvin", joules: "pcard.unit.joules", seconds: "pcard.unit.seconds", m: "pcard.unit.m",
};

const iso = (s: string) => `⁦${s}⁩`;

/** The number of a line as it is shown, before its unit's phrase. */
export function numberText(l: CardLine, lang: string): string {
  if (l.unit === "count") return iso(whole(l.value, lang));
  if (l.unit === "km" && l.value >= 1000 && l.value < 1e9) return iso(whole(l.value, lang));
  if (l.unit === "kelvin") return iso(l.value2 !== undefined ? `${whole(l.value, lang)}–${whole(l.value2, lang)}` : whole(l.value, lang));
  if (l.unit === "ratio" && l.key === "flattening") return iso(sigText(l.value, lang, 2));
  return iso(sigText(l.value, lang, 3));
}

/** "× Earth" as shown: two significant figures under 10, three above. */
export function timesText(r: number, lang: string): string {
  return iso(sigText(r, lang, r >= 10 || r < 0.01 ? 3 : 2));
}

/** Seconds as days, or years past 400 days, for "the Sun gives off as much in …". */
export function durationParts(seconds: number): { n: number; unit: "days" | "years" | "hours" } {
  const d = seconds / 86400;
  if (d < 1) return { n: seconds / 3600, unit: "hours" };
  if (d < 400) return { n: d, unit: "days" };
  return { n: d / 365.25, unit: "years" };
}
