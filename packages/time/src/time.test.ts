import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CHALAKIM_PER_DAY,
  JER_LON_DEG,
  chalakimFromJd,
  civilFromJd,
  civilFromJdn,
  dateFromJd,
  edayFromJd,
  formatCivilDate,
  formatHebrewNumber,
  formatMoladSign,
  jdFromChalakim,
  jdFromCivil,
  jdFromDate,
  jdnFromCivil,
  jdnFromEday,
  moladParts,
} from "./index.ts";

type CalendarVector = {
  id: string;
  moladT: number;
  moladWeekday: number;
  moladHours: number;
  moladParts: number;
  rhEday: number;
  rhJdn: number;
  rhGregorian: string;
};
type DateVector = { id: string; eday: number; jdn: number; gregorian: string };
type TekufaVector = {
  id: string;
  t: number;
  eday: number;
  weekday: number;
  hours: number;
  parts: number;
  gregorian: string;
};

const raw = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../docs/reference/rambam-vectors.json", import.meta.url)),
    "utf8",
  ),
) as { calendar: Partial<CalendarVector>[]; dates: DateVector[]; tekufot: Partial<TekufaVector>[] };

// The vector file mixes row shapes (A: years, M: months, S/R: tekufot, T: tal u'matar).
const years = raw.calendar.filter((v): v is CalendarVector => v.rhJdn !== undefined);
const molads = raw.calendar.filter((v) => v.moladT !== undefined) as Pick<
  CalendarVector,
  "id" | "moladT" | "moladWeekday" | "moladHours" | "moladParts"
>[];
const tekufotChalakim = raw.tekufot.filter((v): v is TekufaVector => v.t !== undefined);
const tekufotAll = raw.tekufot.filter((v) => v.eday !== undefined && v.gregorian !== undefined) as Pick<
  TekufaVector,
  "id" | "eday" | "gregorian"
>[];

describe("Julian Date from civil dates", () => {
  it("matches standard reference epochs", () => {
    // J2000.0
    expect(jdFromCivil({ year: 2000, month: 1, day: 1, hour: 12 })).toBe(2451545);
    // Meeus, Astronomical Algorithms, example 7.a: 1957 October 4.81 (Sputnik)
    expect(
      jdFromCivil({ year: 1957, month: 10, day: 4, hour: 19, minute: 26, second: 24 }),
    ).toBeCloseTo(2436116.31, 6);
    // Meeus example 7.b: 333 January 27, 12h, Julian calendar
    expect(jdFromCivil({ year: 333, month: 1, day: 27, hour: 12 })).toBe(1842713);
    // The origin of the Julian Date: 1 January 4713 BCE (astronomical year -4712), noon, Julian
    expect(jdFromCivil({ year: -4712, month: 1, day: 1, hour: 12 })).toBe(0);
  });

  it("switches from the Julian to the Gregorian calendar on 15 October 1582", () => {
    expect(jdFromCivil({ year: 1582, month: 10, day: 4 })).toBe(2299159.5);
    expect(jdFromCivil({ year: 1582, month: 10, day: 15 })).toBe(2299160.5);
    expect(civilFromJd(2299160.5)).toMatchObject({ year: 1582, month: 10, day: 15, calendar: "gregorian" });
    expect(civilFromJd(2299160.4999)).toMatchObject({ year: 1582, month: 10, day: 4, calendar: "julian" });
    expect(() => jdFromCivil({ year: 1582, month: 10, day: 10 })).toThrow(RangeError);
  });

  it("honours an explicit calendar", () => {
    expect(jdFromCivil({ year: 1582, month: 10, day: 5 }, "gregorian")).toBe(2299150.5);
    expect(jdFromCivil({ year: 2000, month: 1, day: 1, hour: 12 }, "julian")).toBe(2451558);
  });

  it("round-trips every day exactly in both calendars", () => {
    for (let jdn = 0; jdn < 3_000_000; jdn += 997) {
      for (const cal of ["julian", "gregorian"] as const) {
        const c = civilFromJdn(jdn, cal);
        expect(jdnFromCivil(c, cal)).toBe(jdn);
      }
    }
  });

  it("round-trips time of day to the millisecond", () => {
    const civil = { year: 2027, month: 3, day: 20, hour: 20, minute: 25, second: 7.25 };
    const back = civilFromJd(jdFromCivil(civil));
    expect(back).toMatchObject({ year: 2027, month: 3, day: 20, hour: 20, minute: 25, calendar: "gregorian" });
    expect(back.second).toBeCloseTo(7.25, 3);
  });

  it("converts to and from JavaScript Date", () => {
    expect(jdFromDate(new Date(Date.UTC(2000, 0, 1, 12)))).toBe(2451545);
    expect(dateFromJd(2451545).toISOString()).toBe("2000-01-01T12:00:00.000Z");
  });

  it("formats civil dates with the calendar named before 1582", () => {
    expect(formatCivilDate(civilFromJdn(2451545))).toBe("2000-01-01");
    expect(formatCivilDate(civilFromJdn(1842713))).toBe("0333-01-27 (Julian)");
    expect(formatCivilDate(civilFromJdn(0))).toBe("-4712-01-01 (Julian)");
  });
});

