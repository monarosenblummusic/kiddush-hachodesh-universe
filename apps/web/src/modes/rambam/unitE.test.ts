/**
 * Unit E, the Moon (RAMBAM-SECTION-PLAN 6, phase R3): every figure a beat states is a check that CI runs, every
 * number in a beat's words is one of those checked values, the figures it quotes from the Rambam are in his Hebrew,
 * the halachot of chapters 14–16 are shown in order with a fresh English rendering, and the drawing's logic holds
 * the worked example of 2 Iyar 4938 (SPEC-RAMBAM 8.7, vector B1).
 */
import { describe, expect, it } from "vitest";
import { DEG, visibility, visibilityForN } from "@khu/calendar";
import { CONSTANTS, TOLERANCES } from "@khu/rambam-model";
import { AssertionSchema } from "@khu/lessons";
import { runCheck } from "../learn/checks.ts";
import { formatAngle } from "../calculator/format.ts";
import { MOON_CARD_IDS, MOON_CARDS, moonCardTag } from "./cards.ts";
import { RAMBAM_SECTION_CHECKS, moonExample } from "./checks.ts";
import {
  DAILY_MOON_DEG,
  DEFAULT_MOON_LAYERS,
  ENLARGE_MOON,
  courseAddOf,
  latitudeOf,
  moonEquationOf,
  moonItems,
  moonRow,
  moonView,
  nForMeanMoon,
  sectionTag,
  seasonalOf,
} from "./logic.ts";
import { ACTIVE_UNITS, RAMBAM_DEFAULT_N, RAMBAM_MOON_N, defaultNFor } from "./nav.ts";
import { formatRef } from "./i18n.ts";
import { HALACHOT, halacha, rendering } from "./sources.ts";
import { MOON_EXAMPLE_N, UNITS, UNIT_E } from "./units.ts";
import { showValue } from "./values.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";
import moonRenderings from "./locales/renderings.moon.en.json";

