/**
 * ARCHITECTURE 6.5, Rambam section (phase R2): `mode=rambam` and its own fields `ru` (unit), `rn` (the section's
 * day number N) and `rs` (beat). No field of version 1 or 2 changes; the fields mean nothing in any other mode.
 */
import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW, MODES, RAMBAM_MAX_N, parseView, serializeView, type View } from "./url.ts";

const D: View = { ...DEFAULT_VIEW, jd: 2461000.5, lang: "en" };
const clean = (v: object) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined));

describe("mode=rambam and its fields", () => {
  it("is a mode of the address bar", () => {
    expect(MODES).toContain("rambam");
    expect(parseView("?mode=rambam", D).mode).toBe("rambam");
  });

  it("reads the unit, the day number and the beat", () => {
    const v = parseView("?mode=rambam&ru=d&rn=100&rs=7", D);
    expect([v.ru, v.rn, v.rs]).toEqual(["d", 100, 7]);
  });

  it("round-trips through the address bar, the version 1 fields first and the section's last", () => {
    const v: View = { ...D, mode: "rambam", ru: "d", rn: 100, rs: 7 };
    const s = serializeView(v);
    expect(s.startsWith("?mode=rambam&jd=")).toBe(true);
    expect(s.endsWith("&ru=d&rn=100&rs=7")).toBe(true);
    expect(clean(parseView(s, D))).toStrictEqual(clean(v));
  });

  it("a bad field falls back alone (rule 2) and nothing is filled in (rule 3)", () => {
    const v = parseView("?mode=rambam&ru=z&rn=-1&rs=1.5", D);
    expect([v.ru, v.rn, v.rs]).toEqual([undefined, undefined, undefined]);
    expect(parseView("?mode=rambam&rn=1.5", D).rn).toBeUndefined();
    expect(parseView(`?mode=rambam&rn=${RAMBAM_MAX_N + 1}`, D).rn).toBeUndefined();
    expect(parseView("?mode=rambam&rn=&ru=d", D).ru).toBe("d");
    expect(parseView("?mode=rambam&rn=0", D).rn).toBe(0);
    expect("ru" in parseView("?mode=rambam", D)).toBe(false);
  });

  it("the section's fields mean nothing in any other mode, and are never written there", () => {
    for (const mode of ["explore", "calculator"]) {
      const withFields = clean(parseView(`?mode=${mode}&ru=d&rn=100&rs=2&lang=he`, D));
      expect(withFields).toStrictEqual(clean(parseView(`?mode=${mode}&lang=he`, D)));
    }
    const explore: View = { ...D, mode: "explore", ru: "d", rn: 5 };
    expect(serializeView(explore)).not.toMatch(/ru=|rn=|rs=/);
  });

  it("leaves a version 2 link's fields as they are", () => {
    const v = parseView("?mode=rambam&rn=29&v=2&ctl=orbit&az=1&el=0.2", D);
    expect([v.rn, v.v, v.ctl, v.az, v.el]).toEqual([29, 2, "orbit", 1, 0.2]);
  });
});