describe("proleptic Gregorian dates in the golden vectors", () => {
  const rows: { id: string; jdn: number; gregorian: string }[] = [
    ...years.map((v) => ({ id: v.id, jdn: v.rhJdn, gregorian: v.rhGregorian })),
    ...raw.dates.map((v) => ({ id: v.id, jdn: v.jdn, gregorian: v.gregorian })),
    ...tekufotAll.map((v) => ({ id: v.id, jdn: jdnFromEday(v.eday), gregorian: v.gregorian })),
  ].filter((r) => r.gregorian !== "—");

  it("has vectors to check", () => {
    expect(rows.length).toBeGreaterThan(20);
  });

  it.each(rows)("$id: JDN $jdn is $gregorian", ({ jdn, gregorian }) => {
    const c = civilFromJdn(jdn, "gregorian");
    const iso = `${String(c.year).padStart(4, "0")}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}`;
    expect(iso).toBe(gregorian);
  });
});

describe("calendar time (chalakim) on the real timeline", () => {
  it("puts t = 0 at 6:00 pm Jerusalem mean time on the evening before JDN 347997", () => {
    expect(jdFromChalakim(0)).toBe(347996.25 - JER_LON_DEG / 360);
  });

  it("round-trips every molad and tekufah to the exact chelek", () => {
    const ts = [...molads.map((v) => v.moladT), ...tekufotChalakim.map((v) => v.t)];
    for (const t of ts) {
      expect(Math.round(chalakimFromJd(jdFromChalakim(t)))).toBe(t);
    }
  });

  it("places each molad and tekufah on its calendar day", () => {
    for (const v of molads) {
      expect(edayFromJd(jdFromChalakim(v.moladT))).toBe(Math.floor(v.moladT / CHALAKIM_PER_DAY));
    }
    for (const v of tekufotChalakim) {
      expect(edayFromJd(jdFromChalakim(v.t))).toBe(v.eday);
    }
  });

  it("links each Rosh Hashanah eday to its JDN", () => {
    for (const v of years) {
      expect(jdnFromEday(v.rhEday)).toBe(v.rhJdn);
      // Noon UT on that civil day is daytime in Jerusalem, inside the same Hebrew day.
      expect(edayFromJd(v.rhJdn)).toBe(v.rhEday);
    }
  });
});

describe("molad notation", () => {
  it("splits every molad into weekday, hours and chalakim", () => {
    for (const v of molads) {
      expect(moladParts(v.moladT)).toEqual({
        weekday: v.moladWeekday,
        hours: v.moladHours,
        chalakim: v.moladParts,
      });
    }
    for (const v of tekufotChalakim) {
      expect(moladParts(v.t)).toEqual({ weekday: v.weekday, hours: v.hours, chalakim: v.parts });
    }
  });

  it("writes the siman as weekday-hours-chalakim", () => {
    expect(formatMoladSign(31524)).toBe("2-5-204"); // BaHaRaD
    expect(formatMoladSign(54776713303)).toBe("7-2-1063"); // Tishrei 5787 (ARCHITECTURE 7.6)
  });

  it("rejects non-integer or negative input", () => {
    expect(() => moladParts(1.5)).toThrow(RangeError);
    expect(() => moladParts(-1)).toThrow(RangeError);
  });
});

describe("Hebrew numerals", () => {
  it.each([
    [1, "א'"],
    [5, "ה'"],
    [10, "י'"],
    [15, 'ט"ו'],
    [16, 'ט"ז'],
    [17, 'י"ז'],
    [20, "כ'"],
    [29, 'כ"ט'],
    [30, "ל'"],
    [115, 'קט"ו'],
    [400, "ת'"],
    [500, 'ת"ק'],
    [744, 'תשמ"ד'],
    [900, 'תת"ק'],
    [5745, 'תשמ"ה'],
    [5787, 'תשפ"ז'],
  ])("%i → %s", (n, s) => {
    expect(formatHebrewNumber(n)).toBe(s);
  });

  it("can include the thousands", () => {
    expect(formatHebrewNumber(5787, { thousands: true })).toBe(`ה'תשפ"ז`);
    expect(formatHebrewNumber(5000, { thousands: true })).toBe("ה'");
  });

  it("rejects numbers it cannot write", () => {
    expect(() => formatHebrewNumber(0)).toThrow(RangeError);
    expect(() => formatHebrewNumber(5000)).toThrow(RangeError);
    expect(() => formatHebrewNumber(2.5)).toThrow(RangeError);
  });
});