const placeholders = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!);
const flat = (o: object, p = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const enMap = new Map(flat(en));
const heMap = new Map(flat(he));
const has = (k: string) => expect(enMap.has(k) && heMap.has(k), k).toBe(true);
const beat = (id: string) => UNIT_E.find((b) => b.id === id)!;

describe("Unit E is built and opens on the Rambam's example", () => {
  it("is active, has eight beats, one of which asks for a guess first", () => {
    expect(ACTIVE_UNITS).toContain("e");
    expect(UNITS.find((u) => u.id === "e")!.beats).toBe(UNIT_E);
    expect(UNIT_E.map((b) => b.id)).toEqual(["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"]);
    expect(UNIT_E.filter((b) => b.predict)).toHaveLength(1);
    expect(beat("e5").predict!.choices).toContain(beat("e5").predict!.answer);
  });

  it("opens on 2 Iyar 4938, day 29, the evening of 15:8 and 16:19", () => {
    expect(MOON_EXAMPLE_N).toBe(29);
    expect(RAMBAM_MOON_N).toBe(29);
    expect(UNITS.find((u) => u.id === "e")!.example).toBe(29);
    expect(visibility(4938, 2, 2).N).toBe(29);
    expect(defaultNFor("e")).toBe(29);
    expect(defaultNFor("d")).toBe(RAMBAM_DEFAULT_N);
    expect(defaultNFor(null)).toBe(RAMBAM_DEFAULT_N);
  });
});

describe("Unit E's checks (CLAUDE.md: every factual claim has a check CI runs)", () => {
  it("every value and check of every beat is a valid assertion and passes", () => {
    let count = 0;
    for (const b of UNIT_E) {
      for (const a of [...Object.values(b.values).map((v) => v.a), ...b.checks]) {
        expect(AssertionSchema.safeParse(a).success, `${b.id} ${a.fn}`).toBe(true);
        const r = runCheck(a);
        expect(r.ok, `${b.id}: ${r.message}`).toBe(true);
        count++;
      }
    }
    expect(count).toBeGreaterThan(70);
  });

  it("the new checks are under the calendar's name", () => {
    for (const k of ["calendar.moonRow", "calendar.moonEpoch", "calendar.seasonalAdj", "calendar.courseAdd", "calendar.moonEquation", "calendar.moonEquationGreatest", "calendar.latitudeOf", "calendar.moonExample"]) {
      expect(RAMBAM_SECTION_CHECKS[k], k).toBeTypeOf("function");
    }
  });

  it("each figure a beat quotes from the Rambam is in the halacha's Hebrew", () => {
    const quotes = UNIT_E.flatMap((b) => (b.quotes ?? []).map(([id, phrase]) => ({ b: b.id, id, phrase })));
    expect(quotes.length).toBeGreaterThanOrEqual(15);
    for (const q of quotes) {
      expect(b(q.b).halachot, `${q.b} quotes ${q.id}, which it shows`).toContain(q.id);
      expect(halacha(q.id).text, `${q.b} ${q.id}`).toContain(q.phrase);
    }
    function b(id: string) {
      return beat(id);
    }
  });

  it("every number in a beat's words is a placeholder filled by a checked value, in both languages", () => {
    for (const b of UNIT_E) {
      const reveal = (loc: typeof en) => (b.predict ? placeholders(loc.rambam.predictMoon.reveal) : []);
      for (const loc of [en, he] as (typeof en)[]) {
        const d = loc.rambam.e[b.id as keyof typeof loc.rambam.e];
        for (const p of placeholders(d.say).concat(reveal(loc))) expect(b.values[p], `${b.id} {{${p}}}`).toBeDefined();
      }
      const usedEn = placeholders(en.rambam.e[b.id as keyof typeof en.rambam.e].say).concat(reveal(en));
      for (const k of Object.keys(b.values)) expect(usedEn, `${b.id} value ${k} is never shown`).toContain(k);
    }
  });

  it("formats a value as the beat shows it", () => {
    expect(showValue(beat("e1").values.radius!)).toBe("5;15");
    expect(showValue(beat("e1").values.distance!)).toBe("58;36");
    expect(showValue(beat("e4").values.fit!)).toBe("0.73");
    expect(showValue(beat("e5").values.greatest!)).toBe("5°08′24″");
    expect(showValue(beat("e5").values.fit!)).toBe("2.17");
    expect(showValue(beat("e8").values.fit!)).toBe("0.44");
    expect(showValue(beat("e3").values.s6!)).toBe("−30′");
  });
});

describe("the worked example of 2 Iyar 4938 (SPEC-RAMBAM 8.7, B1)", () => {
  const v = visibilityForN(MOON_EXAMPLE_N);
  const x = moonExample(MOON_EXAMPLE_N);
  it("shows the calendar's figures, which are the Rambam's", () => {
    expect(v.status).toBe("OK");
    expect(x).toMatchObject({
      meanSun: "35°38′33″",
      seasonal: "+15′",
      meanMoon: "53°36′39″",
      meanCourse: "103°21′46″",
      elong: "17°58′06″",
      dblElong: "35°56′12″",
      courseAdd: 5,
      correctCourseDeg: 108,
      equation: "5°01′",
      equationSign: "subtract",
      trueMoon: "48°35′39″",
      sign: 1,
      within: "18°36′",
      meanNode: "182°29′37″",
      head: "177°30′23″",
      headSign: 5,
      headWithin: "27°30′",
      tailSign: 11,
      tailWithin: "27°30′",
      latCourse: "231°06′",
      latCourseDeg: 231,
      latitude: "3°53′",
      latitudeDir: "south",
    });
    expect(showValue(beat("e6").values.trueMoon!)).toBe(formatAngle(v.trueMoon!));
  });

  it("an evening the Rambam does not compute says so, and gives only the figures he does", () => {
    const far = moonExample(RAMBAM_DEFAULT_N);
    expect(far.status).not.toBe("OK");
    expect(far).not.toHaveProperty("trueMoon");
    expect(far.meanMoon).toMatch(/°/);
  });
});

describe("the Moon's logic (logic.ts)", () => {
  it("the rows are the calendar's", () => {
    expect(formatAngle(moonRow("moon", 1))).toBe("13°10′35″");
    expect(formatAngle(moonRow("course", 10))).toBe("130°39′00″");
    expect(formatAngle(moonRow("node", 1000))).toBe("52°57′10″");
    expect(DAILY_MOON_DEG).toBeCloseTo(13 + 10 / 60 + 35 / 3600, 9);
  });

  it("the small tables are read as the calendar reads them", () => {
    expect([0, 14, 15, 59, 60, 119, 120, 164, 165, 194, 195, 239, 240, 299, 300, 344, 345, 359].map(seasonalOf)).toEqual([
      0, 0, 15, 15, 30, 30, 15, 15, 0, 0, -15, -15, -30, -30, -15, -15, 0, 0,
    ]);
    expect([0, 5, 6, 11, 12, 36, 63, 64].map(courseAddOf)).toEqual([0, 0, 1, 1, 2, 5, 9, null]);
    expect(moonEquationOf(108)).toBe(301 * 60);
    expect(moonEquationOf(252)).toBe(moonEquationOf(108));
    expect(latitudeOf(231)).toBe(-233 * 60);
    expect(latitudeOf(0)).toBe(0);
  });

  it("the view at the example: his true Moon, the table construction, the head and the latitude", () => {
    const m = moonView(MOON_EXAMPLE_N, false);
    expect(m.ok).toBe(true);
    expect(m.table).not.toBeNull();
    expect(m.moonLon).toBeCloseTo(m.v.trueMoon! / DEG, 12);
    expect(m.moonLat).toBeCloseTo(-(3 + 53 / 60), 12);
    expect(m.headDeg).toBeCloseTo(177 + 30 / 60 + 23 / 3600, 9);
    // At true proportions the construction lands within 5.5′ of his true Moon (SPEC-RAMBAM-MODEL 4.4, 10).
    expect(Math.abs(m.table!.closureArcsec!)).toBeLessThanOrEqual(TOLERANCES.moonClosure_arcmin * 60);
    expect(m.table!.carrierRadius).toBeCloseTo(CONSTANTS.moonTableDistance, 12);
  });

  it("outside the evenings he computes, the Moon is placed by the full construction", () => {
    const m = moonView(RAMBAM_DEFAULT_N, false);
    expect(m.ok).toBe(false);
    expect(m.table).toBeNull();
    expect(m.inclined).toBeNull();
    expect(m.moonLon).toBeCloseTo(m.full.longitude, 12);
  });

  it("enlarged: the small circle twice its size and the tilt three times (SPEC-RAMBAM-MODEL 8)", () => {
    expect(ENLARGE_MOON).toEqual({ sun: 1, moon: 2, tilt: 3 });
    const m = moonView(MOON_EXAMPLE_N, true);
    expect(m.table!.epicycleRadius).toBeCloseTo(2 * CONSTANTS.moonEpicycleRadius, 12);
    expect(m.inclined!.tilt).toBeCloseTo(3 * CONSTANTS.tiltDeg, 12);
    expect(m.table!.closureArcsec).toBeNull();
    // His figures stay his.
    expect(m.moonLon).toBeCloseTo(m.v.trueMoon! / DEG, 12);
    expect(m.moonLat).toBeCloseTo(-(3 + 53 / 60), 12);
  });

  it("dragging the Moon round the Earth chooses the evening whose mean Moon is nearest", () => {
    const n = MOON_EXAMPLE_N;
    const at = visibilityForN(n).meanMoon / DEG;
    expect(nForMeanMoon(at, n)).toBe(n);
    expect(nForMeanMoon(at + 13.2, n)).toBe(n + 1);
    expect(nForMeanMoon(at - 13.2, n)).toBe(n - 1);
    expect(nForMeanMoon(at + 90, n)).toBe(n + 7);
    expect(nForMeanMoon(at, 0)).toBeGreaterThanOrEqual(0);
  });
});

describe("Unit E's tags (SPEC-RAMBAM-MODEL 9; ARCHITECTURE 6.6)", () => {
  const tagOf = (items: ReturnType<typeof moonItems>) => sectionTag(items);
  it("the Rambam's figures stand beside a Model drawing at true proportions", () => {
    const t = tagOf(moonItems(DEFAULT_MOON_LAYERS, { ok: true, enlarged: false }, true, false));
    expect(t.rambam).toBe(true);
    expect(t.drawn).toBe("model");
    expect(t.list.map((i) => i.why)).toContain("moonCircles");
    expect(t.list.map((i) => i.why)).toContain("inclined");
    expect(t.list.map((i) => i.why)).not.toContain("moonFull");
  });

  it("the full construction, when shown, is listed as a Model", () => {
    const t = tagOf(moonItems({ ...DEFAULT_MOON_LAYERS, full: true }, { ok: true, enlarged: false }, true, false));
    expect(t.list).toContainEqual({ tag: "model", why: "moonFull" });
  });

  it("outside his window the Moon's place is a Model; enlarged, or with the 3D shells, the weakest is Illustration", () => {
    expect(moonItems(DEFAULT_MOON_LAYERS, { ok: false, enlarged: false }, true, false)).toContainEqual({ tag: "model", why: "moonOutside" });
    expect(tagOf(moonItems(DEFAULT_MOON_LAYERS, { ok: true, enlarged: true }, true, false)).drawn).toBe("illustration");
    const three = tagOf(moonItems(DEFAULT_MOON_LAYERS, { ok: true, enlarged: false }, true, true));
    expect(three.drawn).toBe("illustration");
    expect(three.list).toContainEqual({ tag: "illustration", why: "shells" });
    expect(three.list).toContainEqual({ tag: "model", why: "circles3d" });
  });

  it("every tag reason has its words in both languages", () => {
    for (const ok of [true, false])
      for (const enlarged of [true, false])
        for (const item of moonItems({ ...DEFAULT_MOON_LAYERS, full: true }, { ok, enlarged }, true, true)) {
          has(`rambam.why.${item.why}`);
          has(`rambam.tag.${item.tag}`);
        }
  });
});

describe("Unit E's cards and strings", () => {
  it("every beat, layer, label and card has its words in both languages", () => {
    for (const b of UNIT_E) {
      has(`rambam.e.${b.id}.title`);
      has(`rambam.e.${b.id}.say`);
      for (const c of b.predict?.choices ?? []) has(`rambam.predictMoon.choice.${c}`);
    }
    has("rambam.predictMoon.question");
    has("rambam.predictMoon.reveal");
    for (const k of Object.keys(DEFAULT_MOON_LAYERS)) has(`rambam.layers.${k}`);
    for (const id of MOON_CARD_IDS) {
      has(`rambam.card.${id}.name`);
      has(`rambam.card.${id}.text`);
      has(`rambam.card.${id}.who`);
      if (MOON_CARDS[id].sizes) has(`rambam.card.${id}.sizes`);
    }
  });

  it("chips name the Almagest for the full construction and no author of the last hundred years, nor al-Battani", () => {
    expect(enMap.get("rambam.card.fullDeferent.who")).toMatch(/Almagest/);
    expect(heMap.get("rambam.card.fullDeferent.who")).toMatch(/אלמגסט/);
    expect(enMap.get("rambam.card.fullDeferent.who")).toMatch(/[Nn]ot in the Rambam's text/);
    for (const s of [...enMap.values(), ...heMap.values()]) expect(s).not.toMatch(/Battani|בתאני|Neugebauer|Touger|Kapach|Kafih|Langermann/);
  });

  it("every card's reference can be written in Hebrew letters", () => {
    for (const id of MOON_CARD_IDS) {
      const he = formatRef(MOON_CARDS[id].ref, "he");
      expect(he, id).toMatch(/^[א-ת״׳"', ;–]+$/);
    }
    expect(formatRef("14:1; 15:4", "he")).toBe(`${formatRef("14:1", "he")}; ${formatRef("15:4", "he")}`);
  });

  it("the cards' tags: his figures are his, the circles a Model, the enlarged circles an Illustration", () => {
    expect(moonCardTag("trueMoon", false)).toBe("rambam");
    expect(moonCardTag("epicycle", false)).toBe("model");
    expect(moonCardTag("epicycle", true)).toBe("illustration");
    expect(moonCardTag("fullDeferent", false)).toBe("model");
    expect(moonCardTag("latitude", false)).toBe("rambam");
    expect(moonCardTag("inclined", true)).toBe("illustration");
  });

  it("the cards' fixed claims hold: 5;15 at 58;36, tilt 5°, twice and three times", () => {
    expect(CONSTANTS.moonEpicycleRadius).toBe(5.25);
    expect(CONSTANTS.moonTableDistance).toBeCloseTo(58.6, 12);
    expect(enMap.get("rambam.card.epicycle.sizes")).toContain("5;15");
    expect(enMap.get("rambam.card.carrier.sizes")).toContain("58;36");
    expect(CONSTANTS.tiltDeg).toBe(5);
    expect(enMap.get("rambam.card.inclined.sizes")).toContain("5°");
    expect(en.rambam.scale.enlargedNoteMoon).toContain("twice");
    expect(en.rambam.scale.enlargedNoteMoon).toContain("three times");
  });
});

describe("Unit E's halachot (content/sources)", () => {
  const shown = UNIT_E.flatMap((b) => b.halachot);
  it("covers chapters 14 to 16 in order, every halacha once", () => {
    const want = [...HALACHOT.values()].filter((h) => h.chapter >= 14 && h.chapter <= 16).map((h) => h.id);
    expect(shown).toEqual(want);
    expect(shown).toHaveLength(34);
  });

  it("each is the Rambam's Hebrew, not yet proofread, with a fresh English rendering", () => {
    for (const id of shown) {
      expect(halacha(id).text).toMatch(/[א-ת]/);
      expect(halacha(id).proofread).toBe(false);
      expect(rendering(id), id).toMatch(/\w/);
    }
    expect(Object.keys(moonRenderings).filter((k) => !k.startsWith("_")).sort()).toEqual([...shown].sort());
  });

  it("the renderings keep the Rambam's figures of the worked examples", () => {
    expect(rendering("kh.14.1")).toContain("13 degrees, 10 minutes and 35 seconds");
    expect(rendering("kh.15.8")).toContain("35 degrees, 56 minutes and 12 seconds");
    expect(rendering("kh.15.9")).toContain("18 degrees and 36 minutes");
    expect(rendering("kh.16.5")).toContain("177 degrees, 30 minutes and 23 seconds");
    expect(rendering("kh.16.19")).toContain("3 degrees and 53 minutes");
  });

  it("follow the owner's writing rule", () => {
    for (const [k, s] of Object.entries(moonRenderings as Record<string, string>)) {
      if (k.startsWith("_")) continue;
      expect(s, k).not.toContain("!");
      expect(s, k).not.toMatch(/well done|great job|excellent|good job/i);
    }
  });
});
