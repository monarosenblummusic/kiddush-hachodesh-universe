/**
 * SPEC-RAMBAM-MODEL 2.3, 10.8 and 14: every drawn angle that carries one of the Rambam's figures is the
 * calendar's integer, and no value this package returns is named like a field of VisibilityResult unless it
 * is that integer. SPEC 8: the enlarged view's rules.
 */
import { describe, expect, it } from "vitest";
import vectors from "../../../docs/reference/rambam-model-vectors.json";
import { meanPositions, visibilityForN, type VisibilityResult } from "@khu/calendar";
import * as model from "./index.ts";
import { evening, horizonModel, inclinedModel, moonFullModel, moonTableModel, spheres3d, sunModel, type Arc } from "./index.ts";

const NS = (vectors as unknown as { evenings: { id: string; calendar: { N: number } }[] }).evenings.map((e) => [e.id, e.calendar.N] as const);
const PER = { arcsec: 3600, thirds: 216000, deg: 1 } as const;
const wrap180 = (x: number) => {
  const r = (x + 180) % 360;
  return (r < 0 ? r + 360 : r) - 180;
};
/** Arcs drawn clockwise by a course: their turn is minus the figure. */
const CLOCKWISE = new Set(["moon.courseAdd", "moon.meanCourse", "moon.correctCourse", "moonFull.meanCourse"]);
/** Signed arcs: their turn is the figure itself, not modulo 360°. */
const SIGNED = new Set(["sun.equation", "moon.equation", "lat.lat1"]);

function allArcs(n: number): Arc[] {
  const e = evening(n);
  return [...e.sun.arcs, ...e.moonFull.arcs, ...(e.moonTable?.arcs ?? []), ...(e.inclined?.arcs ?? [])];
}

describe("every drawn angle is the calendar's (SPEC 10.8)", () => {
  for (const [id, n] of NS) {
    it(`${id}: each calendar arc's value is the named field of visibilityForN(N), and its turn is that value`, () => {
      const v = visibilityForN(n);
      const arcs = allArcs(n);
      const cal = arcs.filter((a) => a.kind === "calendar");
      expect(cal.length).toBeGreaterThan(0);
      for (const a of cal) {
        expect(a.field).not.toBeNull();
        expect(a.value).toBe(v[a.field as keyof VisibilityResult]);
        expect(a.toScale).toBeUndefined();
        const want = a.value! / PER[a.unit];
        const got = CLOCKWISE.has(a.id) ? -a.sweep : a.sweep;
        if (CLOCKWISE.has(a.id)) expect(a.sweep).toBeLessThanOrEqual(0);
        if (SIGNED.has(a.id)) expect(Math.abs(got - want)).toBeLessThan(1e-9);
        else expect(Math.abs(wrap180(got - want))).toBeLessThan(1e-9);
      }
    });
  }

  it("for N = 29 the calendar arcs are the seventeen the spec names", () => {
    const ids = allArcs(29).filter((a) => a.kind === "calendar").map((a) => a.id).sort();
    expect(ids).toEqual(
      ["sun.apogee", "sun.mean", "sun.course", "sun.equation", "sun.true", "moon.mean", "moon.elong", "moon.courseAdd", "moon.meanCourse",
        "moon.correctCourse", "moon.equation", "moon.true", "moonFull.dblElong", "moonFull.meanCourse", "lat.head", "lat.course", "lat.lat1"].sort(),
    );
  });

  it("arcs end where the spec says: sun.course at the mean Sun, sun.equation at the true Sun, moon.meanCourse at the Moon", () => {
    for (const [, n] of NS) {
      const v = visibilityForN(n);
      const s = sunModel(v);
      const by = (id: string, arcs: readonly Arc[]) => arcs.find((a) => a.id === id)!;
      const end = (a: Arc) => a.from + a.sweep;
      expect(Math.abs(wrap180(end(by("sun.course", s.arcs)) - v.meanSun / 3600))).toBeLessThan(1e-9);
      expect(Math.abs(wrap180(end(by("sun.equation", s.arcs)) - v.trueSun / 3600))).toBeLessThan(1e-9);
      const mt = moonTableModel(v);
      if (!mt) continue;
      expect(Math.abs(wrap180(end(by("moon.meanCourse", mt.arcs)) - end(by("moon.correctCourse", mt.arcs))))).toBeLessThan(1e-9);
      expect(Math.abs(wrap180(end(by("moon.equation", mt.arcs)) - v.trueMoon! / 3600))).toBeLessThan(1e-9);
    }
  });

  it("the chart and the ladder of section 6 are the calendar's figures", () => {
    for (const [, n] of NS) {
      const v = visibilityForN(n);
      const h = horizonModel(v);
      if (v.status !== "OK") {
        expect(h).toBeNull();
        continue;
      }
      expect(h!.chart.sun).toEqual([0, 0]);
      expect(Math.abs(h!.chart.moonTrue[0] - v.long1! / 3600)).toBeLessThan(1e-9);
      expect(Math.abs(h!.chart.moonTrue[1] - v.lat1! / 3600)).toBeLessThan(1e-9);
      expect(Math.abs(h!.chart.moonSeen[0] - v.long2! / 3600)).toBeLessThan(1e-9);
      expect(Math.abs(h!.chart.moonSeen[1] - v.lat2! / 3600)).toBeLessThan(1e-9);
      expect(h!.ladder.map((b) => [b.id, b.value])).toEqual([["long1", v.long1], ["long2", v.long2], ["long3", v.long3], ["long4", v.long4], ["arc", v.arc]]);
      expect(h!.ladder.map((b) => b.step)).toEqual([undefined, v.long2! - v.long1!, v.long3! - v.long2!, v.adj4, v.geo]);
    }
  });

  it("the double elongation's arc is the calendar's exactly when visibilityForN returns dblElong (R0 audit B1)", () => {
    for (const [, n] of NS) {
      const v = visibilityForN(n);
      const a = moonFullModel(v, meanPositions(n).meanNode).arcs.find((x) => x.id === "moonFull.dblElong")!;
      if (v.dblElong !== undefined) expect([a.kind, a.field, a.value]).toEqual(["calendar", "dblElong", v.dblElong]);
      else expect([a.kind, a.field, a.value]).toEqual(["model", null, null]);
    }
  });
});

