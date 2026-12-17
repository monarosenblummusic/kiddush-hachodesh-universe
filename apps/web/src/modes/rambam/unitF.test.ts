/**
 * Unit F, will the Moon be seen (RAMBAM-SECTION-PLAN 6, phase R4): every figure a beat states is a check that CI
 * runs, every number in a beat's words is one of those checked values, the figures it quotes are in the Rambam's
 * Hebrew, the halachot of chapter 17 are shown in order with a fresh English rendering, the two printed readings
 * that SPEC-RAMBAM section 7 corrects are shown beside the corrected ones, and the limits chart is drawn from the
 * same rule the calendar applies (SPEC-RAMBAM 8.7, vectors B1 and B10).
 */
import { describe, expect, it } from "vitest";
import { DEG, LATITUDE_PARALLAX, LIMITS, LONGITUDE_PARALLAX, visibility, visibilityForN } from "@khu/calendar";
import { AssertionSchema } from "@khu/lessons";
import { runCheck } from "../learn/checks.ts";
import { VIS_CARD_IDS, VIS_CARDS, visCardTag } from "./cards.ts";
import { PRINTED_17, RAMBAM_SECTION_CHECKS, northHalf, visibilityExample } from "./checks.ts";
import {
  ARC_RULE,
  CHART,
  DEFAULT_VIS_LAYERS,
  limitsRegions,
  nForLong1,
  quickRuleOf,
  sectionTag,
  verdictAt,
  visItems,
  visView,
} from "./logic.ts";
import { ACTIVE_UNITS, defaultNFor } from "./nav.ts";
import { formatRef } from "./i18n.ts";
import { HALACHOT, halacha, rendering } from "./sources.ts";
import { UNITS, UNIT_F, VIS_EXAMPLE_N, VIS_LIMITS_N } from "./units.ts";
import { showValue } from "./values.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";
import visRenderings from "./locales/renderings.vis.en.json";

