/**
 * "A calendar anywhere" (JOURNEYS 5, U2 item 10): each world's three clocks (day, month, year) and the best leap
 * cycles that make them meet, by the calendar lab of packages/physics (ARCHITECTURE 7.5). Pure.
 */
import { BODY_TABLE, groundKind, isBodyId } from "@khu/ephemeris";
import { MOONS, moonPeriodDays, synodicPeriod, type MoonName } from "@khu/sky";
import { calendarLab, type LeapCycle } from "@khu/physics";

/**
 * NASA NSSDC planetary fact sheets, read 8 December 2026 (the same numbers as docs/reference/journeys_numbers.py):
 * `tropD` the year of the seasons (NSSDC gives none for Pluto, so its year round the stars stands in), `yearD` the
 * year round the stars, `dayH` the solar day, sunrise to sunrise. The Earth: STORYBOARDS Lesson 10 and vector CYC-01.
 */
export const NSSDC = {
  Mercury: { tropD: 87.968, yearD: 87.969, dayH: 4222.6 },
  Venus: { tropD: 224.695, yearD: 224.701, dayH: 2802.0 },
  Earth: { tropD: 365.2422, yearD: 365.256363, dayH: 24.0 },
  Mars: { tropD: 686.972, yearD: 686.98, dayH: 24.6597 },
  Jupiter: { tropD: 4330.595, yearD: 4332.589, dayH: 9.9259 },
  Saturn: { tropD: 10746.94, yearD: 10755.699, dayH: 10.656 },
  Uranus: { tropD: 30588.74, yearD: 30685.4, dayH: 17.24 },
  Neptune: { tropD: 59799.9, yearD: 60189.018, dayH: 16.11 },
  Pluto: { tropD: 90560.0, yearD: 90560.0, dayH: 153.282 },
} as const;
type Planet = keyof typeof NSSDC;
const isPlanet = (id: string): id is Planet => id in NSSDC;

/** Pluto's turn round its axis, NSSDC (153.2928 h, backwards): what "Pluto turns once in" means (CA-Pluto-lock). */
export const PLUTO_ROTATION_H = 153.2928;
/** The Moon's trip round the Earth, as vector CYC-01. */
const MOON_SIDEREAL_D = 27.321662;
/** Mercury and Venus: JOURNEYS 5.4 counts their days against the year round the stars. */
const STRANGE_DAY = new Set<Planet>(["Mercury", "Venus"]);
/** The moon each world's panel opens with (JOURNEYS 5.4's rows). */
const FIRST_MOON: Partial<Record<Planet, MoonName>> = { Earth: "Moon", Mars: "Phobos", Jupiter: "Io", Saturn: "Titan", Uranus: "Titania", Neptune: "Triton", Pluto: "Charon" };

export const CALENDAR_WORLDS: readonly string[] = Object.keys(NSSDC);

/** Worlds with ground or cloud tops open the panel; the Sun and the small bodies do not (JOURNEYS 2.3). */
export const hasCalendar = (id: string): boolean => isBodyId(id) && id !== "Sun" && groundKind(id) !== null && (isPlanet(id) || BODY_TABLE[id].kind === "moon");

/** The moons a world can pick, its JOURNEYS row first. */
export function moonsFor(world: string): MoonName[] {
  if (!isPlanet(world)) return [];
  const all = Object.values(MOONS).filter((m) => m.planet === world).map((m) => m.name as MoonName);
  const first = FIRST_MOON[world];
  return first ? [first, ...all.filter((m) => m !== first)] : all;
}

export type Month = {
  moon: MoonName;
  /** The moon's trip round the planet, and new moon to new moon as seen from the planet (SPEC-SKY 11). */
  orbitDays: number;
  days: number;
  localDays: number;
  perYear: number;
  retrograde: boolean;
  tiltDeg: number;
  cycles: LeapCycle[];
  /** Every month here comes from the fitted moon orbits of SPEC-SKY 10 (JOURNEYS 5.3). */
  tag: "model";
};
export type WorldCalendar = { world: string; yearDays: number; dayDays: number; daysInYear: number; month: Month | null; dayCycles: LeapCycle[] };

