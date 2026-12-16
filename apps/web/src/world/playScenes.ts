/**
 * Play the calendar (U6, docs/U5-PLAN.md section 5): the five scenes, the events each one stops at, and what the
 * panel shows beside them. Pure: the ephemeris for what is real, packages/calendar for the Rambam's calculation.
 *
 * 1 A day: above the Earth, a line from the centre through Jerusalem, a line to the Sun and a line to the star the
 *   Sun stood against when the scene began (at a noon in Jerusalem). One turn against the stars, then the Sun.
 * 2 A month: above the Earth and the Moon, a line to the Sun and a line to the star the Moon stood against at the
 *   new Moon the scene began at. The Moon reaches the star line after 27.3 days and the Sun line after 29.5.
 * 3 A solar year: above the inner planets, the Earth's axis and this year's four tekufot on its orbit.
 * 4 Twelve months against the year: nineteen rows of the cycle and the jar (a panel; U6-A6).
 * 5 All the planets: the whole Solar System from above, each planet with its laps.
 */
import { JERUSALEM, ORBITAL_PERIOD_DAYS, PLANETS, bodyPosition, earthPole, equinox, nextNewMoon, perihelion, sunNoon, type Season } from "@khu/ephemeris";
import { MONTH, hebrewToEday, isLeap, roshHashanah } from "@khu/calendar";
import { civilFromJd, jdnFromEday } from "@khu/time";
import type { RateId } from "./clock.ts";
import { SAME_EVENT_DAYS, nextEvent, type EventKind, type PlayEvent } from "./playCalendar.ts";
import { siderealReturn } from "../modes/learn/checks.ts";
import { YEAR_DAYS } from "../modes/learn/calendarChecks.ts";

export const SCENES = [1, 2, 3, 4, 5] as const;
export type SceneId = (typeof SCENES)[number];

/** The events a scene watches for: the calendar's five and the scene's own. */
export type SceneEventKind = EventKind | "turn" | "noon" | "lap" | "perihelion";
export type SceneEvent = { kind: SceneEventKind; jd: number; tag: "real" | "rambam"; which?: Season; year?: number };

export type SceneView = {
  focus: "Earth" | "Sun";
  distanceMeters: number;
  az: number;
  el: number;
  fov?: number;
  /** Look down the Earth's axis of the scene's date (abovePole) instead of az and el. */
  pole?: boolean;
};
export type Scene = {
  id: SceneId;
  rate: RateId;
  /** Where the eye goes; none for scene 4, which is a panel beside the sky. */
  view: SceneView | null;
  /** The sky overlays the scene draws (render/layers/OverlayLayer.ts). */
  overlays: readonly string[];
  /** The events the scene watches; "Stop at each event" stops at these. */
  kinds: readonly SceneEventKind[];
  /** The event whose arrival answers the scene's guess. */
  answer: SceneEventKind | null;
  /** The guess's options (i18n keys play.scene.N.guess.<option>), the right one first in this list. */
  options: readonly string[];
};

const AU = 1.495978707e11;
export const SCENE_TABLE: Readonly<Record<SceneId, Scene>> = {
  1: {
    id: 1,
    rate: "hour",
    // From above the Earth's north pole (90° − 23.44° above the ecliptic, toward ecliptic longitude 90° in our time),
    // 90,000 km out: Jerusalem's line turns in the plane of the picture, and meets the Sun's line at each noon.
    // openScene replaces az and el with the pole of the scene's date (abovePole).
    view: { focus: "Earth", distanceMeters: 9e7, az: Math.PI / 2, el: ((90 - 23.4392911) * Math.PI) / 180, pole: true },
    overlays: ["jerusalem-line", "sun-flag", "sun-star-flag"],
    kinds: ["turn", "noon", "sunset"],
    answer: "turn",
    options: ["short", "same", "past"],
  },
  2: {
    id: 2,
    rate: "day",
    // The Moon's orbit (384,400 km) a quarter of the height, clear of the panels below.
    view: { focus: "Earth", distanceMeters: 2.4e9, az: -1.2, el: 1.5 },
    overlays: ["star-flag", "sun-flag", "molad-marker"],
    kinds: ["lap", "newMoon", "molad"],
    answer: "lap",
    options: ["no", "yes"],
  },
  3: {
    id: 3,
    rate: "week",
    // From 22° above the ecliptic, on the side of longitude 0°: the north end of the axis leans toward 90°, across the picture.
    view: { focus: "Sun", distanceMeters: 4.6 * AU, az: 0, el: 0.38 },
    overlays: ["earth-axis", "season-marks"],
    kinds: ["season", "perihelion"],
    answer: "perihelion",
    options: ["winter", "summer"],
  },
  4: { id: 4, rate: "year", view: null, overlays: [], kinds: [], answer: null, options: ["eleven", "thirty", "none"] },
  5: {
    id: 5,
    rate: "month",
    view: { focus: "Sun", distanceMeters: 58 * AU, az: -1.2, el: 1.5 },
    overlays: [],
    // No stops: the laps are the events here, and a stop each season would halt Mercury before its first lap.
    kinds: [],
    answer: null,
    options: ["mercury", "earth", "neptune"],
  },
};

