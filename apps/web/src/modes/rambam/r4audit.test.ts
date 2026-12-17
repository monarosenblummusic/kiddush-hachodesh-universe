/**
 * R4 audit (docs/audits/R4-AUDIT.md): B1, B2, S1–S4, S6–S8. Written before the fixes.
 * B1: beat f6 names the limit that 1 Adar 5781 falls under, and a check holds the comparison it states.
 * B2: the second latitude's line takes the change of sight from the table of 17:8 on every evening he computes.
 * S1: beat f7's limit is the third (17:19); the "ten" of 17:22 is held by the quote only.
 * S2: the card for the change of sight in longitude shows the change of sight. S3: no beat or card puts "it stands
 * lower" under 17:6. S4: the card and the tag say the marks along the road are the app's placement. S6: the share of
 * the land's latitude has a part in the drawing. S7: the full sweep. S8: the chart holds nearly every evening, and
 * says which half of the mazalot its bounds belong to.
 */
import { describe, expect, it } from "vitest";
import { DEG, LATITUDE_PARALLAX, LIMITS, MIN, visibilityForN } from "@khu/calendar";
import { runCheck } from "../learn/checks.ts";
import { VIS_CARDS } from "./cards.ts";
import { RAMBAM_SECTION_CHECKS } from "./checks.ts";
import { CHART, latitudeStep, visView } from "./logic.ts";
import { UNIT_F, VIS_EXAMPLE_N, VIS_LIMITS_N } from "./units.ts";
import en from "./locales/en.json";
import he from "./locales/he.json";

const flat = (o: object, p = ""): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const enMap = new Map(flat(en));
const heMap = new Map(flat(he));
/** A string in English or Hebrew; a key missing in either fails the test, so no check passes on an empty string. */
const E = (k: string) => {
  expect(enMap.has(k), k).toBe(true);
  return enMap.get(k)!;
};
const H = (k: string) => {
  expect(heMap.has(k), k).toBe(true);
  return heMap.get(k)!;
};
const beat = (id: string) => UNIT_F.find((b) => b.id === id)!;
/** The limit of 17:17–21 whose band holds the arc: above (9 + k)° and not above (10 + k)°. */
const bandOf = (arcSec: number) => LIMITS.findIndex((l) => arcSec > l.arcAbove * DEG && arcSec <= (l.arcAbove + 1) * DEG);

describe("R4 audit B1: beat f6 names the limit 1 Adar 5781 falls under", () => {
  const v = visibilityForN(VIS_LIMITS_N);
  const k = bandOf(v.arc!);

  it("its arc, 10°03′, is above 10° and not above 11°: the second limit, which asks 12°", () => {
    expect(k).toBe(1);
    expect(v.long1! < LIMITS[k]!.long1AtLeast * DEG).toBe(true);
  });

  it("a check of the section gives the band and whether the first longitude meets it", () => {
    expect(RAMBAM_SECTION_CHECKS["calendar.limitBand"]).toBeTypeOf("function");
    expect(runCheck({ fn: "calendar.limitBand", args: [VIS_LIMITS_N], equals: 1, path: "k" }).ok).toBe(true);
    expect(runCheck({ fn: "calendar.limitBand", args: [VIS_LIMITS_N], equals: false, path: "meets" }).ok).toBe(true);
    expect(runCheck({ fn: "calendar.limitBand", args: [VIS_EXAMPLE_N], equals: 2, path: "k" }).ok).toBe(true);
    expect(runCheck({ fn: "calendar.limitBand", args: [VIS_EXAMPLE_N], equals: true, path: "meets" }).ok).toBe(true);
    // An evening the limits do not decide has no band.
    expect(runCheck({ fn: "calendar.limitBand", args: [30], equals: 0, path: "k" }).ok).toBe(false);
  });

  it("beat f6 runs that check, and its words compare the arc with the bounds of that band", () => {
    const f6 = beat("f6");
    expect(f6.checks).toContainEqual({ fn: "calendar.limitBand", args: [VIS_LIMITS_N], equals: k, path: "k" });
    expect(f6.checks).toContainEqual({ fn: "calendar.limitBand", args: [VIS_LIMITS_N], equals: false, path: "meets" });
    for (const s of [E("rambam.f.f6.say"), H("rambam.f.f6.say")]) {
      const sentence = s.slice(s.indexOf("{{b10long1}}"), s.indexOf("{{never}}", s.indexOf("{{b10long1}}")));
      expect(sentence).toContain(`{{l${k}arc}}`);
      expect(sentence).toContain(`{{l${k + 1}arc}}`);
      expect(sentence).toContain(`{{l${k}}}`);
      expect(sentence).not.toContain("{{l0}}");
    }
  });
});

