/**
 * R5 re-check (docs/audits/R5-AUDIT.md, "Re-check"): N1, the gates panel reads the year's molad of Tishrei; N2, his
 * example of 6:7 is named as his example, with no year; N3, Next month steps his example by the month's remainder;
 * N4, the years of 10:7 put to the owner; and a sweep: every figure a card, label or panel of Units B and C names
 * ("molad of X, year Y", "tekufah of X, year Y") is the calendar's figure for that name.
 */
import { describe, expect, it } from "vitest";
import { MONTH, molad, monthOrder, tekufaAda, tekufaShmuel, REGAIM_PER_CHELEK, div, type Quarter } from "@khu/calendar";
import { CAL_CARDS, calName, type CalState } from "./cards.ts";
import { CAL_MAX_YEAR, TRUE_TEKUFAH_YEARS, calView, exampleView, pointSign, stepExample, stepMonth, tekufahView, weekPoint } from "./calLogic.ts";
import { UNIT_B } from "./units.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";
import { readFileSync } from "node:fs";

const ROOT = new URL("../../../../../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, ROOT), "utf8");
const state = (year: number, k: number, pick = { q: 0, prev: false }, example = false): CalState => {
  const base = calView(year, k);
  const cal = example ? exampleView({ weekday: 1, h: 17, p: 107 }, base) : base;
  return { cal, tek: tekufahView(year), pick };
};
const YEARS = [1, 2, 3, 17, 19, 20, 100, 1000, 3000, 4930, 4931, 5000, 5786, 5787, 5790, 7000, 9000, CAL_MAX_YEAR - 1];

describe("R5 re-check N1: the gates panel's molad is Tishrei's of the year, whatever month the ring shows", () => {
  it("year 1 at his example (b3): Tishrei is BaHaRaD, 2-5-204, not the example's 3-5-900", () => {
    const b3 = UNIT_B.find((b) => b.id === "b3")!;
    const base = calView(b3.cal!.year, b3.cal!.k ?? 0);
    const v = exampleView(b3.cal!.example!, base);
    expect(pointSign(v.tishrei)).toBe("2-5-204");
    expect(pointSign(v.molad)).toBe("3-5-900");
  });
  it("5787, Cheshvan: 7-2-1063, not Cheshvan's molad", () => {
    expect(pointSign(calView(5787, 1).tishrei)).toBe("7-2-1063");
    expect(pointSign(calView(5787, 1).molad)).not.toBe("7-2-1063");
  });
  it("b6 (Nisan of its year): the panel shows the year's Tishrei", () => {
    const b6 = UNIT_B.find((b) => b.id === "b6")!;
    const v = calView(b6.cal!.year, b6.cal!.k ?? 0);
    expect(pointSign(v.tishrei)).toBe(pointSign(weekPoint(molad(b6.cal!.year, 0))));
  });
  it("every month of a sweep of years", () => {
    for (const y of YEARS) for (let k = 0; k < monthOrder(y).length; k++) expect(pointSign(calView(y, k).tishrei), `${y}/${k}`).toBe(pointSign(weekPoint(molad(y, 0))));
  });
  it("the panel reads view.tishrei, not view.molad", () => {
    const src = read("apps/web/src/modes/rambam/CalendarDiagrams.tsx");
    const gates = src.slice(src.indexOf("export function Gates"), src.indexOf("/* ---------- the year ring"));
    expect(gates).toMatch(/view\.tishrei/);
    expect(gates).not.toMatch(/view\.molad/);
  });
});

describe("R5 re-check N2: his example of 6:7 is named as his example, with no year", () => {
  it("the views say which is which", () => {
    expect(calView(1, 7).example).toBe(false);
    expect(exampleView({ weekday: 1, h: 17, p: 107 }, calView(1, 7)).example).toBe(true);
  });
  it("the molad card and the previous molad's card on his example", () => {
    const s = state(1, 7, { q: 0, prev: false }, true);
    expect(calName("molad", s)).toEqual({ kind: "exampleMolad", month: 2, leap: false });
    expect(calName("molad", { ...s, pick: { q: 0, prev: true } })).toEqual({ kind: "examplePrev", month: 1, leap: false });
    expect(CAL_CARDS.molad.value!(s)).toBe("3-5-900");
    expect(CAL_CARDS.molad.value!({ ...s, pick: { q: 0, prev: true } })).toBe("1-17-107");
  });
  it("the strings name the example and carry no year", () => {
    for (const L of [en, he]) {
      const c = L.rambam.cal as unknown as Record<string, string>;
      expect(c.cardExampleMolad).toBeTruthy();
      expect(c.cardExamplePrev).toBeTruthy();
      expect(c.cardExampleMolad).toMatch(/6:7|ו, ז/);
      expect(c.cardExampleMolad).not.toMatch(/\{\{year\}\}/);
      expect(c.cardExamplePrev).not.toMatch(/\{\{year\}\}/);
    }
  });
});

describe("R5 re-check N3: Next month steps his example by the month's remainder", () => {
  it("from 1-17-107 → 3-5-900 (Nisan → Iyar), the next is Iyar → Sivan, 3-5-900 → 4-18-613", () => {
    const ex = stepExample({ weekday: 1, h: 17, p: 107 }, 1);
    expect(ex).toEqual({ weekday: 3, h: 5, p: 900, month: 3 });
    const v = exampleView(ex, calView(1, 7));
    expect(pointSign(v.prev!)).toBe("3-5-900");
    expect(pointSign(v.molad)).toBe("4-18-613");
    expect(v.month).toBe(3);
    expect(v.example).toBe(true);
  });
  it("and back: Previous month from his example steps it back a month", () => {
    const ex = stepExample({ weekday: 1, h: 17, p: 107 }, -1);
    const v = exampleView(ex, calView(1, 7));
    expect(pointSign(v.molad)).toBe("1-17-107");
    expect(v.month).toBe(1);
  });
  it("every step is the month's remainder, 1-12-793", () => {
    let ex = { weekday: 1, h: 17, p: 107 } as Parameters<typeof stepExample>[0];
    for (let i = 0; i < 30; i++) {
      const v = exampleView(ex, calView(1, 7));
      expect(v.moladT! - v.prevT!).toBe(MONTH);
      ex = stepExample(ex, 1);
    }
  });
});

describe("R5 re-check N4: the years of the true Sun's tekufah (10:7) are put to the owner", () => {
  it("HALACHIC-REVIEW-R5 and STATUS name the range as the app's reading of בזמנים אלו", () => {
    const from = String(TRUE_TEKUFAH_YEARS.from);
    const to = String(TRUE_TEKUFAH_YEARS.to);
    for (const doc of [read("docs/HALACHIC-REVIEW-R5.md"), read("docs/STATUS.md")]) {
      expect(doc).toContain(`${from}–${to}`);
      expect(doc).toMatch(/בזמנים אלו/);
    }
  });
});

describe("R5 re-check: every figure Units B and C name is the calendar's for that name (sweep)", () => {
  const Q_CODE: Quarter[] = [2, 3, 0, 1];
  it("molad cards, previous molad cards, ring labels and the gates panel", () => {
    for (const y of YEARS) {
      for (let k = 0; k < monthOrder(y).length; k++) {
        const s = state(y, k);
        const n = calName("molad", s)!;
        expect(n.kind).toBe("molad");
        if (n.kind !== "molad") continue;
        const kk = monthOrder(n.year).indexOf(n.month as ReturnType<typeof monthOrder>[number]);
        expect(n.year).toBe(y);
        expect(kk, `${y}/${k}`).toBe(k);
        expect(CAL_CARDS.molad.value!(s)).toBe(pointSign(weekPoint(molad(n.year, kk))));
        if (s.cal.prev) {
          const ps = { ...s, pick: { q: 0, prev: true } };
          const pn = calName("molad", ps)!;
          expect(pn.kind).toBe("prevMolad");
          if (pn.kind !== "prevMolad") continue;
          const back = stepMonth(y, k, -1);
          expect({ year: pn.year, month: pn.month }).toEqual({ year: back.year, month: monthOrder(back.year)[back.k] });
          expect(CAL_CARDS.molad.value!(ps)).toBe(pointSign(weekPoint(molad(back.year, back.k))));
        }
      }
    }
  });
  it("tekufah cards: Shmuel's and Rav Ada's quarter, named by the year the calendar computes it for", () => {
    for (const y of [...YEARS.filter((x) => x < CAL_MAX_YEAR - 1), ...Array.from({ length: 200 }, (_, i) => 1 + i * 47)]) {
      for (let q = 0; q < 4; q++) {
        const s: CalState = { cal: calView(y, 0), tek: tekufahView(y), pick: { q, prev: false } };
        for (const id of ["tShmuel", "tAda"] as const) {
          const n = calName(id, s)!;
          expect(n.kind).toBe("tekufah");
          if (n.kind !== "tekufah") continue;
          expect(n.q).toBe(q);
          const code = Q_CODE[q]!;
          const want = id === "tShmuel" ? pointSign(weekPoint(tekufaShmuel(n.year, code))) : pointSign(weekPoint(div(tekufaAda(n.year, code), REGAIM_PER_CHELEK)));
          expect(CAL_CARDS[id].value!(s), `${id} ${y} q${q} named year ${n.year}`).toBe(want);
        }
      }
    }
  });
  it("the gap card is named by the year of the two tekufot of Nisan", () => {
    const s: CalState = { cal: calView(4930, 0), tek: tekufahView(4930) };
    expect(calName("tGap", s)).toEqual({ kind: "gap", year: 4930 });
  });
});