/** Where a scene starts: scene 1 at the next noon in Jerusalem, scene 2 at the next new Moon, the others now. */
export function sceneStart(id: SceneId, jd: number): number {
  if (id === 1) return nextNoon(jd);
  if (id === 2) return nextNewMoon(jd + SAME_EVENT_DAYS);
  return jd;
}

/** The next noon in Jerusalem (the Sun on its meridian) after jd. */
export function nextNoon(jd: number): number {
  for (let d = Math.floor(jd - 0.5) + 0.5 - 1; ; d += 1) {
    const n = sunNoon(d, JERUSALEM).jd;
    if (n > jd + SAME_EVENT_DAYS) return n;
  }
}

/** One turn of the Earth against the stars, days (IERS: 86,164.0905 s). */
export const SIDEREAL_DAY = 86164.0905 / 86400;

/** The first event of a scene's kind after jd; `ref` is the moment the scene's lines were planted. */
export function nextSceneEvent(kind: SceneEventKind, jd: number, ref: number): SceneEvent | null {
  switch (kind) {
    case "turn": {
      // Jerusalem back on the star line: whole turns of the Earth against the stars since ref.
      const n = Math.max(1, Math.floor((jd + SAME_EVENT_DAYS - ref) / SIDEREAL_DAY) + 1);
      return { kind, jd: ref + n * SIDEREAL_DAY, tag: "real" };
    }
    case "noon":
      return { kind, jd: nextNoon(jd), tag: "real" };
    case "lap": {
      // The Moon back at the star it stood against at ref: a sidereal month after ref, then after each lap.
      let t = siderealReturn(ref);
      while (t <= jd + SAME_EVENT_DAYS) t = siderealReturn(t);
      return { kind, jd: t, tag: "real" };
    }
    case "perihelion": {
      const y = civilFromJd(jd).year;
      for (const yy of [y, y + 1]) {
        const p = perihelion(yy);
        if (p > jd + SAME_EVENT_DAYS) return { kind, jd: p, tag: "real" };
      }
      return null;
    }
    default: {
      const e: PlayEvent | null = nextEvent(kind, jd);
      return e && { kind: e.kind, jd: e.jd, tag: e.tag, ...(e.which ? { which: e.which } : {}), ...(e.year !== undefined ? { year: e.year } : {}) };
    }
  }
}

/**
 * Watches the clock for a scene's events. Each step returns the events passed since the last step, in order.
 * Running backwards or jumping more than a year re-seeds without events (the counters still count).
 */
export class SceneWatcher {
  private at: number | null = null;
  private next = new Map<SceneEventKind, SceneEvent>();
  constructor(
    private kinds: readonly SceneEventKind[],
    private ref: number,
  ) {}
  seed(jd: number): void {
    this.at = jd;
    this.next.clear();
    for (const k of this.kinds) {
      const e = nextSceneEvent(k, jd, this.ref);
      if (e) this.next.set(k, e);
    }
  }
  step(jd: number): SceneEvent[] {
    if (this.at === null || jd < this.at || jd - this.at > 400) {
      this.seed(jd);
      return [];
    }
    const out: SceneEvent[] = [];
    for (const k of this.kinds) {
      let e = this.next.get(k);
      while (e && e.jd <= jd) {
        out.push(e);
        e = nextSceneEvent(k, e.jd, this.ref) ?? undefined;
      }
      if (e) this.next.set(k, e);
      else this.next.delete(k);
    }
    this.at = jd;
    return out.sort((x, y) => x.jd - y.jd);
  }
}

/* ---------- scene 2: real months against the molad ---------- */

/** The molad's month, days: 29 days, 12 hours and 793 chalakim (Rambam 6:3). */
export const MOLAD_MONTH_DAYS = MONTH / 25920;

/** The lengths of `count` real months, new Moon to new Moon, from the first new Moon after jd. */
export function realMonths(jd: number, count: number): { start: number; days: number }[] {
  const out: { start: number; days: number }[] = [];
  let a = nextNewMoon(jd);
  for (let i = 0; i < count; i++) {
    const b = nextNewMoon(a + SAME_EVENT_DAYS);
    out.push({ start: a, days: b - a });
    a = b;
  }
  return out;
}

/* ---------- scene 4: the nineteen years ---------- */