describe("R4 audit B2: the second latitude takes the change of sight of 17:8", () => {
  it("on every evening he computes in 400,000 days, the figure is the table's and the sum is the calendar's", () => {
    let ok = 0;
    let crossings = 0;
    for (let n = 0; n < 400_000; n++) {
      const v = visibilityForN(n);
      if (v.status !== "OK") continue;
      const s = latitudeStep(v);
      expect(s.latp, `N ${n}`).toBe(LATITUDE_PARALLAX[v.moonSign!]! * MIN);
      // 17:7: subtracted from a north latitude, added to a south one.
      expect(s.op, `N ${n}`).toBe(v.lat1! < 0 ? "+" : "−");
      const lat1 = s.lat1Dir === "south" ? -s.lat1 : s.lat1;
      const lat2 = s.lat2Dir === "south" ? -s.lat2 : s.lat2;
      expect(lat1, `N ${n}`).toBe(v.lat1);
      expect(lat2, `N ${n}`).toBe(v.lat2);
      // Signed (north positive), both cases of 17:7 move the latitude south by the change of sight.
      expect(lat1 - s.latp, `N ${n}`).toBe(lat2);
      if (v.lat1! > 0 && v.lat2! < 0) crossings++;
      ok++;
    }
    expect(ok).toBeGreaterThan(35_000);
    expect(crossings).toBeGreaterThan(900);
  });

  it("day 324, the Moon in Dagim: 0°10′ north less 0°12′ is 0°02′ south", () => {
    const s = latitudeStep(visibilityForN(324));
    expect(s).toEqual({ lat1: 10 * MIN, lat1Dir: "north", op: "−", latp: 12 * MIN, lat2: 2 * MIN, lat2Dir: "south" });
  });

  it("the line's words carry both directions", () => {
    for (const s of [E("rambam.line.parallax"), H("rambam.line.parallax")]) {
      expect(s).toContain("{{lat1}} {{dir1}}");
      expect(s).toContain("{{lat2}} {{dir}}");
    }
  });
});

describe("R4 audit S1: beat f7 is decided by the third limit", () => {
  const v = visibilityForN(VIS_EXAMPLE_N);
  it("11°11′ is above 11° and not above 12°, and 11°27′ meets 11°", () => {
    expect(bandOf(v.arc!)).toBe(2);
    expect(v.long1! >= LIMITS[2]!.long1AtLeast * DEG).toBe(true);
  });

  it("f7 no longer fills a number from the fourth limit's first longitude, and checks the band", () => {
    const f7 = beat("f7");
    expect(Object.keys(f7.values)).not.toContain("l3");
    expect(f7.checks).toContainEqual({ fn: "calendar.limitBand", args: [VIS_EXAMPLE_N], equals: 2, path: "k" });
    expect(f7.checks).toContainEqual({ fn: "calendar.limitBand", args: [VIS_EXAMPLE_N], equals: true, path: "meets" });
    for (const s of [E("rambam.f.f7.say"), H("rambam.f.f7.say")]) {
      expect(s).not.toContain("{{l3}}");
      expect(s).toContain("{{l2arc}}");
      expect(s).toContain("{{l3arc}}");
      expect(s).toContain("{{l2}}");
    }
  });
});

describe("R4 audit S2–S4: cards and tags", () => {
  it("S2: the card for the change of sight in longitude shows the change of sight and its result", () => {
    expect(VIS_CARDS.parallax.value!(visView(VIS_EXAMPLE_N))).toBe("1°00′ → 10°27′");
  });

  it("S3: no beat or card says, under 17:6, that the Moon stands lower", () => {
    for (const k of ["rambam.f.f2.say", "rambam.card.parallax.text"]) {
      expect(E(k), k).not.toMatch(/lower/);
      expect(H(k), k).not.toMatch(/נמוך/);
    }
  });

  it("S4: the horizon card and the tag say the marks along the road are placed by the app", () => {
    for (const s of [E("rambam.card.horizon.sizes"), E("rambam.why.visFigures")]) expect(s).toMatch(/third and fourth longitudes and the arc of vision/);
    expect(E("rambam.why.visFigures")).not.toMatch(/each placed at its figure/);
    // R4 re-check N3: the share of the land's latitude is placed by the app too, and both texts say so.
    for (const s of [E("rambam.card.horizon.sizes"), E("rambam.why.visFigures")]) expect(s).toMatch(/share of the land's latitude/);
    for (const s of [H("rambam.card.horizon.sizes"), H("rambam.why.visFigures")]) expect(s).toMatch(/מנת גובה המדינה/);
    for (const s of [H("rambam.card.horizon.sizes"), H("rambam.why.visFigures")]) expect(s).toMatch(/האורך השלישי והרביעי וקשת הראייה/);
  });
});

describe("R4 audit S8: the chart", () => {
  it("holds the point of at least 95 evenings in a hundred that he computes", () => {
    let ok = 0;
    let inside = 0;
    for (let n = 0; n < 400_000; n++) {
      const v = visibilityForN(n);
      if (v.status !== "OK") continue;
      ok++;
      const x = v.long1! / DEG;
      const y = v.arc! / DEG;
      if (x >= CHART.xMin && x <= CHART.xMax && y >= CHART.yMin && y <= CHART.yMax) inside++;
    }
    expect(inside / ok).toBeGreaterThan(0.95);
  });

  it("names the half of the mazalot whose quick rules it draws, in both languages", () => {
    for (const k of ["rambam.vis.chartHalf.north", "rambam.vis.chartHalf.south"]) {
      expect(E(k), k).toMatch(/\{\{lo\}\}°.*\{\{hi\}\}°/);
      expect(H(k), k).toMatch(/\{\{lo\}\}°.*\{\{hi\}\}°/);
    }
    expect(E("rambam.vis.chartHalf.north")).toMatch(/Gedi/);
    expect(E("rambam.vis.chartHalf.south")).toMatch(/Sartan/);
  });
});
