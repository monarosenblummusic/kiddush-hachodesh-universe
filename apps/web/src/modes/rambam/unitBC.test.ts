/**
 * Units B and C, the fixed calendar and the tekufot (RAMBAM-SECTION-PLAN 5.4 and 6, phase R5): every figure a beat
 * states is a check that CI runs, every number in a beat's words is one of those checked values, the figures it
 * quotes are in the Rambam's Hebrew, chapters 6–10 are shown in order with a fresh English rendering, and the
 * drawings place each molad and each tekufah where packages/calendar puts it.
 *
 * The gate of R5 (plan 8): every I, A, M, S and R vector that plan section 6 names is a check of a beat, and the
 * check's expected value is the one in SPEC-RAMBAM section 8 and docs/reference/rambam-vectors.json (both frozen).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DAY, HOUR, MONTH, SHMUEL_YEAR, isLeap, molad, roshHashanah, tekufaAda, tekufaShmuel, yearLength } from "@khu/calendar";
import { AssertionSchema, type Assertion } from "@khu/lessons";
import { runCheck } from "../learn/checks.ts";
import { CAL_CARD_IDS, CAL_CARDS, calCardTag } from "./cards.ts";
import { RAMBAM_SECTION_CHECKS } from "./checks.ts";
import {
  CAL_MAX_YEAR,
  CYCLE_LEAPS,
  DEFAULT_CAL_LAYERS,
  DEFAULT_TEK_LAYERS,
  TRUE_TEKUFAH_YEARS,
  calItems,
  calView,
  cycleOf,
  dhpOf,
  dhpSign,
  pointSign,
  stepMonth,
  tekufahView,
  weekPoint,
} from "./calLogic.ts";
import { sectionTag } from "./logic.ts";
import { ACTIVE_UNITS } from "./nav.ts";
import { HALACHOT, halacha, rendering } from "./sources.ts";
import { CAL_EXAMPLE_YEAR, TEKUFAH_EXAMPLE_YEAR, UNITS, UNIT_B, UNIT_C, type Beat } from "./units.ts";
import { showValue } from "./values.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";
import calRenderings from "./locales/renderings.cal.en.json";

const vectors = JSON.parse(readFileSync(new URL("../../../../../docs/reference/rambam-vectors.json", import.meta.url), "utf8")) as {
  calendar: { id: string; year: number; moladT: number; moladWeekday: number; moladHours: number; moladParts: number; rules: string[]; rhEday: number; rhWeekday: number; yearLength: number; leap: boolean }[];
  tekufot: { id: string; t?: number; tRegaim?: number; eday?: number; weekday: number; hours: number; parts: number; regaim?: number }[];
};

const placeholders = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!);
const flat = (o: object, p = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const enMap = new Map(flat(en));
const heMap = new Map(flat(he));
const has = (k: string) => expect(enMap.has(k) && heMap.has(k), k).toBe(true);
const BEATS: Beat[] = [...UNIT_B, ...UNIT_C];
const beat = (id: string) => BEATS.find((b) => b.id === id)!;
const assertions = (b: Beat): Assertion[] => [...Object.values(b.values).map((v) => v.a), ...b.checks];
const ofVector = (id: string) => BEATS.flatMap(assertions).filter((a) => a.fn === "calendar.fixedVector" && a.args[0] === id);

/** The I vectors of SPEC-RAMBAM 8.1, as days-hours-parts (and regaim), the spec's own figures. */
const I_VECTORS: Record<string, string> = {
  I1: "1-12-793",
  I2: "354-8-876",
  I3: "383-21-589",
  I4: "2-16-595",
  I5: "10-21-204",
  I6: "0-1-485",
  I7: "0-0-0",
  I8: "10-21-121-48",
  I9: "3-5-900",
};
/** The vectors plan section 6 names for Units B and C. */
const NAMED = ["I1", "I2", "I3", "I4", "I5", "I6", "I7", "I8", "I9", "A1", "A2", "A3", "A4", "A5", "A7", "A9", "A11", "M1", "M2", "M3", "M4", "M5", "S1", "S2", "S3", "S4", "S5", "S6", "R1", "R2"];

