/** The Journeys, in order (JOURNEYS 6; ARCHITECTURE 13: content/journeys/jN-slug/lesson.ts, he.json, en.json). */
import type { LessonFile } from "../lessons/index.ts";
import { lesson as beam } from "./j1-beam/lesson.ts";
import beamHe from "./j1-beam/he.json" with { type: "json" };
import beamEn from "./j1-beam/en.json" with { type: "json" };
import { lesson as moladMoon } from "./j2-molad-moon/lesson.ts";
import moladMoonHe from "./j2-molad-moon/he.json" with { type: "json" };
import moladMoonEn from "./j2-molad-moon/en.json" with { type: "json" };
import { lesson as grandTour } from "./j3-grand-tour/lesson.ts";
import grandTourHe from "./j3-grand-tour/he.json" with { type: "json" };
import grandTourEn from "./j3-grand-tour/en.json" with { type: "json" };
import { lesson as sunAsStar } from "./j4-sun-as-star/lesson.ts";
import sunAsStarHe from "./j4-sun-as-star/he.json" with { type: "json" };
import sunAsStarEn from "./j4-sun-as-star/en.json" with { type: "json" };
import { lesson as orion } from "./j5-orion/lesson.ts";
import orionHe from "./j5-orion/he.json" with { type: "json" };
import orionEn from "./j5-orion/en.json" with { type: "json" };
import { lesson as milkyWay } from "./j6-milky-way/lesson.ts";
import milkyWayHe from "./j6-milky-way/he.json" with { type: "json" };
import milkyWayEn from "./j6-milky-way/en.json" with { type: "json" };
import { lesson as galaxiesHide } from "./j7-galaxies-hide/lesson.ts";
import galaxiesHideHe from "./j7-galaxies-hide/he.json" with { type: "json" };
import galaxiesHideEn from "./j7-galaxies-hide/en.json" with { type: "json" };
import { lesson as rocksIce } from "./j8-rocks-ice/lesson.ts";
import rocksIceHe from "./j8-rocks-ice/he.json" with { type: "json" };
import rocksIceEn from "./j8-rocks-ice/en.json" with { type: "json" };
import { lesson as dayMonthYear } from "./j9-day-month-year/lesson.ts";
import dayMonthYearHe from "./j9-day-month-year/he.json" with { type: "json" };
import dayMonthYearEn from "./j9-day-month-year/en.json" with { type: "json" };

/** The Journeys of U3, the stars (JOURNEYS 6, Journeys 4 and 5). */
export const STAR_JOURNEYS: readonly LessonFile[] = [
  { lesson: sunAsStar, he: sunAsStarHe, en: sunAsStarEn },
  { lesson: orion, he: orionHe, en: orionEn },
];

/** The Journeys of U4, the Galaxy and beyond (JOURNEYS 6, Journeys 6 and 7). */
export const GALAXY_JOURNEYS: readonly LessonFile[] = [
  { lesson: milkyWay, he: milkyWayHe, en: milkyWayEn },
  { lesson: galaxiesHide, he: galaxiesHideHe, en: galaxiesHideEn },
];

/** The Journey of U5, the small worlds (docs/U5-PLAN.md section 4, Journey 8). In JOURNEYS by the owner's decision U5-A7 (16 Dec 2026). */
export const SMALL_WORLD_JOURNEYS: readonly LessonFile[] = [{ lesson: rocksIce, he: rocksIceHe, en: rocksIceEn }];

/** The Journey of U6, Play the calendar (docs/U5-PLAN.md section 5, Journey 9). In JOURNEYS by the owner's decision U6-A7 (16 Dec 2026). */
export const PLAY_JOURNEYS: readonly LessonFile[] = [{ lesson: dayMonthYear, he: dayMonthYearHe, en: dayMonthYearEn }];

/** Every Journey, in order: U2's three, then U3's (owner decision U3-A5), then U4's (owner decision U4-A6), then U5's (U5-A7), then U6's (U6-A7). */
export const JOURNEYS: readonly LessonFile[] = [
  { lesson: beam, he: beamHe, en: beamEn },
  { lesson: moladMoon, he: moladMoonHe, en: moladMoonEn },
  { lesson: grandTour, he: grandTourHe, en: grandTourEn },
  ...STAR_JOURNEYS,
  ...GALAXY_JOURNEYS,
  ...SMALL_WORLD_JOURNEYS,
  ...PLAY_JOURNEYS,
];
