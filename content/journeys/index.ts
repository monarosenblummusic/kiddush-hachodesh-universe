/** Every Journey of U2, in order (JOURNEYS 6; ARCHITECTURE 13: content/journeys/jN-slug/lesson.ts, he.json, en.json). */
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

export const JOURNEYS: readonly LessonFile[] = [
  { lesson: beam, he: beamHe, en: beamEn },
  { lesson: moladMoon, he: moladMoonHe, en: moladMoonEn },
  { lesson: grandTour, he: grandTourHe, en: grandTourEn },
];

import { lesson as sunAsStar } from "./j4-sun-as-star/lesson.ts";
import sunAsStarHe from "./j4-sun-as-star/he.json" with { type: "json" };
import sunAsStarEn from "./j4-sun-as-star/en.json" with { type: "json" };
import { lesson as orion } from "./j5-orion/lesson.ts";
import orionHe from "./j5-orion/he.json" with { type: "json" };
import orionEn from "./j5-orion/en.json" with { type: "json" };

/**
 * The Journeys of U3, the stars (JOURNEYS 6, Journeys 4 and 5). Kept apart from JOURNEYS, whose U2 tests pin its
 * three ids; the player lists both (STATUS flag U3-A5).
 */
export const STAR_JOURNEYS: readonly LessonFile[] = [
  { lesson: sunAsStar, he: sunAsStarHe, en: sunAsStarEn },
  { lesson: orion, he: orionHe, en: orionEn },
];
