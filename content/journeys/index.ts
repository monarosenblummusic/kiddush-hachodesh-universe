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