describe("Units B and C are built", () => {
  it("are active, B with eight beats and C with six, one guess each", () => {
    expect(ACTIVE_UNITS).toContain("b");
    expect(ACTIVE_UNITS).toContain("c");
    expect(UNITS.find((u) => u.id === "b")!.beats).toBe(UNIT_B);
    expect(UNITS.find((u) => u.id === "c")!.beats).toBe(UNIT_C);
    expect(UNIT_B.map((b) => b.id)).toEqual(["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"]);
    expect(UNIT_C.map((b) => b.id)).toEqual(["c1", "c2", "c3", "c4", "c5", "c6"]);
    expect(UNIT_B.filter((b) => b.predict)).toHaveLength(1);
    expect(UNIT_C.filter((b) => b.predict)).toHaveLength(1);
    for (const b of BEATS) if (b.predict) expect(b.predict.choices).toContain(b.predict.answer);
  });

  it("Unit B opens on the first year, whose molad is BaHaRaD; Unit C on 4930, the year of his example (9:5)", () => {
    expect(CAL_EXAMPLE_YEAR).toBe(1);
    expect(TEKUFAH_EXAMPLE_YEAR).toBe(4930);
    expect(pointSign(weekPoint(molad(1, 0)))).toBe("2-5-204");
  });

  it("covers chapters 6–10 in order, every halacha once", () => {
    const ids = BEATS.flatMap((b) => b.halachot);
    const want = [...HALACHOT.values()].filter((h) => h.chapter >= 6 && h.chapter <= 10).map((h) => h.id);
    expect(ids).toEqual(want);
    expect(want).toHaveLength(48);
  });
});

describe("the gate of R5: every vector plan section 6 names is a check (SPEC-RAMBAM 8)", () => {
  it("each named vector is held by a check of some beat", () => {
    for (const id of NAMED) expect(ofVector(id).length, id).toBeGreaterThan(0);
  });

  it("the I vectors' expected figures are the spec's", () => {
    for (const [id, want] of Object.entries(I_VECTORS)) {
      for (const a of ofVector(id)) expect(a.equals, id).toBe(want);
      expect(RAMBAM_SECTION_CHECKS["calendar.fixedVector"]!(id)).toMatchObject({ sign: want });
    }
  });

  it("the A and M vectors' expected figures are rambam-vectors.json's", () => {
    for (const v of vectors.calendar) {
      const want: Record<string, unknown> = {
        molad: `${v.moladWeekday}-${v.moladHours}-${v.moladParts}`,
        t: v.moladT,
        ...(v.id.startsWith("A") ? { rules: v.rules.join(","), rhEday: v.rhEday, rhWeekday: v.rhWeekday, length: v.yearLength, leap: v.leap } : {}),
      };
      expect(RAMBAM_SECTION_CHECKS["calendar.fixedVector"]!(v.id), v.id).toMatchObject(want);
      for (const a of ofVector(v.id)) expect(a.equals, `${v.id} ${a.path}`).toEqual(want[a.path!]);
    }
  });

  it("the S and R vectors' expected figures are rambam-vectors.json's", () => {
    for (const v of vectors.tekufot.filter((x) => x.id.startsWith("S") || x.id.startsWith("R"))) {
      const sign = `${v.weekday}-${v.hours}-${v.parts}`;
      // Rav Ada's moments are counted in regaim (10:1), as the vectors' tRegaim.
      const t = v.t ?? v.tRegaim;
      const got = RAMBAM_SECTION_CHECKS["calendar.fixedVector"]!(v.id) as { sign: string; t: number; r?: number; eday: number };
      expect(got.sign, v.id).toBe(sign);
      expect(got.t, v.id).toBe(t);
      expect(got.eday, v.id).toBe(v.eday);
      if (v.regaim !== undefined) expect(got.r, v.id).toBe(v.regaim);
      for (const a of ofVector(v.id)) expect(a.equals, `${v.id} ${a.path}`).toEqual({ sign, t, r: v.regaim, weekday: v.weekday }[a.path as "sign" | "t" | "r" | "weekday"]);
    }
  });

  it("every check of every vector passes, and a vector that does not exist fails", () => {
    for (const id of NAMED) for (const a of ofVector(id)) expect(runCheck(a).ok, `${id}: ${runCheck(a).message}`).toBe(true);
    expect(runCheck({ fn: "calendar.fixedVector", args: ["A99"], equals: 0, path: "t" }).ok).toBe(false);
  });
});

