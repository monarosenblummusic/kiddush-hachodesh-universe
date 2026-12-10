/**
 * STORYBOARDS 7.5: the Journey each lesson offers at its end, beside the hand-over to the next lesson.
 * "calendar-anywhere" is the panel of JOURNEYS 5 for the Earth, not a Journey. Lessons 4, 8 and 9 offer none.
 */
export const JOURNEY_OFFERS: Readonly<Record<string, readonly string[]>> = {
  "01-month": ["j2-molad-moon"],
  "02-molad": ["j2-molad-moon"],
  "03-seeing": ["j1-beam"],
  "05-sun-year": ["j3-grand-tour"],
  "06-moon-year": ["j4-sun-as-star"],
  "07-leap-year": ["calendar-anywhere"],
  "10-long-view": ["j5-orion", "j6-milky-way", "j7-galaxies-hide"],
};