function planetCalendar(world: Planet, moon: MoonName | null): WorldCalendar {
  const n = NSSDC[world];
  const yearDays = STRANGE_DAY.has(world) ? n.yearD : n.tropD;
  const dayDays = n.dayH / 24;
  let month: Month | null = null;
  if (moon) {
    const row = MOONS[moon];
    const orbitDays = moon === "Moon" ? MOON_SIDEREAL_D : moonPeriodDays(moon);
    const retrograde = row.iDeg > 90;
    const days = synodicPeriod(orbitDays, n.yearD, retrograde);
    month = { moon, orbitDays, days, localDays: days / dayDays, perYear: yearDays / days, retrograde, tiltDeg: row.iDeg, cycles: calendarLab(yearDays, days), tag: "model" };
  }
  return { world, yearDays, dayDays, daysInYear: yearDays / dayDays, month, dayCycles: calendarLab(yearDays, dayDays) };
}

/** A moon as a world: it turns once a trip round its planet, so its day is new moon to new moon (CA-Moon). */
function moonWorldCalendar(moon: MoonName): WorldCalendar {
  const planet = MOONS[moon].planet as Planet;
  const orbitDays = moon === "Moon" ? MOON_SIDEREAL_D : moonPeriodDays(moon);
  const dayDays = synodicPeriod(orbitDays, NSSDC[planet].yearD, MOONS[moon].iDeg > 90);
  const yearDays = NSSDC[planet].tropD;
  return { world: moon, yearDays, dayDays, daysInYear: yearDays / dayDays, month: null, dayCycles: calendarLab(yearDays, dayDays) };
}

/** The three clocks of a world (JOURNEYS 5.3), with the moon chosen (null: none, or the world has none). */
export function worldCalendar(world: string, moon: MoonName | null): WorldCalendar {
  if (isPlanet(world)) return planetCalendar(world, moon && moonsFor(world).includes(moon) ? moon : null);
  if (world in MOONS) return moonWorldCalendar(world as MoonName);
  throw new RangeError(`no calendar for ${world}`);
}

/** The id of the line under the rings (JOURNEYS 5.6), and its computed numbers. */
export function lessonFor(c: WorldCalendar): { key: string; values: Record<string, string> } | null {
  const f = (x: number, d: number) => x.toFixed(d);
  const cyc = (n: number) => c.month?.cycles.find((x) => x.years === n);
  switch (c.world) {
    case "Earth":
      if (!c.month) return { key: "cal.lesson.EarthDays", values: {} };
      return { key: "cal.lesson.Earth", values: { short12: f(c.month.cycles[0]!.leftOverDays, 4), left19: f(Math.abs(cyc(19)!.leftOverDays), 4) } };
    case "Mars":
      if (c.month?.moon === "Phobos") return { key: "cal.lesson.MarsPhobos", values: { local: f(c.month.localDays, 3), perYear: Math.floor(c.month.perYear).toLocaleString("en-US") } };
      if (c.month?.moon === "Deimos") return { key: "cal.lesson.MarsDeimos", values: { local: f(c.month.localDays, 3), left6: f(Math.abs(cyc(6)!.leftOverDays), 4) } };
      return { key: "cal.lesson.MarsDays", values: { days: f(c.daysInYear, 2) } };
    case "Jupiter":
      return { key: "cal.lesson.Jupiter", values: {} };
    case "Saturn":
      return c.month?.moon === "Titan" ? { key: "cal.lesson.SaturnTitan", values: { perYear: f(c.month.perYear, 3), over: f(Math.abs(c.month.cycles[1]!.leftOverDays), 4), orbit: f(c.month.orbitDays, 3), month: f(c.month.days, 4) } } : null;
    case "Uranus":
      return c.month?.moon === "Titania" ? { key: "cal.lesson.UranusTitania", values: { tilt: f(c.month.tiltDeg, 1) } } : null;
    case "Neptune":
      return c.month?.moon === "Triton" ? { key: "cal.lesson.NeptuneTriton", values: {} } : null;
    case "Pluto":
      return c.month?.moon === "Charon" ? { key: "cal.lesson.PlutoCharon", values: { spin: f(PLUTO_ROTATION_H / 24, 4), orbit: f(c.month.orbitDays, 4) } } : null;
    case "Mercury":
      return { key: "cal.lesson.Mercury", values: {} };
    case "Venus":
      return { key: "cal.lesson.Venus", values: {} };
    case "Moon":
      return { key: "cal.lesson.Moon", values: { day: f(c.dayDays, 6), perYear: f(c.daysInYear, 4) } };
    default:
      return null;
  }
}
