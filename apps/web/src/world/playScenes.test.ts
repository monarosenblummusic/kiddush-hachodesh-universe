/** U6 step 3/4: the scenes' events and the panel's numbers (docs/U5-PLAN.md section 5). */
import { describe, expect, it } from "vitest";
import { isLeap } from "@khu/calendar";
import { jdFromCivil, civilFromJd } from "@khu/time";
import { MOLAD_MONTH_DAYS, SCENES, SCENE_TABLE, SIDEREAL_DAY, SceneWatcher, cyclePlace, cycleRows, lapsSince, nextSceneEvent, realMonths, sceneStart } from "./playScenes.ts";

const JD = jdFromCivil({ year: 2027, month: 1, day: 1 });

describe("scene 1, a day", () => {
  it("starts at a noon in Jerusalem; one turn against the stars comes 3.5 to 4.5 minutes before the next noon", () => {
    const ref = sceneStart(1, JD);
    expect(ref).toBeGreaterThan(JD);
    expect(ref - JD).toBeLessThan(1);
    const turn = nextSceneEvent("turn", ref, ref)!;
    const noon = nextSceneEvent("noon", ref, ref)!;
    expect(turn.jd - ref).toBeCloseTo(SIDEREAL_DAY, 8);
    const minutes = (noon.jd - turn.jd) * 1440;
    expect(minutes).toBeGreaterThan(3.5);
    expect(minutes).toBeLessThan(4.5);
    // 23 h 56 min 4 s
    expect(Math.round(SIDEREAL_DAY * 86400)).toBe(86164);
  });
});

describe("scene 2, a month", () => {
  it("starts at a new Moon; the Moon reaches the star line after 27.2 to 27.4 days and the Sun line after 29.2 to 29.9", () => {
    const ref = sceneStart(2, JD);
    const lap = nextSceneEvent("lap", ref, ref)!;
    const nm = nextSceneEvent("newMoon", ref, ref)!;
    expect(lap.jd - ref).toBeGreaterThan(27.2);
    expect(lap.jd - ref).toBeLessThan(27.4);
    expect(nm.jd - ref).toBeGreaterThan(29.2);
    expect(nm.jd - ref).toBeLessThan(29.9);
    expect(nm.jd).toBeGreaterThan(lap.jd);
  });

  it("lists real months between 29.2 and 29.9 days beside the molad's 29 d 12 h 793 p", () => {
    expect(MOLAD_MONTH_DAYS * 86400).toBeCloseTo(29 * 86400 + 12 * 3600 + (793 * 3600) / 1080, 6);
    const m = realMonths(JD, 12);
    expect(m).toHaveLength(12);
    for (const x of m) {
      expect(x.days).toBeGreaterThan(29.2);
      expect(x.days).toBeLessThan(29.9);
    }
    const mean = m.reduce((a, x) => a + x.days, 0) / 12;
    expect(Math.abs(mean - MOLAD_MONTH_DAYS)).toBeLessThan(0.15);
  });
});

describe("scene 3, a solar year", () => {
  it("the Earth is nearest the Sun in early January", () => {
    const p = nextSceneEvent("perihelion", jdFromCivil({ year: 2027, month: 6, day: 1 }), 0)!;
    const c = civilFromJd(p.jd);
    expect([c.year, c.month]).toEqual([2028, 1]);
    expect(c.day).toBeLessThanOrEqual(7);
  });
});

describe("the watcher", () => {
  it("collects a scene's events in order as the clock steps, and none twice", () => {
    const ref = sceneStart(2, JD);
    const w = new SceneWatcher(SCENE_TABLE[2].kinds, ref);
    w.seed(ref);
    const seen: string[] = [];
    let last = 0;
    for (let jd = ref; jd <= ref + 60; jd += 0.37) {
      for (const e of w.step(jd)) {
        expect(e.jd).toBeGreaterThanOrEqual(last);
        last = e.jd;
        seen.push(e.kind);
      }
    }
    expect(seen.filter((k) => k === "lap")).toHaveLength(2);
    expect(seen.filter((k) => k === "newMoon")).toHaveLength(2);
    // A molad falls within hours of each new Moon, so 60 days from one can hold a third.
    expect(seen.filter((k) => k === "molad").length).toBeGreaterThanOrEqual(2);
    expect(seen.filter((k) => k === "molad").length).toBeLessThanOrEqual(3);
    expect(seen.indexOf("lap")).toBeLessThan(seen.indexOf("newMoon"));
  });

  it("re-seeds without events when the clock runs back or jumps more than a year", () => {
    const w = new SceneWatcher(["sunset"], JD);
    w.seed(JD);
    expect(w.step(JD + 1.5)).toHaveLength(1);
    expect(w.step(JD)).toEqual([]);
    expect(w.step(JD + 500)).toEqual([]);
    expect(w.step(JD + 501)).toHaveLength(1);
  });
});

describe("scene 4, nineteen years", () => {
  it("the cycle holding 5787: added months in years 3, 6, 8, 11, 14, 17 and 19, as packages/calendar has them", () => {
    expect(cyclePlace(5787)).toBe(11);
    const rows = cycleRows(5787);
    expect(rows).toHaveLength(19);
    expect(rows[0]!.year).toBe(5777);
    expect(rows.filter((r) => r.months === 13).map((r) => r.place)).toEqual([3, 6, 8, 11, 14, 17, 19]);
    for (const r of rows) {
      expect(r.months === 13).toBe(isLeap(r.year));
      expect(r.months === 13 ? [383, 384, 385] : [353, 354, 355]).toContain(r.days);
    }
  });

  it("twelve months fall about 11 days short; after nineteen rows the jar is back within two days", () => {
    const rows = cycleRows(5787);
    const common = rows.filter((r) => r.months === 12);
    for (const r of common) {
      expect(r.short).toBeGreaterThan(10);
      expect(r.short).toBeLessThan(12.3);
    }
    expect(Math.abs(rows[18]!.jar)).toBeLessThan(2);
  });

  it("Pesach stays between the equinox and 37 days after it; without the added months it drifts back 7 months", () => {
    const rows = cycleRows(5787);
    for (const r of rows) {
      expect(r.pesach).toBeGreaterThan(0);
      expect(r.pesach).toBeLessThan(37);
    }
    const drift = rows[18]!.pesach - rows[18]!.pesachNoLeap;
    expect(drift / MOLAD_MONTH_DAYS).toBeCloseTo(7, 9);
  });
});

describe("scene 5, the planets' laps", () => {
  it("counts whole laps from real places: the Earth 3 in 3 years and 10 days, Mercury 4 in a year, Neptune none", () => {
    expect(lapsSince("Earth", JD, JD + 3 * 365.256 + 10)).toBe(3);
    expect(lapsSince("Earth", JD, JD + 3 * 365.256 - 10)).toBe(2);
    expect(lapsSince("Mercury", JD, JD + 365.25)).toBe(4);
    expect(lapsSince("Neptune", JD, JD + 100 * 365.25)).toBe(0);
    expect(lapsSince("Jupiter", JD, JD + 12 * 365.25)).toBe(1);
  });

  it("every scene has a rate, and every scene with a view sets one", () => {
    for (const id of SCENES) expect(SCENE_TABLE[id].rate).toBeTruthy();
  });
});
