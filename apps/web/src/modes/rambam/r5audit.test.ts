/**
 * R5 audit (docs/audits/R5-AUDIT.md): the findings held as tests. B1, the weekday and part of the day a beat names
 * in words, read against the calendar (S8 the same for every such phrase); B2, the true Sun's tekufah (10:7) only
 * in the Rambam's own time; S1, the day-of-month rule of 9:6–8 over 4800–5100; S3–S4, the calendar cards' figures
 * and how they are named; S5–S6, the transcription's words; S9, beat b3 draws his example.
 */
import { describe, expect, it } from "vitest";
import { DAY, HOUR, MONTH, REGAIM_PER_CHELEK, isLeap, molad, monthLength, splitChalakim, tekufaAda, tekufaShmuel } from "@khu/calendar";
import { runCheck } from "../learn/checks.ts";
import { CAL_CARDS } from "./cards.ts";
import { CYCLE_LEAPS, DEFAULT_TEK_LAYERS, TRUE_TEKUFAH_YEARS, calItems, calView, cycleOf, exampleView, pointSign, tekufahView, weekPoint } from "./calLogic.ts";
import { rendering } from "./sources.ts";
import { UNIT_B, UNIT_C } from "./units.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";

const BEATS = [...UNIT_B, ...UNIT_C];
const beat = (id: string) => BEATS.find((b) => b.id === id)!;
const run = (fn: string, ...args: (string | number)[]) => {
  return runCheck({ fn, args } as never).actual as Record<string, unknown>;
};
/** A moment of the week from the Rambam's sign: weekday (1 Sunday), hours from the evening, parts. */
const sign = (w: number, h: number, p: number) => (w - 1) * DAY + h * HOUR + p;
/** Night (the first twelve hours from the evening) or day, and the hour within it. */
const partOfDay = (t: number) => {
  const s = splitChalakim(t);
  return { weekday: s.weekday, night: s.hours < 12, hour: s.hours % 12, parts: s.chalakim };
};
const B = en.rambam.b;
const C = en.rambam.c;
const HB = he.rambam.b;
const HC = he.rambam.c;

