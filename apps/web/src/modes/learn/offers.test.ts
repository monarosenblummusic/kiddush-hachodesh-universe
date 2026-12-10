/** STORYBOARDS 7.5: which Journey each lesson offers at its end. */
import { describe, expect, it } from "vitest";
import { JOURNEY_OFFERS } from "./offers.ts";
import { LESSONS } from "@khu/content";
import { JOURNEYS } from "@khu/content/journeys";

describe("the Journey each lesson offers (STORYBOARDS 7.5)", () => {
  it("is the table, and Lessons 4, 8 and 9 offer none", () => {
    expect(JOURNEY_OFFERS).toEqual({
      "01-month": ["j2-molad-moon"],
      "02-molad": ["j2-molad-moon"],
      "03-seeing": ["j1-beam"],
      "05-sun-year": ["j3-grand-tour"],
      "06-moon-year": ["j4-sun-as-star"],
      "07-leap-year": ["calendar-anywhere"],
      "10-long-view": ["j5-orion", "j6-milky-way", "j7-galaxies-hide"],
    });
  });

  it("names lessons and Journeys that exist", () => {
    const lessons = new Set(LESSONS.map((f) => f.lesson.id));
    const journeys = new Set([...JOURNEYS.map((f) => f.lesson.id), "calendar-anywhere"]);
    for (const [l, js] of Object.entries(JOURNEY_OFFERS)) {
      expect(lessons.has(l)).toBe(true);
      for (const j of js) expect(journeys.has(j)).toBe(true);
    }
  });
});
