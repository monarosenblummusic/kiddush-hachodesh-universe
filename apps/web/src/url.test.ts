import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW, parseView, serializeView } from "./url.ts";

describe("views as links (ARCHITECTURE 6.1)", () => {
  it("round-trips a view through the address bar", () => {
    const v = { mode: "explore", jd: 2461383.25, focus: "Moon", distanceMeters: 5e7, lang: "he" } as const;
    expect(parseView(serializeView(v), DEFAULT_VIEW)).toEqual(v);
  });

  it("falls back field by field on bad input", () => {
    const v = parseView("?jd=banana&focus=Pluto&dist=-4&lang=fr&mode=explore", DEFAULT_VIEW);
    expect(v.jd).toBe(DEFAULT_VIEW.jd);
    expect(v.focus).toBe(DEFAULT_VIEW.focus);
    expect(v.distanceMeters).toBe(DEFAULT_VIEW.distanceMeters);
    expect(v.lang).toBe(DEFAULT_VIEW.lang);
  });

  it("accepts a partial link", () => {
    const v = parseView("?focus=Jupiter", DEFAULT_VIEW);
    expect(v.focus).toBe("Jupiter");
    expect(v.jd).toBe(DEFAULT_VIEW.jd);
  });
});
