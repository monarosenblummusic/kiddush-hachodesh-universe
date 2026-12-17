/**
 * R3 audit (docs/audits/R3-AUDIT.md): B1, S1, S2, S3, S6, S8 and the remark on beat d3. Written before the fixes.
 * B1: outside the Rambam's evenings no figure of a construction stands under his name. S1: the Moon's chip then
 * names the Almagest. S2: the Almagest layer gives its own Moon and its gap to his. S3: the main drawing says its
 * small circle is fitted to his table of 15:6 and names no outside author. S6: every figure typed into a card is
 * held by a check. S8: the 3D view has a key in both languages.
 */
import { describe, expect, it } from "vitest";
import { COURSE_ADD, MOON_EQ } from "@khu/calendar";
import { CONSTANTS, TOLERANCES, latitudeCircleFormFit, moonEquationFit } from "@khu/rambam-model";
import { formatAngle } from "../calculator/format.ts";
import { MOON_CARD_IDS, MOON_CARDS, gapText, moonCardTag, moonCardWhoKey } from "./cards.ts";
import { DEFAULT_MOON_LAYERS, moonItems, moonRow, moonView } from "./logic.ts";
import { halacha } from "./sources.ts";
import { UNIT_D, UNIT_E } from "./units.ts";
import { SPHERES_KEY } from "./spheresKey.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";

