/**
 * Lesson 10 beat 6 (STORYBOARDS 10, Phase 4b): the calendar ribbon wound round the Earth's orbit. One machzor of the
 * fixed calendar, 19 years and 235 months, each month a band along the orbit from its first day to the next month's,
 * placed where the Earth was on those days, the coil widening a little each year so the laps lie side by side. A
 * drawing of real dates on the real orbit; the widening is the drawing's own, so the honesty tag says Model.
 */
import { JDN_OF_EDAY_0, hebrewToEday, monthOrder } from "@khu/calendar";
import { bodyPosition, equinox } from "@khu/ephemeris";
import { civilFromJd } from "@khu/time";
import { sub, type Vec3 } from "@khu/frames";

/** The machzor drawn: 5777–5795, the 304th (the first year of a cycle has (y − 1) mod 19 = 0). */
export const RIBBON_FIRST_YEAR = 5777;
export const RIBBON_YEARS = 19;
/** Points along each month's band. */
export const RIBBON_SAMPLES = 8;
/** How much wider the coil is at its end than at its start, as a share of the orbit's radius. */
export const RIBBON_WIDEN = 0.08;

export type RibbonMonth = { y: number; m: number; startJd: number; endJd: number; kind: "nisan" | "added" | "odd" | "even" };
export type Ribbon = { months: RibbonMonth[]; /** Per month, RIBBON_SAMPLES + 1 points: the Earth from the Sun, AU, widened. */ bands: Vec3[][] };

/** The fixed calendar's day to a Julian date at the evening the day begins (18:00 local mean time is near enough). */
const jdOfEday = (e: number) => e + JDN_OF_EDAY_0 - 1 - 0.25;

export function ribbonMonths(first = RIBBON_FIRST_YEAR, years = RIBBON_YEARS): RibbonMonth[] {
  const out: RibbonMonth[] = [];
  let n = 0;
  for (let y = first; y < first + years; y++) {
    for (const m of monthOrder(y)) {
      const startJd = jdOfEday(hebrewToEday(y, m, 1));
      const kind = m === 1 ? "nisan" : m === 13 ? "added" : n % 2 === 0 ? "even" : "odd";
      out.push({ y, m, startJd, endJd: 0, kind });
      n++;
    }
  }
  const after = jdOfEday(hebrewToEday(first + years, 7, 1));
  out.forEach((mo, i) => (mo.endJd = i + 1 < out.length ? out[i + 1]!.startJd : after));
  return out;
}

let cached: Ribbon | null = null;
export function ribbon(): Ribbon {
  if (cached) return cached;
  const months = ribbonMonths();
  const t0 = months[0]!.startJd;
  const t1 = months[months.length - 1]!.endJd;
  const bands = months.map((mo) =>
    Array.from({ length: RIBBON_SAMPLES + 1 }, (_, k) => {
      const jd = mo.startJd + ((mo.endJd - mo.startJd) * k) / RIBBON_SAMPLES;
      const p = sub(bodyPosition("Earth", jd), bodyPosition("Sun", jd));
      const w = 1 + (RIBBON_WIDEN * (jd - t0)) / (t1 - t0);
      return { x: p.x * w, y: p.y * w, z: p.z * w };
    }),
  );
  cached = { months, bands };
  return cached;
}

/** Days from that year's March equinox (astronomy-engine) to the evening a month begins: negative before it. */
export function daysFromEquinox(jd: number): number {
  return jd - equinox(civilFromJd(jd).year, "march");
}

/** The ribbon's claims, for the lesson's checks: months and leap years in the machzor; how far 1 Nisan falls from the equinox. */
export function ribbonFacts(): { months: number; leapYears: number; nisanEarliestDays: number; nisanLatestDays: number } {
  const months = ribbonMonths();
  const nisan = months.filter((m) => m.kind === "nisan").map((m) => daysFromEquinox(m.startJd));
  return {
    months: months.length,
    leapYears: months.filter((m) => m.kind === "added").length,
    nisanEarliestDays: Math.min(...nisan),
    nisanLatestDays: Math.max(...nisan),
  };
}
