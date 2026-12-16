/** The Rambam section's strings (ARCHITECTURE 10): Hebrew and English complete and matched, every key the code uses present. */
import { describe, expect, it } from "vitest";
import en from "./locales/en.json";
import he from "./locales/he.json";
import mainEn from "../../ui/locales/en.json";
import mainHe from "../../ui/locales/he.json";
import { CARD_IDS, CARDS } from "./cards.ts";
import { formatRef, readerRef } from "./i18n.ts";
import { DEFAULT_LAYERS, sunItems } from "./logic.ts";
import { UNITS, UNIT_D } from "./units.ts";

const flat = (o: object, p = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const enMap = new Map(flat(en));
const heMap = new Map(flat(he));

describe("the section's strings in both languages", () => {
  it("has the same keys in Hebrew and English, none empty", () => {
    expect([...heMap.keys()].sort()).toEqual([...enMap.keys()].sort());
    for (const v of [...enMap.values(), ...heMap.values()]) expect(v.trim()).not.toBe("");
  });

  it("keeps interpolation placeholders matched", () => {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();
    for (const [k, v] of enMap) expect(ph(heMap.get(k)!), k).toEqual(ph(v));
  });

  it("writes Hebrew in Hebrew letters", () => {
    for (const k of ["rambam.title", "rambam.header", "rambam.d.d8.say", "rambam.tag.rambam"]) expect(heMap.get(k)).toMatch(/[א-ת]/);
  });

  it("does not take a key of the main locale files", () => {
    expect(Object.keys(mainEn)).not.toContain("rambam");
    expect(Object.keys(mainHe)).not.toContain("rambam");
  });

  it("the main locale files carry the top bar's entry and the Calculator's link", () => {
    expect(mainEn.mode.rambam).toBe("Rambam");
    expect(mainHe.mode.rambam).toMatch(/[א-ת]/);
    expect(mainEn.calc.rambamFrame).toBe("This evening in the Rambam's own frame");
    expect(mainHe.calc.rambamFrame).toMatch(/[א-ת]/);
  });
});

describe("every key the section's code builds exists", () => {
  const has = (k: string) => expect(enMap.has(k) && heMap.has(k), k).toBe(true);
  it("units, beats, mazalot, weekdays", () => {
    for (const u of UNITS) has(`rambam.units.name.${u.id}`);
    for (const b of UNIT_D) {
      has(`rambam.d.${b.id}.title`);
      has(`rambam.d.${b.id}.say`);
      for (const c of b.predict?.choices ?? []) has(`rambam.predict.choice.${c}`);
    }
    for (let i = 0; i < 12; i++) has(`rambam.mazal.${i}`);
    for (let i = 0; i < 7; i++) has(`rambam.clock.weekday.${i}`);
  });

  it("cards and their chips", () => {
    for (const id of CARD_IDS) {
      has(`rambam.card.${id}.name`);
      has(`rambam.card.${id}.text`);
      has(`rambam.card.${id}.who`);
      if (CARDS[id].sizes) has(`rambam.card.${id}.sizes`);
      if (CARDS[id].enlargedText) has(`rambam.card.${id}.textEnlarged`);
    }
  });

  it("the tags and what sets them", () => {
    for (const item of sunItems(DEFAULT_LAYERS, true, true)) {
      has(`rambam.why.${item.why}`);
      has(`rambam.tag.${item.tag}`);
    }
  });

  it("layers and rates", () => {
    for (const k of Object.keys(DEFAULT_LAYERS)) has(`rambam.layers.${k}`);
    for (const r of ["day", "month", "year"]) has(`rambam.play.rates.${r}`);
  });
});

describe("references are written for the language", () => {
  it("in Hebrew letters in Hebrew", () => {
    expect(formatRef("13:2–8", "en")).toBe("13:2–8");
    expect(formatRef("13:2–8", "he")).toBe("י\"ג, ב'–ח'");
    expect(formatRef("11:16", "he")).toBe('י"א, ט"ז');
    expect(formatRef("12:1", "he")).toBe("י\"ב, א'");
  });
});

describe("the reader's title (R2 audit S4)", () => {
  it("never joins halachot of different chapters", () => {
    expect(readerRef(["kh.11.13", "kh.13.1", "kh.13.2"], "en")).toBe("11:13; 13:1–2");
    expect(readerRef(["kh.13.2", "kh.13.4", "kh.13.7"], "en")).toBe("13:2; 13:4; 13:7");
    expect(readerRef(["kh.12.1", "kh.12.2"], "en")).toBe("12:1–2");
    expect(readerRef(["kh.11.13", "kh.13.1", "kh.13.2"], "he")).toBe(`${formatRef("11:13", "he")}; ${formatRef("13:1–2", "he")}`);
  });
});