describe("Units B and C's checks (CLAUDE.md: every factual claim has a check CI runs)", () => {
  it("every value and check of every beat is a valid assertion and passes", () => {
    let count = 0;
    for (const b of BEATS) {
      for (const a of assertions(b)) {
        expect(AssertionSchema.safeParse(a).success, `${b.id} ${a.fn}`).toBe(true);
        const r = runCheck(a);
        expect(r.ok, `${b.id}: ${r.message}`).toBe(true);
        count++;
      }
    }
    expect(count).toBeGreaterThan(90);
  });

  it("the new checks are under the calendar's name, and none takes the name of an older check", () => {
    for (const k of [
      "calendar.fixedVector",
      "calendar.duration",
      "calendar.moladAddMonth",
      "calendar.moladOfYear",
      "calendar.cycleLeaps",
      "calendar.cycleMonthsCount",
      "calendar.rhYear",
      "calendar.rhWeekdays",
      "calendar.typesByWeekday",
      "calendar.gapsByLength",
      "calendar.fixedMonths",
      "calendar.tekufahAt",
      "calendar.tekufahHours",
      "calendar.tekufahGap",
      "calendar.tekufahRepeat",
      "calendar.tekufahWeekdayRule",
      "calendar.tekufahDayRule",
      "calendar.firstTekufahBefore",
      "calendar.adaFirstYearGap",
    ]) {
      expect(RAMBAM_SECTION_CHECKS[k], k).toBeTypeOf("function");
    }
  });

  it("each figure a beat quotes from the Rambam is in the halacha's Hebrew", () => {
    const quotes = BEATS.flatMap((b) => (b.quotes ?? []).map(([id, phrase]) => ({ b: b.id, id, phrase })));
    expect(quotes.length).toBeGreaterThanOrEqual(20);
    for (const q of quotes) {
      expect(beat(q.b).halachot, `${q.b} quotes ${q.id}, which it shows`).toContain(q.id);
      expect(halacha(q.id).text, `${q.b} ${q.id}`).toContain(q.phrase);
    }
  });

  it("every number in a beat's words is a placeholder filled by a checked value, in both languages", () => {
    for (const b of BEATS) {
      const unit = b.id[0] as "b" | "c";
      const pk = b.predict?.key;
      for (const loc of [en, he] as (typeof en)[]) {
        const d = (loc.rambam[unit] as Record<string, { title: string; say: string }>)[b.id]!;
        expect(d.say.replace(/\{\{\w+\}\}/g, "").replace(/\d+:\d+(–\d+)?/g, ""), `${b.id} types no figure`).not.toMatch(/\d/);
        const reveal = pk ? placeholders(JSON.stringify((loc.rambam as Record<string, unknown>)[pk])) : [];
        for (const p of placeholders(d.say).concat(reveal)) expect(b.values[p], `${b.id} {{${p}}}`).toBeDefined();
      }
      const d = (en.rambam[unit] as Record<string, { say: string }>)[b.id]!;
      const used = placeholders(d.say).concat(pk ? placeholders(JSON.stringify((en.rambam as Record<string, unknown>)[pk])) : []);
      for (const k of Object.keys(b.values)) expect(used, `${b.id} value ${k} is never shown`).toContain(k);
    }
  });

  it("formats a value as the beat shows it", () => {
    expect(showValue(beat("b1").values.month!)).toBe("29-12-793");
    expect(showValue(beat("b2").values.twelve!)).toBe("354-8-876");
    expect(showValue(beat("b3").values.next!)).toBe("3-5-900");
    expect(showValue(beat("b4").values.baharad!)).toBe("2-5-204");
    expect(showValue(beat("b5").values.leaps!)).toBe("3, 6, 8, 11, 14, 17, 19");
    expect(showValue(beat("c3").values.nisan!)).toBe("5-6-0");
    expect(showValue(beat("c5").values.ada4930!)).toBe("3-14-86");
  });
});

