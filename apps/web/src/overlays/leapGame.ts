/**
 * Lesson 6, beat 5 (STORYBOARDS 3): keep 15 Nisan in spring for 19 years by adding a thirteenth month. A Model of
 * the sky's year and month (calendarChecks.ts): each year Pesach comes 12 months later, 10.88 days earlier in the
 * seasons; a thirteenth month before Nisan moves it 29.53 days later. "Spring" is the quarter of the year from
 * the March equinox. The game starts at Pesach 5777 (11 April 2017, 22 days after the equinox).
 */
import { isLeap } from "@khu/calendar";
import { SYNODIC_MONTH, tropicalYear } from "../modes/learn/calendarChecks.ts";

export const GAME_START_YEAR = 5777;
/** Days from the March equinox (20 March 2017) to 15 Nisan 5777 (11 April 2017). */
export const START_OFFSET = 22;
export const YEARS = 19;
const YEAR = tropicalYear(2017);
const SHIFT = YEAR - 12 * SYNODIC_MONTH;
const SPRING = YEAR / 4;

/** The calendar's own choice for the 19 years after 5777: a leap year when its Adar II comes before its Pesach. */
export const REAL_LEAPS: readonly boolean[] = Array.from({ length: YEARS }, (_, k) => isLeap(GAME_START_YEAR + 1 + k));

export type GameState = { offsets: number[]; offset: number; leaps: number; allSpring: boolean; leftSpringAt: number | null };

/** Where Pesach falls in the seasons after the years played, each true if a month was added before its Nisan. */
export function leapGame(choices: readonly boolean[]): GameState {
  const offsets = [START_OFFSET];
  for (const leap of choices) offsets.push(offsets[offsets.length - 1]! - SHIFT + (leap ? SYNODIC_MONTH : 0));
  const outside = offsets.findIndex((o) => o < 0 || o >= SPRING);
  return { offsets, offset: offsets[offsets.length - 1]!, leaps: choices.filter(Boolean).length, allSpring: outside === -1, leftSpringAt: outside === -1 ? null : outside };
}

/** A season for a number of days after the March equinox: 0 spring, 1 summer, 2 autumn, 3 winter. */
export const seasonOf = (offset: number) => Math.floor((((offset % YEAR) + YEAR) % YEAR) / SPRING) as 0 | 1 | 2 | 3;
export { SHIFT as MOON_YEAR_SHORTFALL, YEAR as SKY_YEAR };