describe("R5 audit B1 and S8: the weekday and part of the day a beat names are the calendar's", () => {
  it("b3: his molad of Nisan, 1-17-107, is Sunday five hours into the day, not the afternoon (6:7)", () => {
    const p = partOfDay(sign(1, 17, 107));
    expect(p).toMatchObject({ weekday: 1, night: false, hour: 5 });
    expect(B.b3.say).not.toMatch(/afternoon/);
    expect(B.b3.say).toMatch(/on Sunday, five hours into the day/);
    expect(HB.b3.say).not.toMatch(/אחר הצהריים/);
    expect(HB.b3.say).toMatch(/ביום ראשון, חמש שעות ביום/);
  });

  it("b3: the molad of Iyar, 3-5-900, is on the night of Tuesday (6:7)", () => {
    const p = partOfDay(sign(1, 17, 107) + MONTH);
    expect(p).toMatchObject({ weekday: 3, night: true, hour: 5, parts: 900 });
    expect(B.b3.say).toMatch(/on the night of Tuesday/);
    expect(HB.b3.say).toMatch(/בליל שלישי/);
  });

  it("b4: BaHaRaD is on the night of Monday (6:8)", () => {
    expect(partOfDay(molad(1, 0))).toMatchObject({ weekday: 2, night: true, hour: 5, parts: 204 });
    expect(B.b4.say).toMatch(/on the night of Monday/);
    expect(HB.b4.say).toMatch(/בליל שני/);
  });

  it("b7's question: the molad of Tishrei of year 3 is on Tuesday in the afternoon", () => {
    const p = partOfDay(molad(3, 0));
    expect(p.weekday).toBe(3);
    expect(p.night).toBe(false);
    expect(p.hour).toBeGreaterThanOrEqual(6);
    expect(en.rambam.predictRh.question).toMatch(/on Tuesday in the afternoon/);
    expect(he.rambam.predictRh.question).toMatch(/ביום שלישי אחר הצהריים/);
  });

  it("c2: Shmuel's first tekufah of Nisan is at the start of the night of Wednesday (9:3–4)", () => {
    expect(partOfDay(tekufaShmuel(1, 2))).toMatchObject({ weekday: 4, night: true, hour: 0, parts: 0 });
    expect(C.c2.say).toMatch(/the start of the night of Wednesday/);
    expect(HC.c2.say).toMatch(/בתחילת ליל רביעי/);
  });

  it("c3's reveal: 4930's tekufah of Nisan is six hours into the night, and each quarter adds seven and a half hours (9:5)", () => {
    expect(partOfDay(tekufaShmuel(4930, 2))).toMatchObject({ weekday: 5, night: true, hour: 6, parts: 0 });
    expect(tekufaShmuel(4930, 3) - tekufaShmuel(4930, 2) - 91 * DAY).toBe(7 * HOUR + HOUR / 2);
    expect(en.rambam.predictTekufah.reveal).toMatch(/six hours into the night/);
    expect(en.rambam.predictTekufah.reveal).toMatch(/seven and a half hours/);
    expect(he.rambam.predictTekufah.reveal).toMatch(/שש שעות בלילה/);
    expect(he.rambam.predictTekufah.reveal).toMatch(/שבע שעות ומחצה/);
  });

  it("c5: Rav Ada's first tekufah is the same moment of the week as Shmuel's, exactly a week later (9:3, 10:3)", () => {
    const ada = tekufaAda(1, 2);
    expect(ada % REGAIM_PER_CHELEK).toBe(0);
    expect(ada / REGAIM_PER_CHELEK - tekufaShmuel(1, 2)).toBe(7 * DAY);
    expect(C.c5.say).toMatch(/the same moment of the week as Shmuel's but a week later/);
    expect(HC.c5.say).toMatch(/באותו רגע בשבוע כשל שמואל אבל שבוע אחריו/);
  });

  it("b8: from Tevet on the months alternate, and in a leap year Adar I is full and Adar II short (8:5)", () => {
    for (let y = 1; y <= 6000; y++) {
      // In a leap year the added month, Adar I, stands outside the alternation: Adar II takes the ordinary Adar's place.
      const order = isLeap(y) ? [10, 11, 13, 1, 2, 3, 4, 5, 6] : [10, 11, 12, 1, 2, 3, 4, 5, 6];
      const lengths = order.map((m) => monthLength(y, m));
      for (let i = 1; i < lengths.length; i++) expect(lengths[i], `${y} month ${order[i]}`).not.toBe(lengths[i - 1]);
      expect(lengths[0]).toBe(29);
      if (isLeap(y)) expect(monthLength(y, 12), `${y} Adar I`).toBe(30);
    }
    expect(B.b8.say).toMatch(/from Tevet on the months alternate/);
    expect(B.b8.say).toMatch(/in a leap year Adar I is \{\{adarI\}\} days and Adar II \{\{adarII\}\}/);
    expect(HB.b8.say).toMatch(/מטבת ואילך החודשים מתחלפים/);
    expect(HB.b8.say).toMatch(/ובשנה מעוברת אדר ראשון \{\{adarI\}\} יום ואדר שני \{\{adarII\}\}/);
    expect(Object.keys(beat("b8").values)).toEqual(expect.arrayContaining(["adarI", "adarII"]));
  });
});

describe("R5 audit B2: the true Sun's tekufah (10:7) is drawn only in the Rambam's own time", () => {
  it("the years are the cycles about his example year, 4930", () => {
    expect(TRUE_TEKUFAH_YEARS.from).toBeLessThanOrEqual(4930);
    expect(TRUE_TEKUFAH_YEARS.to).toBeGreaterThanOrEqual(4938);
    expect(TRUE_TEKUFAH_YEARS.to - TRUE_TEKUFAH_YEARS.from).toBeLessThan(200);
  });

  it("in 4930 it is placed two days before the earlier tekufah; in 5787 and in year 1 it is not placed at all", () => {
    expect(tekufahView(4930).trueAngle).not.toBeNull();
    expect(tekufahView(5787).trueAngle).toBeNull();
    expect(tekufahView(1).trueAngle).toBeNull();
  });

  it("the layer adds its item to the tag list only in his time", () => {
    const on = { ...DEFAULT_TEK_LAYERS, trueTekufah: true };
    expect(calItems(on, "c", 4930).map((i) => i.why)).toContain("trueTekufah");
    expect(calItems(on, "c", 5787).map((i) => i.why)).not.toContain("trueTekufah");
    expect(en.rambam.cal.trueNone).toMatch(/his own time/);
    expect(he.rambam.cal.trueNone.length).toBeGreaterThan(0);
  });
});

describe("R5 audit S1: the day-of-month rule of 9:6–8 lands on the tekufah's day and adds at most three days", () => {
  it("over 4800–5100 every year agrees with the calendar, adding 0, 1, 2 or 3 days, never 4 (9:8)", () => {
    const added = new Set<number>();
    for (let y = 4800; y <= 5100; y++) {
      const r = run("calendar.tekufahDayRule", y);
      expect(r.agrees, `${y}`).toBe(true);
      expect(r.added as number, `${y}`).toBeLessThanOrEqual(3);
      added.add(r.added as number);
    }
    expect([...added].sort()).toEqual([0, 1, 2, 3]);
  });

  it("it counts from Adar II only in the leap years whose added month the thirties have not yet cast out: 3, 8, 11 and 19", () => {
    const fromAdarII = CYCLE_LEAPS.filter((cy) => run("calendar.tekufahDayRule", 4921 + cy).start === "adarII");
    expect(cycleOf(4922).year).toBe(1);
    expect(fromAdarII).toEqual([3, 8, 11, 19]);
    for (const cy of [6, 14, 17]) expect(run("calendar.tekufahDayRule", 4921 + cy).start).toBe("nisan");
  });

  it("his example, 4930, is unchanged: 8 Nisan, three days added", () => {
    expect(run("calendar.tekufahDayRule", 4930)).toMatchObject({ rem: 5, added: 3, day: 8, month: 1, start: "nisan", agrees: true });
  });
});

describe("R5 audit S3 and S4: each calendar card shows its own figure, named", () => {
  it("a quarter's tick shows that quarter's tekufah, not Nisan's", () => {
    const s = { cal: calView(4930, 0), tek: tekufahView(4930) };
    expect(CAL_CARDS.tShmuel.value!({ ...s, pick: { q: 3, prev: false } })).toBe("6-4-540");
    expect(CAL_CARDS.tShmuel.value!({ ...s, pick: { q: 1, prev: false } })).toBe("5-13-540");
    expect(CAL_CARDS.tAda.value!({ ...s, pick: { q: 2, prev: false } })).toBe(s.tek.ada.signs[2]);
  });

  it("the previous molad's label shows the previous molad", () => {
    const s = { cal: calView(1, 1), tek: tekufahView(1) };
    expect(CAL_CARDS.molad.value!({ ...s, pick: { q: 0, prev: true } })).toBe("2-5-204");
    expect(CAL_CARDS.molad.value!({ ...s, pick: { q: 0, prev: false } })).toBe("3-17-997");
  });

  it("the calendar cards name their figure, and none calls it an evening", () => {
    expect(en.rambam.cal.cardValue).not.toMatch(/evening/i);
    expect(he.rambam.cal.cardValue).not.toMatch(/ערב/);
    for (const k of ["cardMolad", "cardPrevMolad", "cardTekufah", "cardGap"] as const) {
      expect(en.rambam.cal[k], k).toMatch(/\{\{year\}\}/);
      expect(he.rambam.cal[k], k).toMatch(/\{\{year\}\}/);
    }
  });
});

describe("R5 audit S5 and S6: the transcription's words", () => {
  it("the reveal of c3 speaks of the transcription, not a printed text (9:5)", () => {
    expect(en.rambam.predictTekufah.reveal).not.toMatch(/printed/);
    expect(en.rambam.predictTekufah.reveal).toMatch(/transcription/);
    expect(he.rambam.predictTekufah.reveal).not.toMatch(/המודפס/);
    expect(he.rambam.predictTekufah.reveal).toMatch(/ההעתקה/);
  });

  it("10:2's English marks the seven the transcription's sign leaves out", () => {
    expect(rendering("kh.10.2")).toMatch(/91-\[7\]-519-31/);
  });
});

describe("R5 audit S9: beat b3 draws his own example, 1-17-107 to 3-5-900", () => {
  it("the beat opens the ring on his example", () => {
    const at = beat("b3").cal!;
    expect(at.example).toEqual({ weekday: 1, h: 17, p: 107 });
    const v = exampleView(at.example!, calView(at.year, at.k ?? 0));
    expect(pointSign(v.prev!)).toBe("1-17-107");
    expect(pointSign(v.molad)).toBe("3-5-900");
    expect(v.month).toBe(2);
    expect(pointSign(weekPoint(v.moladT))).toBe("3-5-900");
  });
});