describe("the checks read packages/calendar", () => {
  const fn = (k: string, ...a: (string | number)[]) => RAMBAM_SECTION_CHECKS[k]!(...a);
  it("durations of chapter 6 and 9–10", () => {
    expect(fn("calendar.duration", "month")).toMatchObject({ sign: "29-12-793" });
    expect(fn("calendar.duration", "thirteen")).toMatchObject({ sign: "383-21-589" });
    expect(fn("calendar.duration", "regularWeeks")).toMatchObject({ sign: "4-8-876" });
    expect(fn("calendar.duration", "leapWeeks")).toMatchObject({ sign: "5-21-589" });
    expect(fn("calendar.duration", "shmuelQuarter")).toMatchObject({ sign: "91-7-540" });
    expect(fn("calendar.duration", "adaQuarter")).toMatchObject({ sign: "91-7-519-31" });
    expect(fn("calendar.duration", "adaYearOverTwelve")).toMatchObject({ sign: "10-21-121-48" });
    expect(() => fn("calendar.duration", "fortnight")).toThrow();
  });

  it("the molad of 6:7 and the leap years of 6:11", () => {
    expect(fn("calendar.moladAddMonth", 1, 17, 107)).toEqual({ from: "1-17-107", to: "3-5-900" });
    expect(fn("calendar.cycleLeaps")).toBe("3, 6, 8, 11, 14, 17, 19");
    expect(fn("calendar.cycleMonthsCount")).toBe(235);
  });

  it("Rosh Hashanah is never on Sunday, Wednesday or Friday (7:1), and the year's kinds by its weekday (8:10)", () => {
    expect(fn("calendar.rhWeekdays")).toBe("2, 3, 5, 7");
    const k = fn("calendar.typesByWeekday") as Record<string, { regular: string; leap: string }>;
    expect(k["3"]).toEqual({ regular: "kesidran", leap: "kesidran" });
    expect(k["5"]!.regular).not.toContain("chaser");
    expect(k["5"]!.leap).not.toContain("kesidran");
    expect(k["7"]!.regular).not.toContain("kesidran");
    expect(k["2"]!.leap).not.toContain("kesidran");
    expect(fn("calendar.gapsByLength")).toEqual({ "353": 2, "354": 3, "355": 4, "383": 4, "384": 5, "385": 6 });
  });

  it("the tekufot of 9:4–5 and 10:3", () => {
    expect(fn("calendar.tekufahHours", 2)).toEqual([0, 6]);
    expect(fn("calendar.tekufahHours", 3)).toEqual([1.5, 7.5]);
    expect(fn("calendar.tekufahHours", 0)).toEqual([3, 9]);
    expect(fn("calendar.tekufahHours", 1)).toEqual([4.5, 10.5]);
    expect(fn("calendar.tekufahRepeat")).toBe(28);
    expect(fn("calendar.firstTekufahBefore", "shmuel")).toBe("7-9-642");
    expect(fn("calendar.firstTekufahBefore", "ada")).toBe("0-9-642");
    // 10:3: so it is in the first year of every cycle; 4922 begins cycle 260, the cycle of 4930 (9:7).
    expect(fn("calendar.adaFirstYearGap", 4922)).toBe("0-9-642");
    expect(() => fn("calendar.adaFirstYearGap", 4930)).toThrow();
    // 9:4–5 and 9:6–7: his two rules for year 4930 land where the calendar does.
    expect(fn("calendar.tekufahWeekdayRule", 4930)).toEqual({ rem: 1, sign: "5-6-0" });
    expect(fn("calendar.tekufahDayRule", 4930)).toMatchObject({ done: 8, days: 88, total: 95, rem: 5, added: 3, day: 8, month: 1, agrees: true });
    expect(fn("calendar.tekufahAt", "shmuel", 4930, 2)).toMatchObject({ sign: "5-6-0", d: 8, m: 1, y: 4930 });
    const gap = fn("calendar.tekufahGap", 4930) as { earlier: string; days: number };
    expect(gap.earlier).toBe("ada");
    expect(gap.days).toBeCloseTo((tekufaShmuel(4930, 2) - tekufaAda(4930, 2) / 76) / DAY, 9);
    expect((fn("calendar.tekufahGap", 1) as { earlier: string }).earlier).toBe("shmuel");
  });
});