describe("no value is named like a field of VisibilityResult unless it is the calendar's own integer (SPEC 14)", () => {
  /** Every key name the calendar uses, from an evening with every step. */
  const FIELDS = new Set(Object.keys(visibilityForN(29)));
  it("the list of names is the calendar's", () => {
    for (const k of ["meanSun", "apogee", "trueSun", "meanMoon", "dblElong", "courseAdd", "trueMoon", "meanNode", "node", "lat1", "long1", "arc", "geo"]) expect(FIELDS.has(k)).toBe(true);
  });

  /** Every (path, key, value) under an object, arrays included. */
  function* walk(x: unknown, path: string): Generator<[string, string, unknown]> {
    if (x === null || typeof x !== "object") return;
    for (const [k, val] of Object.entries(x)) {
      yield [path, k, val];
      yield* walk(val, `${path}.${k}`);
    }
  }

  for (const [id, n] of NS) {
    it(id, () => {
      const v = visibilityForN(n);
      const mn = meanPositions(n).meanNode;
      const { calendar, ...rest } = evening(n);
      expect(calendar).toEqual(v);
      const outputs: Record<string, unknown> = {
        ...rest,
        sunModel: sunModel(v),
        moonTableModel: moonTableModel(v),
        moonFullModel: moonFullModel(v, mn),
        inclinedModel: inclinedModel(v),
        horizonModel: horizonModel(v),
        spheres3dTable: spheres3d(v, mn, "table"),
        spheres3dFull: spheres3d(v, mn, "full"),
        enlargedSun: sunModel(v, { sun: 6, moon: 2, tilt: 3 }),
        enlargedMoonTable: moonTableModel(v, { sun: 6, moon: 2, tilt: 3 }),
        enlargedMoonFull: moonFullModel(v, mn, { sun: 6, moon: 2, tilt: 3 }),
        enlargedInclined: inclinedModel(v, { sun: 6, moon: 2, tilt: 3 }),
      };
      let seen = 0;
      for (const [path, k, val] of walk(outputs, "")) {
        if (FIELDS.has(k)) throw new Error(`${path}.${k} is named like a calendar field`);
        // An arc names its field: then its value is that field's integer.
        if (k === "field" && val !== null) {
          const arc = path.split(".").reduce<unknown>((o, p) => (p ? (o as Record<string, unknown>)[p] : o), outputs) as Arc;
          expect(FIELDS.has(val as string)).toBe(true);
          expect(arc.value).toBe(v[val as keyof VisibilityResult]);
          expect(Number.isInteger(arc.value)).toBe(true);
          seen++;
        }
        // A ladder bar's id names a field: its value is that field's integer.
        if (k === "id" && FIELDS.has(val as string)) {
          const bar = path.split(".").reduce<unknown>((o, p) => (p ? (o as Record<string, unknown>)[p] : o), outputs) as { value: number };
          expect(bar.value).toBe(v[val as keyof VisibilityResult]);
          seen++;
        }
      }
      expect(seen).toBeGreaterThan(0);
    });
  }

  it("the package exports nothing named like a calendar field", () => {
    for (const k of Object.keys(model)) expect(FIELDS.has(k)).toBe(false);
  });
});

