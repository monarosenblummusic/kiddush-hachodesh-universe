/**
 * packages/physics (ARCHITECTURE 7.5). U2 builds the calendar lab, which "a calendar anywhere" uses.
 * The toy model (Phase 6) and N-body (stretch) come later.
 */

/** The first `count` continued-fraction convergents [numerator, denominator] of x > 0. */
export function convergents(x: number, count: number): [number, number][] {
  if (!(count >= 1)) throw new RangeError("count must be at least 1");
  if (!(Number.isFinite(x) && x > 0)) throw new RangeError("x must be a positive finite number");
  const out: [number, number][] = [];
  let h0 = 0;
  let k0 = 1;
  let h1 = 1;
  let k1 = 0;
  let r = x;
  for (let n = 0; n < count; n++) {
    const a = Math.floor(r);
    [h0, k0, h1, k1] = [h1, k1, a * h1 + h0, a * k1 + k0];
    out.push([h1, k1]);
    const frac = r - a;
    if (frac < 1e-12) break;
    r = 1 / frac;
  }
  return out;
}

export type LeapCycle = {
  /** Whole months (or days) in the cycle. */
  months: number;
  /** Whole years in the cycle. */
  years: number;
  /** years × year − months × month, in Earth days, to 4 places. Plus: the months fall short and a leap month is owed. */
  leftOverDays: number;
};

const round4 = (x: number): number => {
  const r = Math.round(Math.abs(x) * 1e4) / 1e4;
  return x < 0 ? -r : r;
};

/**
 * The best leap cycles for a year and a month (both in Earth days): the convergents of year ÷ month, each with
 * what is left over (JOURNEYS 5.3). Pass a day instead of a month for a calendar of the Sun alone.
 */
export function calendarLab(yearDays: number, monthDays: number, count = 6): LeapCycle[] {
  const x = yearDays / monthDays;
  return convergents(x, count).map(([p, q]) => ({ months: p, years: q, leftOverDays: round4((q * x - p) * monthDays) }));
}

/** How far `monthsPerYear` whole months fall short of one year, in days a year. */
export const drift = (yearDays: number, monthDays: number, monthsPerYear: number): number => yearDays - monthsPerYear * monthDays;