describe("the drawings (plan 5.4)", () => {
  it("weekPoint places a moment on the week ring by weekday, hour and part", () => {
    expect(weekPoint(molad(1, 0))).toMatchObject({ weekday: 2, h: 5, p: 204 });
    expect(weekPoint(0).frac).toBe(0);
    const w = weekPoint(3 * DAY + 12 * HOUR);
    expect(w.frac).toBeCloseTo(3.5 / 7, 12);
    expect(dhpSign(dhpOf(MONTH))).toBe("29-12-793");
    // Moments are written only when there are any: Shmuel's leftover of a cycle is a whole number of parts.
    expect(dhpSign(dhpOf(19 * SHMUEL_YEAR * 76 - 235 * MONTH * 76, true))).toBe("0-1-485");
    expect(dhpSign(dhpOf(46, true))).toBe("0-0-0-46");
  });

  it("calView: the year's molad, its place in the cycle, Rosh Hashanah and the year's length", () => {
    const v = calView(5766, 0);
    expect(v.molad).toMatchObject({ weekday: 2, h: 16, p: 876 });
    expect(v.rh.rules).toEqual(["BETUTAKPAT"]);
    expect(v.rh.weekday).toBe(3);
    expect(v.length).toBe(yearLength(5766));
    expect(v.cycle).toEqual(cycleOf(5766));
    expect(cycleOf(5766)).toEqual({ cycle: 304, year: 9 });
    expect(cycleOf(19)).toEqual({ cycle: 1, year: 19 });
    expect(CYCLE_LEAPS).toEqual([3, 6, 8, 11, 14, 17, 19]);
    for (let y = 1; y <= 38; y++) expect(CYCLE_LEAPS.includes(cycleOf(y).year)).toBe(isLeap(y));
    // The previous molad is one month back, across the year's start too.
    expect(calView(5787, 0).prevT).toBe(molad(5787, 0) - MONTH);
    expect(calView(5787, 3).moladT).toBe(molad(5787, 3));
    expect(calView(1, 0).prevT).toBeNull();
    // Stepping by months crosses the years' ends, a leap year's thirteen months included.
    expect(stepMonth(5787, 12, 1)).toEqual({ year: 5788, k: 0 });
    expect(stepMonth(5788, 0, -1)).toEqual({ year: 5787, k: 12 });
    expect(stepMonth(1, 0, -1)).toEqual({ year: 1, k: 0 });
    expect(roshHashanah(5766).eday).toBe(v.rh.eday);
    expect(CAL_MAX_YEAR).toBeGreaterThanOrEqual(6000);
  });

  it("tekufahView: Shmuel's Nisan at the top, his quarters a quarter apart, Rav Ada's hands by the gap", () => {
    const t = tekufahView(4930);
    expect(t.shmuel.angles).toEqual([0, 90, 180, 270]);
    const gapDeg = ((tekufaShmuel(4930, 2) - tekufaAda(4930, 2) / 76) / SHMUEL_YEAR) * 360;
    expect(t.ada.angles[0]).toBeCloseTo(360 - gapDeg, 9);
    expect(t.shmuel.dates[0]).toEqual({ y: 4930, m: 1, d: 8 });
    expect(t.ada.dates[0]).toEqual({ y: 4930, m: 12, d: 28 });
    // The month ticks are the starts of the Hebrew months within the year from Shmuel's Nisan, in order.
    expect(t.months.length).toBeGreaterThanOrEqual(12);
    expect(t.months.length).toBeLessThanOrEqual(13);
    for (let i = 1; i < t.months.length; i++) expect(t.months[i]!.angle).toBeGreaterThan(t.months[i - 1]!.angle);
    for (const m of t.months) expect(m.angle >= 0 && m.angle < 360).toBe(true);
    // In year 1 Rav Ada's tekufah is the later, by 7 days (9:3, 10:3).
    expect(tekufahView(1).gapParts).toBe(-7 * DAY);
  });

  it("the tags: the drawings are drawn to the calendar's figures, so the section is the Rambam's calculation", () => {
    const b = sectionTag(calItems(DEFAULT_CAL_LAYERS, "b", TRUE_TEKUFAH_YEARS.from));
    expect(b.rambam).toBe(true);
    expect(b.drawn).toBeNull();
    const c = sectionTag(calItems({ ...DEFAULT_TEK_LAYERS, trueTekufah: true }, "c", TRUE_TEKUFAH_YEARS.from));
    expect(c.rambam).toBe(true);
    expect(c.drawn).toBeNull();
    for (const i of [...calItems(DEFAULT_CAL_LAYERS, "b", TRUE_TEKUFAH_YEARS.from), ...calItems({ ...DEFAULT_TEK_LAYERS, trueTekufah: true }, "c", TRUE_TEKUFAH_YEARS.from)]) has(`rambam.why.${i.why}`);
  });
});

