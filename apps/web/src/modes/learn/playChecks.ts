/**
 * The check functions of Journey 9, "Day, month, year" (U6; docs/reference/journeys_numbers.py journey_9). They read
 * what the Play panel shows: world/playScenes.ts and world/playCalendar.ts, the ephemeris and packages/calendar.
 */
import { ORBITAL_PERIOD_DAYS, nextNewMoon, perihelion, type PLANETS } from "@khu/ephemeris";
import { MONTH } from "@khu/calendar";
import { civilFromJd } from "@khu/time";
import { SIDEREAL_DAY, cycleRows, realMonths } from "../../world/playScenes.ts";
import { SAME_EVENT_DAYS } from "../../world/playCalendar.ts";
import { siderealReturn } from "./checks.ts";
import { jdFromCivil } from "@khu/time";
import { SYNODIC_MONTH, tropicalYear } from "./calendarChecks.ts";

type Scalar = number | string | boolean;
type Fn = (...args: Scalar[]) => unknown;
const num = (x: Scalar) => {
  if (typeof x !== "number") throw new Error("a number is needed");
  return x;
};
const MOLAD_DAYS = MONTH / 25920;
const ym = (jd: number) => {
  const c = civilFromJd(jd);
  return `${String(c.year).padStart(4, "0")}-${String(c.month).padStart(2, "0")}`;
};

export const PLAY_CHECKS: Record<string, Fn> = {
  /** One turn against the stars, and how much longer the mean solar day is (scene 1). */
  "ephemeris.turn": () => {
    const s = SIDEREAL_DAY * 86400;
    return { h: Math.floor(s / 3600), min: Math.floor((s % 3600) / 60), gapMin: (86400 - s) / 60 };
  },
  /** From the first new Moon after jd: days to the Moon's return to the same star, and to the next new Moon (scene 2). */
  "ephemeris.monthFrom": (jd) => {
    const nm = nextNewMoon(num(jd));
    return { sidereal: siderealReturn(nm) - nm, synodic: nextNewMoon(nm + SAME_EVENT_DAYS) - nm, mean: SYNODIC_MONTH };
  },
  /** The months that begin in a civil year, as the panel's strip lists them: how many, the shortest, the longest. */
  "ephemeris.realMonths": (year) => {
    const from = jdFromCivil({ year: num(year), month: 1, day: 1 });
    const to = jdFromCivil({ year: num(year) + 1, month: 1, day: 1 });
    const all = realMonths(from, 14).filter((m) => m.start < to);
    const d = all.map((m) => m.days);
    return { count: d.length, min: Math.min(...d), max: Math.max(...d) };
  },
  /** The solar year of a civil year, equinox to equinox, and the month of the Earth's perihelion (scene 3). */
  "ephemeris.yearOf": (year) => ({ tropical: tropicalYear(num(year)), perihelion: ym(perihelion(num(year))) }),
  /** Twelve molad months against the solar year, and the nineteen-year cycle (scene 4). */
  "calendar.cycle": (year) => {
    const y = tropicalYear(num(year));
    const added = cycleRows(5787).filter((r) => r.months === 13).length;
    return { twelve: Math.round(12 * MOLAD_DAYS), year: Math.round(y), left: Math.round(y - 12 * MOLAD_DAYS), years: 19, months: 19 * 12 + added, added, hours: Math.round((235 * MOLAD_DAYS - 19 * y) * 24) };
  },
  /** The molad's month, the one length the panel sets beside the real months: days, hours, chalakim. */
  "calendar.moladMonth": () => ({ d: Math.floor(MONTH / 25920), h: Math.floor((MONTH % 25920) / 1080), p: MONTH % 1080 }),
  /** One lap round the Sun, as the Play panel's table gives it (scene 5). */
  "physics.lap": (planet) => {
    const d = ORBITAL_PERIOD_DAYS[String(planet) as (typeof PLANETS)[number]];
    return { days: Math.round(d), years: Math.round(d / 365.25) };
  },
};