const placeholders = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!);
const flat = (o: object, p = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const enMap = new Map(flat(en));
const heMap = new Map(flat(he));
const has = (k: string) => expect(enMap.has(k) && heMap.has(k), k).toBe(true);
const beat = (id: string) => UNIT_F.find((b) => b.id === id)!;
const toMin = (deg: number) => Math.round(deg * 60);

describe("Unit F is built and opens on the Rambam's example", () => {
  it("is active, has eight beats, one of which asks for a guess first", () => {
    expect(ACTIVE_UNITS).toContain("f");
    expect(UNITS.find((u) => u.id === "f")!.beats).toBe(UNIT_F);
    expect(UNIT_F.map((b) => b.id)).toEqual(["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8"]);
    expect(UNIT_F.filter((b) => b.predict)).toHaveLength(1);
    const p = beat("f6").predict!;
    expect(p.choices).toContain(p.answer);
    // The guess is asked before the answer is shown: the reader guesses for the example evening, which is seen.
    expect(p.answer).toBe("seen");
    expect(visibilityForN(VIS_EXAMPLE_N).verdict).toBe("VISIBLE");
  });

  it("opens on 2 Iyar 4938, day 29, the evening of 17:13–14 and 17:22", () => {
    expect(VIS_EXAMPLE_N).toBe(29);
    expect(UNITS.find((u) => u.id === "f")!.example).toBe(29);
    expect(visibility(4938, 2, 2).N).toBe(29);
    expect(defaultNFor("f")).toBe(29);
  });

  it("the second evening it names is 1 Adar 5781, decided by the limits and not seen (B10)", () => {
    expect(VIS_LIMITS_N).toBe(307855);
    const v = visibilityForN(VIS_LIMITS_N);
    expect(v.stage).toBe("LIMITS");
    expect(v.verdict).toBe("NOT_VISIBLE");
  });
});

describe("Unit F's checks (CLAUDE.md: every factual claim has a check CI runs)", () => {
  it("every value and check of every beat is a valid assertion and passes", () => {
    let count = 0;
    for (const b of UNIT_F) {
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
    for (const k of [
      "calendar.visibilityExample",
      "calendar.longitudeParallax",
      "calendar.latitudeParallax",
      "calendar.printedParallax",
      "calendar.circuitFraction",
      "calendar.fourthFraction",
      "calendar.quickRule",
      "calendar.arcRule",
      "calendar.limit",
    ]) {
      expect(RAMBAM_SECTION_CHECKS[k], k).toBeTypeOf("function");
    }
  });

  it("a check given a reading that does not exist fails, and says so", () => {
    expect(runCheck({ fn: "calendar.printedParallax", args: ["shorLongitude"], equals: "0°43′" }).ok).toBe(false);
    expect(runCheck({ fn: "calendar.limit", args: [5], equals: 9, path: "arcAbove" }).ok).toBe(false);
  });

  it("each figure a beat quotes from the Rambam is in the halacha's Hebrew", () => {
    const quotes = UNIT_F.flatMap((b) => (b.quotes ?? []).map(([id, phrase]) => ({ b: b.id, id, phrase })));
    expect(quotes.length).toBeGreaterThanOrEqual(20);
    for (const q of quotes) {
      expect(beat(q.b).halachot, `${q.b} quotes ${q.id}, which it shows`).toContain(q.id);
      expect(halacha(q.id).text, `${q.b} ${q.id}`).toContain(q.phrase);
    }
  });

  it("every number in a beat's words is a placeholder filled by a checked value, in both languages", () => {
    for (const b of UNIT_F) {
      const reveal = (loc: typeof en) => (b.predict ? placeholders(loc.rambam.predictVis.question + loc.rambam.predictVis.reveal) : []);
      for (const loc of [en, he] as (typeof en)[]) {
        const d = loc.rambam.f[b.id as keyof typeof loc.rambam.f];
        for (const p of placeholders(d.say).concat(reveal(loc))) expect(b.values[p], `${b.id} {{${p}}}`).toBeDefined();
      }
      const usedEn = placeholders(en.rambam.f[b.id as keyof typeof en.rambam.f].say).concat(reveal(en));
      for (const k of Object.keys(b.values)) expect(usedEn, `${b.id} value ${k} is never shown`).toContain(k);
    }
  });

  it("formats a value as the beat shows it", () => {
    expect(showValue(beat("f2").values.sartan!)).toBe("0°52′");
    expect(showValue(beat("f2").values.sartanPrinted!)).toBe("0°43′");
    expect(showValue(beat("f2").values.deliLat!)).toBe("0°27′");
    expect(showValue(beat("f2").values.deliPrinted!)).toBe("0°24′");
    expect(showValue(beat("f3").values.fraction!)).toBe("1/4");
    expect(showValue(beat("f4").values.betulah!)).toBe("−1/3");
    expect(showValue(beat("f5").values.arc!)).toBe("11°11′");
  });
});

describe("the worked example of 2 Iyar 4938 (SPEC-RAMBAM 8.7, B1; 17:13–14, 17:22)", () => {
  it("shows the calendar's figures, which are the Rambam's", () => {
    expect(visibilityExample(VIS_EXAMPLE_N)).toEqual({
      status: "OK",
      trueSun: "37°09′",
      trueMoon: "48°36′",
      long1: "11°27′",
      lat1: "3°53′",
      latDir: "south",
      moonSign: 1,
      moonWithin: "18°36′",
      half: "north",
      longParallax: "1°00′",
      latParallax: "0°10′",
      long2: "10°27′",
      lat2: "4°03′",
      lat2Dir: "south",
      circuitFraction: "1/4",
      circuit: "1°01′",
      long3: "11°28′",
      fourthFraction: "+1/5",
      adj4: "2°18′",
      long4: "13°46′",
      geo: "2°35′",
      arc: "11°11′",
      stage: "LIMITS",
      verdict: "VISIBLE",
    });
  });

  it("the second evening: arc 10°03′ and first longitude 10°41′, not seen (B10)", () => {
    expect(visibilityExample(VIS_LIMITS_N)).toMatchObject({ arc: "10°03′", long1: "10°41′", stage: "LIMITS", verdict: "NOT_VISIBLE" });
  });

  it("an evening the Rambam does not carry through chapter 17 gives no figures", () => {
    const far = visibilityExample(100);
    expect(far.status).not.toBe("OK");
    expect(far).not.toHaveProperty("arc");
    expect(far).not.toHaveProperty("long1");
  });
});

describe("the two printed readings of chapter 17 (SPEC-RAMBAM section 7)", () => {
  it("the printed Hebrew has 43 minutes for Sartan's longitude and 24 for Deli's latitude", () => {
    expect(PRINTED_17).toEqual({ sartanLongitude: 43, deliLatitude: 24 });
    expect(halacha("kh.17.5").text).toContain('במזל סרטן תגרע מן האורך מ"ג חלקים');
    expect(halacha("kh.17.8").text).toContain('במזל דלי כ"ד חלקים');
  });

  it("the calendar uses the corrected readings, 52 and 27, and the beat shows both", () => {
    expect(LONGITUDE_PARALLAX[3]).toBe(52);
    expect(LATITUDE_PARALLAX[10]).toBe(27);
    const f2 = beat("f2");
    for (const k of ["sartan", "sartanPrinted", "deliLat", "deliPrinted"]) expect(f2.values[k], k).toBeDefined();
    expect(en.rambam.f.f2.say).toContain("{{sartanPrinted}}");
    expect(en.rambam.f.f2.say).toContain("{{deliPrinted}}");
    expect(he.rambam.f.f2.say).toContain("{{sartanPrinted}}");
    expect(he.rambam.f.f2.say).toContain("{{deliPrinted}}");
  });

  it("the renderings mark both variants and the wording of 17:15", () => {
    expect(rendering("kh.17.5")).toMatch(/43/);
    expect(rendering("kh.17.5")).toMatch(/52/);
    expect(rendering("kh.17.8")).toMatch(/24/);
    expect(rendering("kh.17.8")).toMatch(/27/);
    expect(rendering("kh.17.15")).toContain("cannot be seen");
    expect(halacha("kh.17.15").text).toContain("אפשר שיראה");
  });
});

describe("the sighting's logic (logic.ts)", () => {
  it("the quick rules: 9° and 15° from Capricorn to Gemini, 10° and 24° from Cancer to Sagittarius", () => {
    expect(quickRuleOf(true)).toEqual({ lo: 9, hi: 15 });
    expect(quickRuleOf(false)).toEqual({ lo: 10, hi: 24 });
    expect([9, 10, 11, 0, 1, 2].every(northHalf)).toBe(true);
    expect([3, 4, 5, 6, 7, 8].some(northHalf)).toBe(false);
    expect(ARC_RULE).toEqual({ never: 9, always: 14 });
  });

  it("the verdict drawn on the chart is the calendar's, over every evening of a long sweep", () => {
    let ok = 0;
    const stages = new Set<string>();
    for (let n = 0; n < 400_000; n++) {
      const v = visibilityForN(n);
      if (v.status !== "OK") continue;
      const got = verdictAt(toMin(v.long1! / DEG), toMin(v.arc! / DEG), northHalf(v.moonSign!));
      expect(got, `N ${n}`).toEqual({ stage: v.stage, verdict: v.verdict });
      stages.add(`${got.stage}:${got.verdict}`);
      ok++;
    }
    expect(ok).toBeGreaterThan(2500);
    expect(stages).toEqual(new Set(["QUICK_RULE:VISIBLE", "QUICK_RULE:NOT_VISIBLE", "ARC:VISIBLE", "ARC:NOT_VISIBLE", "LIMITS:VISIBLE", "LIMITS:NOT_VISIBLE"]));
  });

  it("the shaded region of the chart is exactly where the rule says seen", () => {
    for (const north of [true, false]) {
      const rects = limitsRegions(north);
      for (let x = 0.25; x < CHART.xMax; x += 0.5)
        for (let y = 0.25; y < CHART.yMax; y += 0.5) {
          const inside = rects.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1);
          expect(inside, `${north} ${x} ${y}`).toBe(verdictAt(toMin(x), toMin(y), north).verdict === "VISIBLE");
        }
    }
  });

  it("the five limits of 17:17–21 are the calendar's table", () => {
    expect(LIMITS.map((l) => [l.arcAbove, l.long1AtLeast])).toEqual([
      [9, 13],
      [10, 12],
      [11, 11],
      [12, 10],
      [13, 9],
    ]);
  });

  it("the view at the example: computed, the Moon in Shor, so the north half", () => {
    const m = visView(VIS_EXAMPLE_N);
    expect(m.ok).toBe(true);
    expect(m.north).toBe(true);
    expect(m.v.moonSign).toBe(1);
    const far = visView(100);
    expect(far.ok).toBe(false);
    expect(far.north).toBeNull();
  });

  it("dragging the Moon along the road chooses the computed evening whose first longitude is nearest", () => {
    const n = VIS_EXAMPLE_N;
    const at = visibilityForN(n).long1! / DEG;
    expect(nForLong1(at, n)).toBe(n);
    expect(nForLong1(at + 12.5, n)).toBe(n + 1);
    expect(nForLong1(at - 11, n)).toBe(n - 1);
    for (const d of [-20, 0, 5, 40, 90]) expect(visibilityForN(nForLong1(d, n)).status).toBe("OK");
    expect(nForLong1(5, 0)).toBeGreaterThanOrEqual(0);
  });
});

describe("Unit F's tags (SPEC-RAMBAM-MODEL 9; ARCHITECTURE 6.6)", () => {
  it("his figures and his limits are the Rambam's; the horizon sketch makes the drawing an Illustration", () => {
    const t = sectionTag(visItems(DEFAULT_VIS_LAYERS, { ok: true }));
    expect(t.rambam).toBe(true);
    expect(t.drawn).toBe("illustration");
    expect(t.list).toContainEqual({ tag: "rambam", why: "visFigures" });
    expect(t.list).toContainEqual({ tag: "rambam", why: "limitsChart" });
    expect(t.list).toContainEqual({ tag: "illustration", why: "horizonSketch" });
  });

  it("with the region layer off the chart's region leaves the list; outside his evenings it says so", () => {
    expect(visItems({ ...DEFAULT_VIS_LAYERS, region: false }, { ok: true }).map((i) => i.why)).not.toContain("limitsChart");
    expect(visItems(DEFAULT_VIS_LAYERS, { ok: false })).toContainEqual({ tag: "rambam", why: "visOutside" });
  });

  it("every tag reason has its words in both languages", () => {
    for (const ok of [true, false])
      for (const item of visItems(DEFAULT_VIS_LAYERS, { ok })) {
        has(`rambam.why.${item.why}`);
        has(`rambam.tag.${item.tag}`);
      }
  });
});

describe("Unit F's cards and strings", () => {
  it("every beat, layer, label, line and card has its words in both languages", () => {
    for (const b of UNIT_F) {
      has(`rambam.f.${b.id}.title`);
      has(`rambam.f.${b.id}.say`);
      for (const c of b.predict?.choices ?? []) has(`rambam.predictVis.choice.${c}`);
    }
    has("rambam.predictVis.question");
    has("rambam.predictVis.reveal");
    for (const k of Object.keys(DEFAULT_VIS_LAYERS)) has(`rambam.layers.${k}`);
    for (const k of ["horizon", "visSun", "moonTrue", "moonSeen", "long1", "long2", "long3", "long4", "arc", "lat1", "lat2", "chartX", "chartY", "seen", "notSeen", "tonight", "road"])
      has(`rambam.label.${k}`);
    for (const k of ["long1", "parallax", "circuit", "long4", "arc", "verdict", "notComputedVis"]) has(`rambam.line.${k}`);
    for (const k of ["title", "horizonTitle", "outside", "beyond", "verdict.VISIBLE", "verdict.NOT_VISIBLE", "stage.QUICK_RULE", "stage.ARC", "stage.LIMITS", "half.north", "half.south"])
      has(`rambam.vis.${k}`);
    has("rambam.player.dragHintVis");
    has("rambam.clock.exampleVis");
    for (const id of VIS_CARD_IDS) {
      has(`rambam.card.${id}.name`);
      has(`rambam.card.${id}.text`);
      has(`rambam.card.${id}.who`);
      if (VIS_CARDS[id].sizes) has(`rambam.card.${id}.sizes`);
    }
  });

  it("the unit's end no longer promises the sighting for a later phase", () => {
    expect(en.rambam.player.done).not.toMatch(/later phase/);
    expect(he.rambam.player.done).not.toMatch(/מאוחר/);
  });

  it("names no author of the last hundred years, nor al-Battani", () => {
    for (const s of [...enMap.values(), ...heMap.values()]) expect(s).not.toMatch(/Battani|בתאני|Neugebauer|Touger|Kapach|Kafih|Langermann/);
  });

  it("every card's reference can be written in Hebrew letters, and names halachot of chapter 17", () => {
    for (const id of VIS_CARD_IDS) {
      expect(formatRef(VIS_CARDS[id].ref, "he"), id).toMatch(/^[א-ת״׳"', ;–]+$/);
      for (const h of VIS_CARDS[id].halachot) expect(h, id).toMatch(/^kh\.17\.\d+$/);
    }
  });

  it("the cards' tags: his figures are his, the horizon a sketch", () => {
    expect(visCardTag("horizon")).toBe("illustration");
    for (const id of VIS_CARD_IDS.filter((i) => i !== "horizon")) expect(visCardTag(id), id).toBe("rambam");
  });

  it("the figures written in the cards' words are the calendar's (17:3–4, 17:14, 17:15–21)", () => {
    // Whole degrees 1–29 as the Hebrew writes them: ט׳, י״ד, ט״ו, כ״ד.
    const gem = (d: number) => {
      const t = ["", "י", "כ"][Math.floor(d / 10)]!;
      const u = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"][d % 10]!;
      const w = d === 15 ? "טו" : d === 16 ? "טז" : t + u;
      return w.length === 1 ? `${w}׳` : `${w.slice(0, -1)}״${w.slice(-1)}`;
    };
    const quick = [quickRuleOf(true).lo, quickRuleOf(true).hi, quickRuleOf(false).lo, quickRuleOf(false).hi];
    const limits = [ARC_RULE.never, ARC_RULE.always, ...LIMITS.map((x) => x.long1AtLeast)];
    const q = enMap.get("rambam.card.quickRules.text")!;
    const qh = heMap.get("rambam.card.quickRules.text")!;
    for (const d of quick) {
      expect(q, `quickRules ${d}`).toMatch(new RegExp(`(^|\\D)${d}°`));
      expect(qh, `quickRules ${gem(d)}`).toContain(gem(d));
    }
    const l = enMap.get("rambam.card.limits.text")!;
    const lh = heMap.get("rambam.card.limits.text")!;
    for (const d of limits) {
      expect(l, `limits ${d}`).toMatch(new RegExp(`(^|\\D)${d}°`));
      expect(lh, `limits ${gem(d)}`).toContain(gem(d));
    }
    expect(visibilityExample(VIS_EXAMPLE_N).arc).toBe("11°11′");
    expect(enMap.get("rambam.card.arc.text")).toContain("11°11′");
    expect(heMap.get("rambam.card.arc.text")).toContain("י״א מעלות וי״א חלקים");
  });

  it("the cards' values at the example are the calendar's", () => {
    const m = visView(VIS_EXAMPLE_N);
    expect(VIS_CARDS.long1.value!(m)).toBe("11°27′");
    expect(VIS_CARDS.lat1.value!(m)).toBe("3°53′");
    expect(VIS_CARDS.parallax.value!(m)).toBe("1°00′ → 10°27′");
    expect(VIS_CARDS.circuit.value!(m)).toBe("1/4 → 1°01′");
    expect(VIS_CARDS.long4.value!(m)).toBe("+1/5 → 13°46′");
    expect(VIS_CARDS.geo.value!(m)).toBe("2°35′");
    expect(VIS_CARDS.arc.value!(m)).toBe("11°11′");
    expect(VIS_CARDS.verdict.value!(m)).toBe("VISIBLE");
    const far = visView(100);
    expect(VIS_CARDS.arc.value!(far)).toBeNull();
  });
});

describe("Unit F's halachot (content/sources)", () => {
  const shown = UNIT_F.flatMap((b) => b.halachot);
  it("covers chapter 17 in order, every halacha once", () => {
    const want = [...HALACHOT.values()].filter((h) => h.chapter === 17).map((h) => h.id);
    expect(shown).toEqual(want);
    expect(shown).toHaveLength(24);
  });

  it("each is the Rambam's Hebrew with a fresh English rendering", () => {
    for (const id of shown) {
      expect(halacha(id).text).toMatch(/[א-ת]/);
      expect(rendering(id), id).toMatch(/\w/);
    }
    expect(Object.keys(visRenderings).filter((k) => !k.startsWith("_")).sort()).toEqual([...shown].sort());
  });

  it("the renderings keep the Rambam's figures of the worked example", () => {
    expect(rendering("kh.17.13")).toContain("11 degrees and 27 minutes");
    expect(rendering("kh.17.14")).toContain("11 degrees and 11 minutes");
    expect(rendering("kh.17.22")).toContain("11 degrees and 11 minutes");
  });

  it("follow the owner's writing rule", () => {
    for (const [k, s] of Object.entries(visRenderings as Record<string, string>)) {
      if (k.startsWith("_")) continue;
      expect(s, k).not.toContain("!");
      expect(s, k).not.toMatch(/well done|great job|excellent|good job/i);
    }
    for (const b of UNIT_F) for (const loc of [en, he] as (typeof en)[]) expect(loc.rambam.f[b.id as keyof typeof loc.rambam.f].say, b.id).not.toContain("!");
  });
});