describe("cards of Units B and C", () => {
  it("each has its strings, its halachot and a tag", () => {
    for (const id of CAL_CARD_IDS) {
      has(`rambam.card.${id}.name`);
      has(`rambam.card.${id}.text`);
      has(`rambam.card.${id}.who`);
      for (const h of CAL_CARDS[id].halachot) expect(HALACHOT.has(h), `${id} ${h}`).toBe(true);
      expect(calCardTag(id)).toBe("rambam");
    }
  });

  it("a card's figure is the calendar's", () => {
    const v = calView(5766, 0);
    expect(CAL_CARDS.molad.value!({ cal: v, tek: tekufahView(4930) })).toBe("2-16-876");
    expect(CAL_CARDS.tShmuel.value!({ cal: v, tek: tekufahView(4930) })).toBe("5-6-0");
    expect(CAL_CARDS.tAda.value!({ cal: v, tek: tekufahView(4930) })).toBe("3-14-86");
  });
});

describe("the halachot of chapters 6–10 and their English", () => {
  it("each is the Rambam's Hebrew, not yet proofread, with a fresh English rendering", () => {
    for (const b of BEATS) {
      for (const id of b.halachot) {
        expect(halacha(id).proofread).toBe(false);
        expect(rendering(id), id).toBeTruthy();
        expect((calRenderings as Record<string, string>)[id], id).toBeTruthy();
      }
    }
  });

  it("the renderings keep his figures", () => {
    expect(rendering("kh.6.3")).toContain("29 days");
    expect(rendering("kh.6.3")).toContain("793 parts");
    expect(rendering("kh.6.8")).toContain("204 parts");
    expect(rendering("kh.6.10")).toContain("485 parts");
    expect(rendering("kh.9.3")).toContain("642 parts");
    expect(rendering("kh.10.1")).toContain("997 parts and 48 moments");
  });

  it("the beats and their strings exist in both languages", () => {
    for (const b of BEATS) {
      has(`rambam.${b.id[0]}.${b.id}.title`);
      has(`rambam.${b.id[0]}.${b.id}.say`);
      if (b.predict) {
        has(`rambam.${b.predict.key}.question`);
        has(`rambam.${b.predict.key}.reveal`);
        for (const c of b.predict.choices) has(`rambam.${b.predict.key}.choice.${c}`);
      }
    }
    for (const k of Object.keys(DEFAULT_CAL_LAYERS)) has(`rambam.layers.${k}`);
    for (const k of Object.keys(DEFAULT_TEK_LAYERS)) has(`rambam.layers.${k}`);
  });
});
