import { describe, expect, it } from "vitest";
import en from "./locales/en.json";
import he from "./locales/he.json";

const keys = (o: object, prefix = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe("both languages are complete (CLAUDE.md, ARCHITECTURE 10)", () => {
  it("has the same keys in Hebrew and English", () => {
    expect(keys(he).sort()).toEqual(keys(en).sort());
  });

  it("has no empty strings", () => {
    const leaves = (o: object): unknown[] => Object.values(o).flatMap((v) => (typeof v === "object" && v !== null ? leaves(v) : [v]));
    for (const v of [...leaves(he), ...leaves(en)]) {
      expect(typeof v).toBe("string");
      expect((v as string).trim()).not.toBe("");
    }
  });

  it("writes Hebrew in Hebrew letters", () => {
    expect(he.app.title).toMatch(/[֐-׿]/);
  });

  it("keeps interpolation placeholders matched", () => {
    const flat = (o: object, p = ""): [string, string][] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v as string]]));
    const heMap = new Map(flat(he));
    for (const [k, v] of flat(en)) {
      const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();
      expect(ph(heMap.get(k) ?? ""), k).toEqual(ph(v));
    }
  });
});
