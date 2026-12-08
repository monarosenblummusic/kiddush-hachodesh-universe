/** Typed dates: "YYYY-MM-DD" or "YYYY-MM-DD HH:MM", UT. Julian before 1582-10-15; years are astronomical (0 = 1 BCE). */
import { civilFromJd, civilFromJdn, jdFromCivil, jdnFromCivil } from "@khu/time";

const RE = /^\s*(-?\d{1,5})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?\s*$/;

export function parseDateInput(text: string): number | null {
  const m = RE.exec(text);
  if (!m) return null;
  const [year, month, day, hour, minute] = [m[1], m[2], m[3], m[4] ?? "0", m[5] ?? "0"].map(Number) as [number, number, number, number, number];
  if (hour > 23 || minute > 59) return null;
  try {
    const jdn = jdnFromCivil({ year, month, day });
    const back = civilFromJdn(jdn);
    if (back.year !== year || back.month !== month || back.day !== day) return null;
    return jdFromCivil({ year, month, day, hour, minute });
  } catch {
    return null;
  }
}

const pad = (n: number, w: number) => (n < 0 ? "-" : "") + String(Math.abs(n)).padStart(w, "0");

export function formatDateInput(jd: number): string {
  const rounded = (Math.round((jd + 0.5) * 1440) / 1440) - 0.5;
  const c = civilFromJd(rounded);
  return `${pad(c.year, 4)}-${pad(c.month, 2)}-${pad(c.day, 2)} ${pad(c.hour, 2)}:${pad(c.minute, 2)}`;
}
