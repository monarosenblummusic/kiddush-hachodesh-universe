/**
 * Play the calendar (U6, docs/U5-PLAN.md section 5): the moments the Next event buttons run the clock to, and the
 * three counters of the Play panel. Pure: the ephemeris (real events) and packages/calendar (the Rambam's).
 *
 * - sunset: the next sunset in Jerusalem, where a Hebrew day begins (Real data).
 * - newMoon: the next real new Moon, the Sun and Moon at the same ecliptic longitude (Real data).
 * - molad: the next molad as the Rambam reckons it, BaHaRaD plus whole months of 29 d 12 h 793 p, in Jerusalem
 *   mean time (ARCHITECTURE 3's meridian note; U6-A4). Tagged as his calculation, never merged with the new Moon.
 * - season: the next equinox or solstice (Real data).
 * - roshHashanah: the sunset in Jerusalem that begins 1 Tishrei of the next year (U6-A3).
 *
 * The counters (U6-A5) count real events since a start: a day at each sunset in Jerusalem, a month at each new
 * Moon, a year at each March equinox; negative when the clock is behind the start.
 */
import { JERUSALEM, equinox, nextNewMoon, sunset, type Season } from "@khu/ephemeris";
import { BAHARAD, JDN_OF_EDAY_0, MONTH, roshHashanah } from "@khu/calendar";
import { chalakimFromJd, civilFromJd, jdFromChalakim } from "@khu/time";

export const EVENT_KINDS = ["sunset", "newMoon", "molad", "season", "roshHashanah"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export type PlayEvent = { kind: EventKind; jd: number; tag: "real" | "rambam"; which?: Season; year?: number };

const SEASONS: readonly Season[] = ["march", "june", "september", "december"];

function nextSeason(jd: number): { jd: number; which: Season } {
  const y = civilFromJd(jd).year;
  for (const yy of [y - 1, y, y + 1])
    for (const which of SEASONS) {
      const t = equinox(yy, which);
      if (t > jd) return { jd: t, which };
    }
  throw new Error("no season found");
}

/** The Hebrew year whose Rosh Hashanah day (its daytime) falls on or before `jdn`. */
function hebrewYearOn(jdn: number): number {
  // About 3760 years ahead of the Gregorian year; checked against the calendar.
  let y = civilFromJd(jdn).year + 3761;
  while (roshHashanah(y).eday + JDN_OF_EDAY_0 > jdn) y--;
  return y;
}

/** The sunset in Jerusalem that begins 1 Tishrei of year y: the evening before the day whose daytime opens it. */
export function roshHashanahEvening(y: number): number {
  const jdn = roshHashanah(y).eday + JDN_OF_EDAY_0;
  // From 00:00 UT of the civil day before (jdn − 1.5), the first sunset is that day's.
  return sunset(jdn - 1.5, JERUSALEM)!;
}

/** The first event of a kind after `jd` (strictly after). */
export function nextEvent(kind: EventKind, jd: number): PlayEvent | null {
  switch (kind) {
    case "sunset": {
      const t = sunset(jd + 1e-7, JERUSALEM);
      return t === null ? null : { kind, jd: t, tag: "real" };
    }
    case "newMoon":
      return { kind, jd: nextNewMoon(jd + 1e-7), tag: "real" };
    case "molad": {
      const n = Math.floor((chalakimFromJd(jd) - BAHARAD) / MONTH) + 1;
      let t = jdFromChalakim(BAHARAD + MONTH * n);
      if (t <= jd) t = jdFromChalakim(BAHARAD + MONTH * (n + 1));
      return { kind, jd: t, tag: "rambam" };
    }
    case "season": {
      const s = nextSeason(jd);
      return { kind, jd: s.jd, tag: "real", which: s.which };
    }
    case "roshHashanah": {
      let y = hebrewYearOn(Math.floor(jd + 0.5));
      let t = roshHashanahEvening(y);
      while (t <= jd) t = roshHashanahEvening(++y);
      return { kind, jd: t, tag: "rambam", year: y };
    }
  }
}

type Counted = "days" | "months" | "years";
/** The next counted event after jd. */
const NEXT: Record<Counted, (jd: number) => number> = {
  days: (jd) => nextEvent("sunset", jd)!.jd,
  months: (jd) => nextEvent("newMoon", jd)!.jd,
  years: (jd) => {
    let s = nextSeason(jd);
    while (s.which !== "march") s = nextSeason(s.jd);
    return s.jd;
  },
};
/** How far back to start looking for the event before a moment (more than one period). */
const SPAN: Record<Counted, number> = { days: 1.2, months: 31, years: 370 };

/** Counts the events passed between a start and the clock; each kind keeps the events it has found. */
export class PlayCounters {
  private origin: number;
  private ahead: Record<Counted, number[]> = { days: [], months: [], years: [] };
  private behind: Record<Counted, number[]> = { days: [], months: [], years: [] };
  constructor(origin: number) {
    this.origin = origin;
  }
  get start(): number {
    return this.origin;
  }
  reset(origin: number): void {
    this.origin = origin;
    this.ahead = { days: [], months: [], years: [] };
    this.behind = { days: [], months: [], years: [] };
  }
  private count(k: Counted, jd: number): number {
    if (jd >= this.origin) {
      // Events in (origin, jd], found in order.
      const a = this.ahead[k];
      if (a.length === 0) a.push(NEXT[k](this.origin));
      while (a[a.length - 1]! <= jd) a.push(NEXT[k](a[a.length - 1]!));
      return lowerBoundAbove(a, jd);
    }
    // Events in (jd, origin], found backwards: the event before t is found from t − SPAN forward.
    const b = this.behind[k];
    const before = (t: number) => {
      let e = NEXT[k](t - SPAN[k]);
      let last = Number.NaN;
      while (e <= t) {
        last = e;
        e = NEXT[k](e);
      }
      return last;
    };
    if (b.length === 0) b.push(before(this.origin));
    while (b[b.length - 1]! > jd) b.push(before(b[b.length - 1]! - 1e-7));
    // b is descending; count the ones above jd.
    let n = 0;
    while (n < b.length && b[n]! > jd) n++;
    return -n;
  }
  at(jd: number): { days: number; months: number; years: number } {
    return { days: this.count("days", jd), months: this.count("months", jd), years: this.count("years", jd) };
  }
}

/** How many of the ascending `a` are at or below x. */
function lowerBoundAbove(a: readonly number[], x: number): number {
  let lo = 0;
  let hi = a.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (a[m]! <= x) lo = m + 1;
    else hi = m;
  }
  return lo;
}
