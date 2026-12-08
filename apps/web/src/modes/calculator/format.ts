/** Number formats for the Calculator: degrees, minutes, seconds and thirds as the Rambam writes them. */
import { splitChalakim, type Fraction } from "@khu/calendar";

const MINUS = "−";
const p2 = (n: number) => String(n).padStart(2, "0");

/** Arcseconds → "35°38′33″", or "11°11′" with seconds: false (the value is then rounded half up to a minute). */
export function formatAngle(arcsec: number, opts: { seconds?: boolean; plus?: boolean } = {}): string {
  const seconds = opts.seconds ?? true;
  const sign = arcsec < 0 ? MINUS : arcsec > 0 && opts.plus ? "+" : "";
  let a = Math.abs(arcsec);
  if (!seconds) a = Math.floor((a + 30) / 60) * 60;
  const d = Math.floor(a / 3600);
  const m = Math.floor((a % 3600) / 60);
  const s = a % 60;
  return seconds ? `${sign}${d}°${p2(m)}′${p2(s)}″` : `${sign}${d}°${p2(m)}′`;
}

/** Thirds (1″ = 60‴) → "86°45′12″21‴". */
export function formatThirds(thirds: number): string {
  return `${formatAngle(Math.floor(thirds / 60))}${p2(thirds % 60)}‴`;
}

export function formatFraction(f: Fraction): string {
  if (f.num === 0) return "0";
  return `${f.num < 0 ? MINUS : ""}${Math.abs(f.num)}/${f.den}`;
}

/**
 * Chalakim since eday 0 → the siman "weekday-hours-chalakim". Works for moments before eday 0 too
 * (tekufat Tishrei of year 1 is one), with the day floored (Phase 2 audit F1).
 */
export function formatChalakimTime(t: number): string {
  const s = splitChalakim(t);
  return `${s.weekday}-${s.hours}-${s.chalakim}`;
}