const flat = (o: object, p = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const enMap = new Map(flat(en));
const heMap = new Map(flat(he));
const E = (k: string) => enMap.get(k) ?? "";
const H = (k: string) => heMap.get(k) ?? "";
/** Parts of 60 as the seforim write them: 10;19. */
const parts = (x: number) => {
  const m = Math.round(x * 60);
  return `${Math.floor(m / 60)};${String(m % 60).padStart(2, "0")}`;
};

describe("R3 audit B1: outside his window the equation drawn is Ptolemy's construction's, not his", () => {
  const out = moonView(14, false);
  it("day 14 is outside the window and the Rambam gives no equation", () => {
    expect(out.ok).toBe(false);
    expect(out.v.moonEq).toBeUndefined();
    expect(MOON_CARDS.moonEquation.value!(out)).toBeNull();
  });

  it("the construction's equation has its own Model card, which names the Almagest", () => {
    expect(MOON_CARD_IDS).toContain("fullEquation");
    expect(moonCardTag("fullEquation", false)).toBe("model");
    expect(moonCardTag("fullEquation", true)).not.toBe("rambam");
    expect(MOON_CARDS.fullEquation.value!(out)).toBe(formatAngle(Math.round(Math.abs(out.full.equation) * 3600), { seconds: false }));
    expect(MOON_CARDS.fullEquation.value!(out)).toBe("5°08′");
    expect(E("rambam.card.fullEquation.name")).toContain("Ptolemy's construction");
    expect(E("rambam.label.fullEquation")).toContain("Ptolemy");
    expect(E("rambam.card.fullEquation.who")).toContain("the Almagest");
    expect(E("rambam.card.fullEquation.who")).toContain("Not in the Rambam's text");
    expect(H("rambam.card.fullEquation.who")).toContain("אלמגסט");
    expect(H("rambam.card.fullEquation.who")).toContain("אינה בדברי הרמב״ם");
    expect(H("rambam.label.fullEquation")).toContain("תלמי");
  });

  it("the tag list does not say the angles are drawn at his figures on an evening he does not compute", () => {
    const whys = moonItems(DEFAULT_MOON_LAYERS, { ok: false, enlarged: false }, true, false).map((i) => i.why);
    expect(whys).not.toContain("moonFigures");
    expect(whys).toContain("moonFiguresOutside");
    expect(E("rambam.why.moonFiguresOutside")).not.toContain("exactly");
    expect(H("rambam.why.moonFiguresOutside")).not.toContain("בדיוק");
    // Inside the window it still says so.
    expect(moonItems(DEFAULT_MOON_LAYERS, { ok: true, enlarged: false }, true, false).map((i) => i.why)).toContain("moonFigures");
  });
});

describe("R3 audit S1: outside the window the Moon's chip names the Almagest", () => {
  it("names Ptolemy, says it is not in the Rambam's text and that he gives no rule for the evening (15:2)", () => {
    expect(moonCardWhoKey("moonBody", moonView(14, false))).toBe("rambam.card.moonBody.whoOutside");
    expect(moonCardWhoKey("moonBody", moonView(29, false))).toBe("rambam.card.moonBody.who");
    expect(moonCardWhoKey("trueMoon", moonView(14, false))).toBe("rambam.card.trueMoon.who");
    const w = E("rambam.card.moonBody.whoOutside");
    expect(w).toContain("the Almagest");
    expect(w).toContain("Not in the Rambam's text");
    expect(w).toContain("15:2");
    expect(w).not.toMatch(/^The Rambam/);
    expect(H("rambam.card.moonBody.whoOutside")).toContain("אלמגסט");
    expect(H("rambam.card.moonBody.whoOutside")).toContain("טו, ב");
  });
});

describe("R3 audit S2: the Almagest layer shows its own Moon and the gap to his", () => {
  it("on 2 Iyar 4938 the full construction puts the Moon 3′42″ from his 48°35′39″", () => {
    const m = moonView(29, false);
    expect(m.ok).toBe(true);
    expect(MOON_CARD_IDS).toContain("fullMoon");
    expect(moonCardTag("fullMoon", false)).toBe("model");
    expect(gapText(m.full.minusCalendarArcsec!)).toBe("3′42″");
    expect(MOON_CARDS.fullMoon.value!(m)).toBe("3′42″");
    expect(MOON_CARDS.fullMoon.value!(moonView(14, false))).toBeNull();
    expect(E("rambam.card.fullMoon.who")).toContain("the Almagest");
    expect(H("rambam.card.fullMoon.who")).toContain("אלמגסט");
    for (const k of ["rambam.label.fullMoon", "rambam.card.fullMoon.name", "rambam.card.fullMoon.text"]) {
      expect(enMap.has(k) && heMap.has(k), k).toBe(true);
    }
  });
});

describe("R3 audit S3: one statement of where the small circle's size comes from", () => {
  it("the main drawing says it is fitted to his table of 15:6 and names the Almagest only in the optional layer", () => {
    for (const k of ["rambam.card.epicycle.sizes", "rambam.card.carrier.sizes", "rambam.e.e1.say", "rambam.card.moonBody.text"]) {
      expect(E(k), k).not.toMatch(/Almagest|Ptolemy/);
      expect(H(k), k).not.toMatch(/אלמגסט|תלמי/);
    }
    expect(E("rambam.card.epicycle.sizes")).toContain("15:6");
    expect(E("rambam.e.e1.say")).toContain("15:6");
    expect(E("rambam.card.fullDeferent.who")).toContain("the Almagest");
  });
});

describe("R3 audit S6: the figures typed into the Moon's cards are held", () => {
  it("the full construction's sizes: 10;19, 49;41 and 5;15", () => {
    const s = E("rambam.card.fullDeferent.sizes");
    expect(parts(CONSTANTS.moonOffset)).toBe("10;19");
    expect(parts(CONSTANTS.moonDeferentRadius)).toBe("49;41");
    expect(parts(CONSTANTS.moonEpicycleRadius)).toBe("5;15");
    for (const x of [CONSTANTS.moonOffset, CONSTANTS.moonDeferentRadius, CONSTANTS.moonEpicycleRadius]) {
      expect(s).toContain(parts(x));
      expect(H("rambam.card.fullDeferent.sizes")).toContain(parts(x));
    }
  });

  it("the two fits: within 3′ (15:6) and within 1′ (16:11)", () => {
    const moon = moonEquationFit();
    expect(moon.ok).toBe(true);
    expect(moon.max).toBeLessThanOrEqual(TOLERANCES.moonEquationFit_arcmin);
    expect(E("rambam.card.epicycle.sizes")).toContain(`within ${TOLERANCES.moonEquationFit_arcmin}′`);
    const lat = latitudeCircleFormFit();
    expect(lat.ok).toBe(true);
    expect(lat.max).toBeLessThanOrEqual(TOLERANCES.latitudeFit_arcmin);
    expect(E("rambam.card.inclined.sizes")).toContain(`within ${TOLERANCES.latitudeFit_arcmin}′`);
  });

  it("the equation's greatest entry, 5°08′ at 100° (15:6)", () => {
    const top = Math.max(...MOON_EQ);
    const at = 10 * (MOON_EQ as readonly number[]).indexOf(top);
    expect(formatAngle(top * 60, { seconds: false })).toBe("5°08′");
    expect(at).toBe(100);
    expect(E("rambam.card.moonEquation.text")).toContain(`${formatAngle(top * 60, { seconds: false })}, at ${at}°`);
  });

  it("the head's motion, 3′11″ a day (16:2)", () => {
    const day = moonRow("node", 1);
    expect(Math.floor(day / 60)).toBe(3);
    expect(day % 60).toBe(11);
    expect(halacha("kh.16.2").text).toContain('ג\' חלקים וי"א שניות');
    expect(E("rambam.card.head.text")).toContain("3′11″ a day");
  });

  it("the double elongation on an evening of sighting, between 5° and 62° (15:2)", () => {
    expect(halacha("kh.15.2").text).toContain('מחמש מעלות עד ס"ב מעלות');
    expect(E("rambam.card.dblElong.text")).toContain("between 5° and 62°");
    // The table of 15:3 runs to 63°, one degree past the range.
    expect(COURSE_ADD[COURSE_ADD.length - 1]![0]).toBe(63);
  });

  it("the time of sighting, about a third of an hour after sunset (14:6)", () => {
    expect(halacha("kh.14.6").text).toContain("בכמו שליש שעה");
    expect(E("rambam.card.meanMoon.text")).toContain("about a third of an hour");
    expect(E("rambam.e.e3.say")).toContain("about a third of an hour");
    expect(H("rambam.card.meanMoon.text")).toContain("כשליש שעה");
    expect(H("rambam.e.e3.say")).toContain("כשליש שעה");
  });
});

describe("R3 audit S8: the 3D view names its parts", () => {
  it("has a key for the Earth, the Sun, the Moon, the head and the three circles, in both languages", () => {
    expect(SPHERES_KEY.map((k) => k.id)).toEqual(["earth", "sun", "moon", "head", "sunCircle", "moonCircle", "mazalot"]);
    for (const k of SPHERES_KEY) {
      expect(k.colour).toMatch(/^#[0-9a-f]{6}$/);
      expect(enMap.has(`rambam.spheres3d.key.${k.id}`) && heMap.has(`rambam.spheres3d.key.${k.id}`), k.id).toBe(true);
    }
    expect(new Set(SPHERES_KEY.map((k) => k.colour)).size).toBe(SPHERES_KEY.length);
    expect(enMap.has("rambam.spheres3d.keyTitle") && heMap.has("rambam.spheres3d.keyTitle")).toBe(true);
  });
});

describe("R3 audit, remark on beat d3: the table fixes the size only by its worst entry", () => {
  it("says so in both languages", () => {
    expect(UNIT_D.map((b) => b.id)).toContain("d3");
    expect(E("rambam.d.d3.say")).toContain("worst entry");
    expect(E("rambam.d.d3.say")).not.toContain("closer than any other size");
    expect(H("rambam.d.d3.say")).not.toContain("קרוב יותר מכל שיעור אחר");
    expect(UNIT_E.length).toBe(8);
  });
});
