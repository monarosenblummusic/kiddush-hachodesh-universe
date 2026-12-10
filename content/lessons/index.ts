/** Every lesson, in order (ARCHITECTURE 13: content/lessons/NN-slug/lesson.ts, he.json, en.json). */
import type { LessonInput } from "@khu/lessons";
import { lesson as prologue } from "./00-prologue/lesson.ts";
import prologueHe from "./00-prologue/he.json" with { type: "json" };
import prologueEn from "./00-prologue/en.json" with { type: "json" };
import { lesson as month } from "./01-month/lesson.ts";
import monthHe from "./01-month/he.json" with { type: "json" };
import monthEn from "./01-month/en.json" with { type: "json" };
import { lesson as molad } from "./02-molad/lesson.ts";
import moladHe from "./02-molad/he.json" with { type: "json" };
import moladEn from "./02-molad/en.json" with { type: "json" };
import { lesson as seeing } from "./03-seeing/lesson.ts";
import seeingHe from "./03-seeing/he.json" with { type: "json" };
import seeingEn from "./03-seeing/en.json" with { type: "json" };

import { lesson as witnesses } from "./04-witnesses/lesson.ts";
import witnessesHe from "./04-witnesses/he.json" with { type: "json" };
import witnessesEn from "./04-witnesses/en.json" with { type: "json" };
import { lesson as sunYear } from "./05-sun-year/lesson.ts";
import sunYearHe from "./05-sun-year/he.json" with { type: "json" };
import sunYearEn from "./05-sun-year/en.json" with { type: "json" };
import { lesson as moonYear } from "./06-moon-year/lesson.ts";
import moonYearHe from "./06-moon-year/he.json" with { type: "json" };
import moonYearEn from "./06-moon-year/en.json" with { type: "json" };
import { lesson as leapYear } from "./07-leap-year/lesson.ts";
import leapYearHe from "./07-leap-year/he.json" with { type: "json" };
import leapYearEn from "./07-leap-year/en.json" with { type: "json" };
import { lesson as fixedCalendar } from "./08-fixed-calendar/lesson.ts";
import fixedCalendarHe from "./08-fixed-calendar/he.json" with { type: "json" };
import fixedCalendarEn from "./08-fixed-calendar/en.json" with { type: "json" };
import { lesson as birkat } from "./09-birkat-hachamah/lesson.ts";
import birkatHe from "./09-birkat-hachamah/he.json" with { type: "json" };
import birkatEn from "./09-birkat-hachamah/en.json" with { type: "json" };
import { lesson as longView } from "./10-long-view/lesson.ts";
import longViewHe from "./10-long-view/he.json" with { type: "json" };
import longViewEn from "./10-long-view/en.json" with { type: "json" };

export type LessonFile = { lesson: LessonInput; he: Record<string, string>; en: Record<string, string> };

/** Phase 3: the Prologue and Lessons 1–3. */
const LESSONS_P3: readonly LessonFile[] = [
  { lesson: prologue, he: prologueHe, en: prologueEn },
  { lesson: month, he: monthHe, en: monthEn },
  { lesson: molad, he: moladHe, en: moladEn },
  { lesson: seeing, he: seeingHe, en: seeingEn },
];

/** Phase 4: Lessons 4–10 (STORYBOARDS 3). */
export const LESSONS_P4: readonly LessonFile[] = [
  { lesson: witnesses, he: witnessesHe, en: witnessesEn },
  { lesson: sunYear, he: sunYearHe, en: sunYearEn },
  { lesson: moonYear, he: moonYearHe, en: moonYearEn },
  { lesson: leapYear, he: leapYearHe, en: leapYearEn },
  { lesson: fixedCalendar, he: fixedCalendarHe, en: fixedCalendarEn },
  { lesson: birkat, he: birkatHe, en: birkatEn },
  { lesson: longView, he: longViewHe, en: longViewEn },
];

/** The one lesson list, in order (P4-A2, owner, 10 Dec 2026). */
export const LESSONS: readonly LessonFile[] = [...LESSONS_P3, ...LESSONS_P4];