describe("the enlarged view (SPEC 8)", () => {
  const BIG = { sun: 6, moon: 2, tilt: 3 };
  const v = visibilityForN(29);
  it("arcs at the Earth are drawn to the enlarged body and marked toScale: false; their values stay the calendar's", () => {
    const s = sunModel(v, BIG);
    const mt = moonTableModel(v, BIG)!;
    const inc = inclinedModel(v, BIG)!;
    const byId = new Map([...s.arcs, ...mt.arcs, ...inc.arcs].map((a) => [a.id, a]));
    for (const id of ["sun.equation", "sun.true", "moon.equation", "moon.true", "lat.lat1"]) {
      const a = byId.get(id)!;
      expect(a.toScale).toBe(false);
      expect(a.value).toBe(v[a.field as keyof VisibilityResult]);
    }
    expect(Math.abs(wrap180(byId.get("sun.true")!.sweep - s.geoLongitude))).toBeLessThan(1e-9);
    expect(Math.abs(wrap180(byId.get("moon.true")!.sweep - mt.geoLongitude))).toBeLessThan(1e-9);
    expect(Math.abs(byId.get("lat.lat1")!.sweep - inc.geoLatitude)).toBeLessThan(1e-9);
    // Angles at a circle's centre stay exact.
    for (const id of ["sun.apogee", "sun.mean", "sun.course", "moon.mean", "moon.courseAdd", "moon.meanCourse", "moon.correctCourse", "lat.head", "lat.course"]) {
      expect(byId.get(id)!.toScale).toBeUndefined();
      expect(byId.get(id)).toEqual([...sunModel(v).arcs, ...moonTableModel(v)!.arcs, ...inclinedModel(v)!.arcs].find((a) => a.id === id));
    }
    // The spec's example: the enlarged true Sun at 43.79°, the enlarged Moon at 43.39° (section 8 rule 4).
    expect(s.geoLongitude).toBeCloseTo(43.79, 2);
    expect(mt.geoLongitude).toBeCloseTo(43.39, 2);
  });
  it("factors of 1 change nothing", () => {
    expect(sunModel(v, { sun: 1, moon: 1, tilt: 1 })).toEqual(sunModel(v));
    expect(moonTableModel(v, { sun: 1, moon: 1, tilt: 1 })).toEqual(moonTableModel(v));
    expect(inclinedModel(v, { sun: 1, moon: 1, tilt: 1 })).toEqual(inclinedModel(v));
  });
  it("refuses factors outside the spec's constraint", () => {
    expect(() => sunModel(v, { sun: 15, moon: 1, tilt: 1 })).toThrow(RangeError);
    expect(() => moonTableModel(v, { sun: 1, moon: 7.5, tilt: 1 })).toThrow(RangeError);
    expect(() => moonFullModel(v, meanPositions(29).meanNode, { sun: 1, moon: 7.5, tilt: 1 })).toThrow(RangeError);
    expect(() => sunModel(v, { sun: 14, moon: 7, tilt: 1 })).not.toThrow();
  });
});
