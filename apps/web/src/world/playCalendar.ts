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

/**
 * Two moments this close are one event: astronomy-engine finds an event to about a second, so a search started a
 * hair after an event can return the same event again. 0.0002 d is 17 s.
 */
export const SAME_EVENT_DAYS = 2e-4;

function nextSeason(jd: number): { jd: number; which: Season } {
  const y = civilFromJd(jd).year;
  for (const yy of [y - 1, y, y + 1])
    for (const which of SEASONS) {
      const t = equinox(yy, which);
      if (t > jd + SAME_EVENT_DAYS) return { jd: t, which };
    }
  throw new Error("no season found");
}

/** The Hebrew year whose Rosh Hashanah day (its daytime) falls on or before `jdn`. */
export function hebrewYearOn(jdn: number): number {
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
      const t = sunset(jd + SAME_EVENT_DAYS, JERUSALEM);
      return t === null ? null : { kind, jd: t, tag: "real" };
    }
    case "newMoon":
      return { kind, jd: nextNewMoon(jd + SAME_EVENT_DAYS), tag: "real" };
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
      while (t <= jd + SAME_EVENT_DAYS) t = roshHashanahEvening(++y);
      return { kind, jd: t, tag: "rambam", year: y };
    }
  }
}

/** Jerusalem's longitude as a fraction of a day: local mean midnight is this much before 00:00 UT. */
const JERUSALEM_DAY_SHIFT = JERUSALEM.lon / 360;
/** A real new Moon (6 January 2000, 18:14 UT) and the mean synodic month, to number new Moons. */
const NEW_MOON_0 = 2451550.26;
const SYNODIC = 29.530588853;

/**
 * Event numbers: each rises by one at each event, so the count between two moments is a difference, found with a
 * few ephemeris calls however far apart they are. There is one sunset in Jerusalem in each local day.
 */
export function sunsetNumber(jd: number): number {
  const local = Math.floor(jd + 0.5 + JERUSALEM_DAY_SHIFT); // the local day's number
  const s = sunset(local - 0.5 - JERUSALEM_DAY_SHIFT, JERUSALEM)!; // that day's sunset
  return local + (jd >= s - SAME_EVENT_DAYS ? 1 : 0);
}
export function newMoonNumber(jd: number): number {
  // The first new Moon after jd is the k-th after NEW_MOON_0; real new Moons stray less than 15 hours from the mean.
  return Math.round((nextNewMoon(jd + SAME_EVENT_DAYS) - NEW_MOON_0) / SYNODIC);
}
export function marchEquinoxNumber(jd: number): number {
  const y = civilFromJd(jd).year;
  return y + (jd >= equinox(y, "march") - SAME_EVENT_DAYS ? 1 : 0);
}

/** Counts the sunsets in Jerusalem, new Moons and March equinoxes passed since a start; negative behind it (U6-A5). */
export class PlayCounters {
  private origin: number;
  private base: { days: number; months: number; years: number };
  constructor(origin: number) {
    this.origin = origin;
    this.base = PlayCounters.numbers(origin);
  }
  private static numbers(jd: number) {
    return { days: sunsetNumber(jd), months: newMoonNumber(jd), years: marchEquinoxNumber(jd) };
  }
  get start(): number {
    return this.origin;
  }
  reset(origin: number): void {
    this.origin = origin;
    this.base = PlayCounters.numbers(origin);
  }
  at(jd: number): { days: number; months: number; years: number } {
    const n = PlayCounters.numbers(jd);
    return { days: n.days - this.base.days, months: n.months - this.base.months, years: n.years - this.base.years };
  }
}
