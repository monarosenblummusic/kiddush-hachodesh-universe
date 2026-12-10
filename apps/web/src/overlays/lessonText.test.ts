import { describe, expect, it } from "vitest";
import i18next from "i18next";
import en from "../ui/locales/en.json";
import he from "../ui/locales/he.json";
import { civilDateText, parseHebrewYear } from "./lessonText.ts";
import { OVERLAY_TAGS } from "../world/hud.ts";

const i18n = i18next.createInstance();
await i18n.init({ lng: "en", resources: { en: { translation: en }, he: { translation: he } } });

describe("PHASE4-AUDIT B1: a Hebrew year typed by hand", () => {
  it("acts only on a whole year from 2 to 9999", () => {
    expect(parseHebrewYear("5750")).toBe(5750);
    expect(parseHebrewYear(" 5787 ")).toBe(5787);
    expect(parseHebrewYear("2")).toBe(2);
    expect(parseHebrewYear("9999")).toBe(9999);
    for (const x of ["", "1", "0", "57a0", "-5", "5750.5", "10000", "57 50"]) expect(parseHebrewYear(x)).toBeNull();
  });
});

describe("PHASE4-AUDIT S4: civil dates in the reader's language", () => {
  it("writes Gregorian dates in full", () => {
    expect(civilDateText(i18n.getFixedT("en"), "en", "2026-09-12")).toBe("12 September 2026");
    expect(civilDateText(i18n.getFixedT("he"), "he", "2026-09-12")).toContain("2026");
    expect(civilDateText(i18n.getFixedT("he"), "he", "2026-09-12")).toContain("בספטמבר");
  });
  it("says a date before 15 October 1582 is Julian, and a year before the common era is BCE", () => {
    expect(civilDateText(i18n.getFixedT("en"), "en", "1178-04-28")).toBe("28 April 1178 (Julian calendar)");
    expect(civilDateText(i18n.getFixedT("en"), "en", "-3759-09-27")).toBe("27 September 3760 BCE (Julian calendar)");
    expect(civilDateText(i18n.getFixedT("he"), "he", "-3759-09-27")).toContain("3760 לפנה״ס");
    expect(civilDateText(i18n.getFixedT("en"), "en", "1582-10-15")).toBe("15 October 1582");
  });
});

describe("PHASE4-AUDIT S5, S6", () => {
  it("tags the calendar with a gate taken out as a Model", () => {
    expect(OVERLAY_TAGS["gate-removed"]?.tag).toBe("model");
  });
  it("names the court's pairs with Hebrew letters in Hebrew", () => {
    expect(he.overlay.court.letter).toEqual({ a: "א׳", b: "ב׳", c: "ג׳" });
    expect(en.overlay.court.letter).toEqual({ a: "A", b: "B", c: "C" });
  });
});