export type CycleRow = {
  /** The Hebrew year. */
  year: number;
  /** Its place in the nineteen-year cycle, 1 to 19. */
  place: number;
  months: 12 | 13;
  /** Days from Rosh Hashanah to Rosh Hashanah. */
  days: number;
  /** Rav Ada's year (Rambam 10:1) minus this year, days: the year's shortfall (negative: it ran over). */
  short: number;
  /** The jar after this year: the shortfalls added up from the cycle's start, days. */
  jar: number;
  /** 15 Nisan of this year, days after the March equinox of its spring. */
  pesach: number;
  /** Where 15 Nisan would fall had no month been added since the cycle began, days after the March equinox. */
  pesachNoLeap: number;
};

/** Where in the nineteen-year cycle a Hebrew year falls, 1 to 19 (year 1 of the world is year 1 of the first cycle). */
export const cyclePlace = (y: number) => ((((y - 1) % 19) + 19) % 19) + 1;

/** The nineteen years of the cycle that holds Hebrew year y. All but the equinox come from packages/calendar. */
export function cycleRows(y: number): CycleRow[] {
  const first = y - cyclePlace(y) + 1;
  const rows: CycleRow[] = [];
  let jar = 0;
  let added = 0;
  for (let i = 0; i < 19; i++) {
    const year = first + i;
    const days = roshHashanah(year + 1).eday - roshHashanah(year).eday;
    const short = YEAR_DAYS.ada! - days;
    jar += short;
    const leap = isLeap(year);
    if (leap) added += 1; // the added month comes before Nisan, in the same year
    const pesach = pesachAfterEquinox(year);
    rows.push({ year, place: i + 1, months: leap ? 13 : 12, days, short, jar, pesach, pesachNoLeap: pesach - added * MOLAD_MONTH_DAYS });
  }
  return rows;
}

/**
 * 15 Nisan of Hebrew year y, days after the March equinox of that spring, measured from noon of its daytime (the
 * JDN's own instant). U6-AUDIT S3d: measuring from the end of the civil day read a day high.
 */
export function pesachAfterEquinox(y: number): number {
  const jdn = jdnFromEday(hebrewToEday(y, 1, 15));
  return jdn - equinox(civilFromJd(jdn).year, "march");
}

/* ---------- scene 5: the planets' laps ---------- */

const lonOf = (p: { x: number; y: number }) => (Math.atan2(p.y, p.x) * 180) / Math.PI;
const wrap360 = (d: number) => ((d % 360) + 360) % 360;

/**
 * Whole laps round the Sun since `from`, against the stars: the angle swept, from the planet's real places, with the
 * mean year only to count whole turns (no planet strays half a turn from its mean place).
 */
export function lapsSince(planet: (typeof PLANETS)[number], from: number, jd: number): number {
  const sun = bodyPosition("Sun", from);
  const sunNow = bodyPosition("Sun", jd);
  const a = bodyPosition(planet, from);
  const b = bodyPosition(planet, jd);
  const d = wrap360(lonOf({ x: b.x - sunNow.x, y: b.y - sunNow.y }) - lonOf({ x: a.x - sun.x, y: a.y - sun.y }));
  const mean = ((jd - from) / ORBITAL_PERIOD_DAYS[planet]) * 360;
  const turns = Math.round((mean - d) / 360);
  return Math.floor((turns * 360 + d) / 360);
}

/* ---------- scene 3: the tilt and the tekufot ---------- */

/** The J2000 obliquity, degrees (IAU 2006: 84,381.406″). */
export const OBLIQUITY_DEG = 84381.406 / 3600;
/**
 * Orbit angles that look down the Earth's axis from above its north pole on a date (scene 1). The pole of date
 * (packages/ephemeris earthPole) points toward ecliptic longitude 90° in our time (U6-AUDIT B1 had the sign
 * reversed) and moves with precession on other dates (U6-AUDIT S1).
 */
export function abovePole(jd: number): { az: number; el: number } {
  const p = earthPole(jd);
  return { az: Math.atan2(p.y, p.x), el: Math.asin(Math.max(-1, Math.min(1, p.z))) };
}

export type SeasonMark = { kind: Season | "perihelion"; jd: number; /** The Earth from the Sun, AU, J2000 ecliptic. */ au: { x: number; y: number; z: number } };
const markCache = new Map<number, SeasonMark[]>();
/** The Earth's places at the four tekufot and its perihelion in a civil year. */
export function seasonMarks(year: number): SeasonMark[] {
  const hit = markCache.get(year);
  if (hit) return hit;
  const at = (kind: SeasonMark["kind"], jd: number): SeasonMark => {
    const e = bodyPosition("Earth", jd);
    const s = bodyPosition("Sun", jd);
    return { kind, jd, au: { x: e.x - s.x, y: e.y - s.y, z: e.z - s.z } };
  };
  const out = [...(["march", "june", "september", "december"] as const).map((k) => at(k, equinox(year, k))), at("perihelion", perihelion(year))];
  markCache.set(year, out);
  return out;
}
